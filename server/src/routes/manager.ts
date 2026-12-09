import { Router } from "express";
import { z } from "zod";
import { COST_PER_KG, HOSTEL_NAME, MEALS, MEAL_TYPES } from "../lib/config.js";
import { mealStartSql, one, q, withTransaction } from "../lib/db.js";
import { HttpError, parseQr, qrCode, requireAuth } from "../lib/auth.js";
import { impact, patterns } from "../lib/analytics.js";
import { resetDemo } from "../lib/bootstrap.js";
import {
  completeSession, currentOrNextSession, eventsBetween, keepFresh, loadHistory, predictSession,
  serializeSession, studentCount, type SessionRow,
} from "../lib/meals.js";
import { addDays, todayIST } from "../lib/time.js";

export const managerRouter = Router();
managerRouter.use(requireAuth("manager"));

const ORDER = "array_position(ARRAY['breakfast','lunch','snacks','dinner'], s.meal_type)";
const COUNTS = `(SELECT count(*) FROM opt_outs o WHERE o.session_id = s.id)::int AS opt_outs,
                (SELECT count(*) FROM attendance a WHERE a.session_id = s.id)::int AS attended`;

type CountedSession = SessionRow & { opt_outs: number; attended: number };

managerRouter.get("/overview", async (_req, res) => {
  const today = todayIST();
  const next = await currentOrNextSession();
  const [imp, pat, enrolled, todaySessions, events, recentOptOuts] = await Promise.all([
    impact(),
    patterns(),
    studentCount(),
    q<CountedSession>(`SELECT s.*, ${COUNTS} FROM meal_sessions s WHERE s.date = $1 ORDER BY ${ORDER}`, [today]),
    eventsBetween(today, addDays(today, 30)),
    next
      ? q(`SELECT u.name, u.room_no, o.reason, o.created_at FROM opt_outs o JOIN users u ON u.id = o.user_id
            WHERE o.session_id = $1 ORDER BY o.created_at DESC LIMIT 6`, [next.id])
      : Promise.resolve([]),
  ]);

  const predVsActual = await q<{ date: string; meal_type: string; predicted: number; actual: number }>(
    `SELECT s.date, s.meal_type, s.predicted_count AS predicted,
            (SELECT count(*) FROM attendance a WHERE a.session_id = s.id)::int AS actual
       FROM meal_sessions s
      WHERE s.status = 'completed' AND s.predicted_count IS NOT NULL AND s.date >= $1
      ORDER BY s.date, ${ORDER}`,
    [addDays(today, -21)],
  );

  const nextPrediction = next ? await predictSession(next) : null;
  const nextCounts = next
    ? await one<{ attended: number }>("SELECT count(*)::int AS attended FROM attendance WHERE session_id = $1", [next.id])
    : null;

  res.json({
    hostel: HOSTEL_NAME,
    enrolled,
    costPerKg: COST_PER_KG,
    nextMeal: next
      ? { session: serializeSession(next), prediction: nextPrediction, attendedSoFar: nextCounts!.attended, recentOptOuts }
      : null,
    today: todaySessions.map((s) => ({ ...serializeSession(s), optOuts: s.opt_outs, attended: s.attended, leftoverKg: s.leftover_kg, cookedKg: s.cooked_kg, predicted: s.predicted_count })),
    impact: { ...imp, daily: imp.daily.filter((d) => d.date >= addDays(today, -60)) },
    predVsActual: predVsActual.map((r) => ({ date: r.date, mealType: r.meal_type, predicted: r.predicted, actual: r.actual })),
    ...pat,
    events: events.map((e) => ({ ...e, factor: Number(e.factor) })),
  });
});

managerRouter.get("/sessions", async (req, res) => {
  const today = todayIST();
  const days = Math.min(60, Math.max(1, Number(req.query.days) || 7));
  const rows = await q<CountedSession>(
    `SELECT s.*, ${COUNTS} FROM meal_sessions s WHERE s.date BETWEEN $1 AND $2 ORDER BY s.date DESC, ${ORDER} DESC`,
    [addDays(today, -(days - 1)), today],
  );
  const history = await loadHistory(today);
  const out = [];
  for (const s of rows) {
    const prediction = s.status === "upcoming" ? await predictSession(s, undefined, history) : null;
    out.push({
      ...serializeSession(s),
      optOuts: s.opt_outs,
      attended: s.attended,
      enrolled: s.enrolled,
      predicted: s.predicted_count ?? prediction?.predicted ?? null,
      prediction,
      cookedKg: s.cooked_kg,
      leftoverKg: s.leftover_kg,
    });
  }
  res.json({ sessions: out });
});

managerRouter.get("/sessions/:id/opt-outs", async (req, res) => {
  const rows = await q(
    `SELECT u.name, u.room_no, u.roll_no, o.reason, o.created_at FROM opt_outs o JOIN users u ON u.id = o.user_id
      WHERE o.session_id = $1 ORDER BY o.created_at DESC LIMIT 50`,
    [Number(req.params.id)],
  );
  res.json({ optOuts: rows.map((r: any) => ({ name: r.name, roomNo: r.room_no, rollNo: r.roll_no, reason: r.reason, at: r.created_at })) });
});

managerRouter.get("/sessions/:id/prediction", async (req, res) => {
  const s = await one<SessionRow>("SELECT * FROM meal_sessions WHERE id = $1", [Number(req.params.id)]);
  if (!s) throw new HttpError(404, "Meal not found");
  res.json({ session: serializeSession(s), prediction: await predictSession(s) });
});

managerRouter.patch("/sessions/:id", async (req, res) => {
  const body = z
    .object({
      cookedKg: z.number().min(0).max(2000).nullable().optional(),
      leftoverKg: z.number().min(0).max(2000).nullable().optional(),
      complete: z.boolean().optional(),
    })
    .parse(req.body);
  const s = await one<SessionRow>("SELECT * FROM meal_sessions WHERE id = $1", [Number(req.params.id)]);
  if (!s) throw new HttpError(404, "Meal not found");
  await withTransaction(async (c) => {
    if (body.complete && s.status === "upcoming") {
      await completeSession(s, c, { cookedKg: body.cookedKg, leftoverKg: body.leftoverKg });
    } else {
      await q(
        "UPDATE meal_sessions SET cooked_kg = COALESCE($2, cooked_kg), leftover_kg = COALESCE($3, leftover_kg) WHERE id = $1",
        [s.id, body.cookedKg ?? null, body.leftoverKg ?? null],
        c,
      );
    }
  });
  res.json({ ok: true });
});

managerRouter.get("/scan/session", async (_req, res) => {
  const today = todayIST();
  const next = await currentOrNextSession();
  const sessions = await q<CountedSession>(`SELECT s.*, ${COUNTS} FROM meal_sessions s WHERE s.date = $1 ORDER BY ${ORDER}`, [today]);
  const recent = next
    ? await q(
        `SELECT u.name, u.roll_no, u.room_no, u.diet, a.scanned_at FROM attendance a JOIN users u ON u.id = a.user_id
          WHERE a.session_id = $1 ORDER BY a.scanned_at DESC LIMIT 8`,
        [next.id],
      )
    : [];
  res.json({
    current: next ? serializeSession(next) : null,
    sessions: sessions.map((s) => ({ ...serializeSession(s), optOuts: s.opt_outs, attended: s.attended })),
    recent,
    enrolled: await studentCount(),
  });
});

managerRouter.post("/scan", async (req, res) => {
  const body = z
    .object({
      sessionId: z.number().int(),
      code: z.string().max(200).optional(),
      rollNo: z.string().trim().max(20).optional(),
      force: z.boolean().optional(),
    })
    .parse(req.body);
  const session = await one<SessionRow>("SELECT * FROM meal_sessions WHERE id = $1", [body.sessionId]);
  if (!session) throw new HttpError(404, "Meal not found");

  let user: any;
  if (body.code) {
    const parsed = parseQr(body.code);
    if (!parsed) return res.json({ result: "invalid", message: "This is not a MessMate QR code" });
    user = await one("SELECT * FROM users WHERE id = $1 AND role = 'student'", [parsed.userId]);
    if (!user || qrCode(user.id, user.qr_secret, parsed.date) !== body.code.trim()) {
      return res.json({ result: "invalid", message: "QR code is not valid" });
    }
    if (parsed.date !== todayIST()) {
      return res.json({ result: "expired", message: "This QR code is from another day. Ask the student to refresh it." });
    }
  } else if (body.rollNo) {
    user = await one("SELECT * FROM users WHERE upper(roll_no) = upper($1) AND role = 'student'", [body.rollNo]);
    if (!user) return res.json({ result: "invalid", message: `No student with roll number ${body.rollNo}` });
  } else {
    throw new HttpError(400, "Scan a QR code or enter a roll number");
  }

  const student = { name: user.name, rollNo: user.roll_no, roomNo: user.room_no, diet: user.diet };
  const already = await one("SELECT scanned_at FROM attendance WHERE user_id = $1 AND session_id = $2", [user.id, session.id]);
  if (already) return res.json({ result: "duplicate", message: "Already checked in for this meal", student, at: already.scanned_at });

  const optedOut = await one("SELECT 1 FROM opt_outs WHERE user_id = $1 AND session_id = $2", [user.id, session.id]);
  if (optedOut && !body.force) {
    return res.json({ result: "opted_out", message: "This student opted out of this meal. Serve anyway?", student });
  }
  await withTransaction(async (c) => {
    if (optedOut) await q("DELETE FROM opt_outs WHERE user_id = $1 AND session_id = $2", [user.id, session.id], c);
    await q("INSERT INTO attendance (user_id, session_id) VALUES ($1, $2)", [user.id, session.id], c);
  });
  res.json({ result: "ok", message: `Enjoy your ${MEALS[session.meal_type].label.toLowerCase()}!`, student });
});

managerRouter.get("/students", async (req, res) => {
  const search = String(req.query.q ?? "").trim();
  const since = addDays(todayIST(), -30);
  const rows = await q(
    // Only meals that started after a student joined count towards their numbers
    `WITH s AS MATERIALIZED (
       SELECT ms.id, ${mealStartSql("ms")} AS starts_at FROM meal_sessions ms WHERE ms.status = 'completed' AND ms.date >= $1
     )
     SELECT u.id, u.name, u.email, u.roll_no, u.room_no, u.diet,
            (SELECT count(*) FROM attendance a JOIN s ON s.id = a.session_id WHERE a.user_id = u.id AND s.starts_at >= u.joined_at)::int AS eaten,
            (SELECT count(*) FROM opt_outs o   JOIN s ON s.id = o.session_id WHERE o.user_id = u.id AND s.starts_at >= u.joined_at)::int AS opted_out,
            (SELECT count(*) FROM s WHERE s.starts_at >= u.joined_at)::int AS total
       FROM users u
      WHERE u.role = 'student'
        AND ($2 = '' OR u.name ILIKE '%' || $2 || '%' OR u.roll_no ILIKE '%' || $2 || '%' OR u.room_no ILIKE '%' || $2 || '%')
      ORDER BY u.roll_no LIMIT 300`,
    [since, search],
  );
  res.json({
    students: rows.map((r: any) => ({
      id: r.id, name: r.name, email: r.email, rollNo: r.roll_no, roomNo: r.room_no, diet: r.diet,
      eaten: r.eaten, optedOut: r.opted_out, noShows: Math.max(0, r.total - r.eaten - r.opted_out), total: r.total,
    })),
  });
});

managerRouter.get("/menu", async (_req, res) => {
  const rows = await q("SELECT day_of_week, meal_type, main_dish, items FROM menu_template ORDER BY day_of_week");
  res.json({ menu: rows.map((r: any) => ({ dayOfWeek: r.day_of_week, mealType: r.meal_type, mainDish: r.main_dish, items: r.items })) });
});

managerRouter.put("/menu", async (req, res) => {
  const body = z
    .object({
      dayOfWeek: z.number().int().min(0).max(6),
      mealType: z.enum(["breakfast", "lunch", "snacks", "dinner"]),
      mainDish: z.string().trim().min(2).max(40),
      items: z.string().trim().min(2).max(160),
    })
    .parse(req.body);
  await withTransaction(async (c) => {
    await q(
      `INSERT INTO menu_template (day_of_week, meal_type, main_dish, items) VALUES ($1, $2, $3, $4)
       ON CONFLICT (day_of_week, meal_type) DO UPDATE SET main_dish = EXCLUDED.main_dish, items = EXCLUDED.items`,
      [body.dayOfWeek, body.mealType, body.mainDish, body.items],
      c,
    );
    // Apply to upcoming meals that haven't been served yet
    await q(
      `UPDATE meal_sessions SET main_dish = $3, items = $4
        WHERE status = 'upcoming' AND date >= $5 AND EXTRACT(DOW FROM date) = $1 AND meal_type = $2`,
      [body.dayOfWeek, body.mealType, body.mainDish, body.items, todayIST()],
      c,
    );
  });
  res.json({ ok: true });
});

managerRouter.get("/events", async (_req, res) => {
  const today = todayIST();
  const rows = await eventsBetween(addDays(today, -90), addDays(today, 365));
  res.json({ events: rows.map((e) => ({ ...e, factor: Number(e.factor) })) });
});

managerRouter.post("/events", async (req, res) => {
  const body = z
    .object({
      title: z.string().trim().min(2).max(60),
      kind: z.enum(["exam", "holiday", "festival", "other"]),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      factor: z.number().min(0.05).max(2),
    })
    .refine((b) => b.endDate >= b.startDate, { message: "End date must be after start date" })
    .parse(req.body);
  const row = await one(
    "INSERT INTO calendar_events (title, kind, start_date, end_date, factor) VALUES ($1, $2, $3, $4, $5) RETURNING *",
    [body.title, body.kind, body.startDate, body.endDate, body.factor],
  );
  res.status(201).json({ event: row });
});

managerRouter.delete("/events/:id", async (req, res) => {
  await q("DELETE FROM calendar_events WHERE id = $1", [Number(req.params.id)]);
  res.json({ ok: true });
});

managerRouter.get("/feedback", async (_req, res) => {
  const rows = await q(
    `SELECT f.rating, f.comment, f.created_at, u.name, s.main_dish, s.meal_type, s.date
       FROM feedback f JOIN users u ON u.id = f.user_id JOIN meal_sessions s ON s.id = f.session_id
      WHERE f.comment IS NOT NULL ORDER BY s.date DESC, f.created_at DESC LIMIT 80`,
  );
  // Show a mix of dishes rather than many comments about the same meal
  const perDish = new Map<string, number>();
  const mixed = rows.filter((r: any) => {
    const n = perDish.get(r.main_dish) ?? 0;
    perDish.set(r.main_dish, n + 1);
    return n < 2;
  });
  res.json({ feedback: mixed.slice(0, 12) });
});

managerRouter.post("/reset-demo", async (_req, res) => {
  const stats = await resetDemo();
  await keepFresh(true);
  res.json({ ok: true, stats });
});

export { MEAL_TYPES };

import { Router } from "express";
import { z } from "zod";
import { HOSTEL_NAME, MEALS, type MealType } from "../lib/config.js";
import { mealStartSql, one, q } from "../lib/db.js";
import { HttpError, qrCode, requireAuth } from "../lib/auth.js";
import { eventsBetween, launchDate, serializeSession, type SessionRow } from "../lib/meals.js";
import { addDays, mealTimes, todayIST } from "../lib/time.js";

export const studentRouter = Router();
studentRouter.use(requireAuth("student"));

type Row = SessionRow & { opted_out: boolean; attended: boolean; rating: number | null; opt_out_reason: string | null };

const SESSION_WITH_ME = `
  SELECT s.*,
         (o.user_id IS NOT NULL) AS opted_out, o.reason AS opt_out_reason,
         (a.user_id IS NOT NULL) AS attended,
         f.rating
    FROM meal_sessions s
    LEFT JOIN opt_outs o   ON o.session_id = s.id AND o.user_id = $1
    LEFT JOIN attendance a ON a.session_id = s.id AND a.user_id = $1
    LEFT JOIN feedback f   ON f.session_id = s.id AND f.user_id = $1`;

/** Only meals that started after the student joined count towards their history and stats ($1 = user id). */
const JOINED = `${mealStartSql("s")} >= (SELECT joined_at FROM users WHERE id = $1)`;

const shape = (r: Row) => ({
  ...serializeSession(r),
  optedOut: r.opted_out,
  optOutReason: r.opt_out_reason,
  attended: r.attended,
  rating: r.rating,
});

studentRouter.get("/dashboard", async (req, res) => {
  const uid = req.user!.id;
  const today = todayIST();
  const since = addDays(today, -30);
  const launch = await launchDate();

  const [user, upcoming, recent, stats, perMeal, events] = await Promise.all([
    one("SELECT id, name, email, roll_no, room_no, diet, joined_at FROM users WHERE id = $1", [uid]),
    q<Row>(`${SESSION_WITH_ME} WHERE s.date BETWEEN $2 AND $3 ORDER BY s.date, array_position(ARRAY['breakfast','lunch','snacks','dinner'], s.meal_type)`, [uid, today, addDays(today, 6)]),
    q<Row>(`${SESSION_WITH_ME} WHERE s.status = 'completed' AND s.date >= $2 AND ${JOINED} ORDER BY s.date DESC, array_position(ARRAY['breakfast','lunch','snacks','dinner'], s.meal_type) DESC LIMIT 6`, [uid, addDays(today, -7)]),
    one<{ eaten: number; planned: number; no_shows: number }>(
      `SELECT count(*) FILTER (WHERE a.user_id IS NOT NULL)::int AS eaten,
              count(*) FILTER (WHERE o.user_id IS NOT NULL)::int AS planned,
              count(*) FILTER (WHERE s.status = 'completed' AND a.user_id IS NULL AND o.user_id IS NULL)::int AS no_shows
         FROM meal_sessions s
         LEFT JOIN opt_outs o   ON o.session_id = s.id AND o.user_id = $1
         LEFT JOIN attendance a ON a.session_id = s.id AND a.user_id = $1
        WHERE s.date >= $2 AND s.date >= $3 AND ${JOINED}`,
      [uid, since, launch],
    ),
    q<{ meal_type: MealType; n: number }>(
      `SELECT s.meal_type, count(*)::int AS n FROM opt_outs o JOIN meal_sessions s ON s.id = o.session_id
        WHERE o.user_id = $1 AND s.date >= $2 AND ${JOINED} GROUP BY s.meal_type`,
      [uid, since],
    ),
    eventsBetween(today, addDays(today, 21)),
  ]);
  if (!user) throw new HttpError(401, "Account not found");

  const savedKg = perMeal.reduce((sum, r) => sum + r.n * MEALS[r.meal_type].perPlateKg, 0);
  const planningScore = stats!.planned + stats!.no_shows > 0 ? stats!.planned / (stats!.planned + stats!.no_shows) : 1;

  res.json({
    hostel: HOSTEL_NAME,
    user: { id: user.id, name: user.name, email: user.email, rollNo: user.roll_no, roomNo: user.room_no, diet: user.diet, joinedAt: new Date(user.joined_at).toISOString() },
    meals: upcoming.map(shape),
    notices: events.map((e) => ({ id: e.id, title: e.title, kind: e.kind, startDate: e.start_date, endDate: e.end_date })),
    recent: recent.map(shape),
    stats: {
      eaten: stats!.eaten,
      skippedInAdvance: stats!.planned,
      noShows: stats!.no_shows,
      savedKg: Math.round(savedKg * 10) / 10,
      planningScore: Math.round(planningScore * 100),
    },
  });
});

studentRouter.put("/optout", async (req, res) => {
  const body = z
    .object({ sessionId: z.number().int(), skip: z.boolean(), reason: z.string().trim().max(80).optional() })
    .parse(req.body);
  const session = await one<SessionRow>("SELECT * FROM meal_sessions WHERE id = $1", [body.sessionId]);
  if (!session) throw new HttpError(404, "Meal not found");
  const { cutoffAt } = mealTimes(session.date, session.meal_type);
  if (session.status === "completed" || Date.now() > cutoffAt.getTime()) {
    throw new HttpError(400, "The cutoff for this meal has passed. Please inform the mess directly.");
  }
  if (body.skip) {
    await q(
      `INSERT INTO opt_outs (user_id, session_id, reason) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, session_id) DO UPDATE SET reason = EXCLUDED.reason`,
      [req.user!.id, session.id, body.reason || null],
    );
  } else {
    await q("DELETE FROM opt_outs WHERE user_id = $1 AND session_id = $2", [req.user!.id, session.id]);
  }
  res.json({ ok: true, skip: body.skip });
});

studentRouter.put("/plan", async (req, res) => {
  const body = z
    .object({
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      skip: z.boolean(),
      reason: z.string().trim().max(80).optional(),
      meals: z.array(z.enum(["breakfast", "lunch", "snacks", "dinner"])).min(1).optional(),
    })
    .parse(req.body);

  if (body.endDate < body.startDate) {
    throw new HttpError(400, "End date must be on or after start date");
  }

  const sessions = await q<SessionRow>(
    "SELECT * FROM meal_sessions WHERE date BETWEEN $1 AND $2 AND status = 'upcoming'",
    [body.startDate, body.endDate],
  );

  const now = Date.now();
  const mealFilter = body.meals ? new Set(body.meals) : null;
  const eligible = sessions.filter((s) => {
    if (mealFilter && !mealFilter.has(s.meal_type)) return false;
    return mealTimes(s.date, s.meal_type).cutoffAt.getTime() > now;
  });

  if (eligible.length === 0) {
    throw new HttpError(400, "No unlocked meals found in that date range");
  }

  const ids = eligible.map((s) => s.id);
  if (body.skip) {
    await q(
      `INSERT INTO opt_outs (user_id, session_id, reason)
       SELECT $1, id, $3 FROM unnest($2::int[]) AS t(id)
       ON CONFLICT (user_id, session_id) DO UPDATE SET reason = EXCLUDED.reason`,
      [req.user!.id, ids, body.reason || null],
    );
  } else {
    await q("DELETE FROM opt_outs WHERE user_id = $1 AND session_id = ANY($2::int[])", [req.user!.id, ids]);
  }

  res.json({ ok: true, updated: ids.length, skip: body.skip });
});

studentRouter.get("/qr", async (req, res) => {
  const user = await one("SELECT id, name, roll_no, room_no, qr_secret FROM users WHERE id = $1", [req.user!.id]);
  const date = todayIST();
  res.json({ code: qrCode(user.id, user.qr_secret, date), date, name: user.name, rollNo: user.roll_no, roomNo: user.room_no });
});

studentRouter.post("/feedback", async (req, res) => {
  const body = z
    .object({ sessionId: z.number().int(), rating: z.number().int().min(1).max(5), comment: z.string().trim().max(200).optional() })
    .parse(req.body);
  const attended = await one("SELECT 1 FROM attendance WHERE user_id = $1 AND session_id = $2", [req.user!.id, body.sessionId]);
  if (!attended) throw new HttpError(400, "You can only rate meals you ate");
  await q(
    `INSERT INTO feedback (user_id, session_id, rating, comment) VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, session_id) DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, created_at = now()`,
    [req.user!.id, body.sessionId, body.rating, body.comment || null],
  );
  res.json({ ok: true });
});

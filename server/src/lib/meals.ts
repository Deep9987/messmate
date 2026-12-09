import { DEMO_MODE, MEALS, MEAL_TYPES, type MealType } from "./config.js";
import { one, pool, q, type Queryable } from "./db.js";
import { predict, type HistoryRow, type Prediction } from "./predictor.js";
import { kitchen, simulateMeal } from "./simulate.js";
import { addDays, dayOfWeek, mealTimes, nowIST, todayIST } from "./time.js";

export interface SessionRow {
  id: number;
  date: string;
  meal_type: MealType;
  main_dish: string;
  items: string;
  status: "upcoming" | "completed";
  enrolled: number | null;
  predicted_count: number | null;
  cooked_kg: number | null;
  leftover_kg: number | null;
}

export interface EventRow {
  id: number;
  title: string;
  kind: string;
  start_date: string;
  end_date: string;
  factor: number;
}

export async function getMeta(key: string, db: Queryable = pool) {
  return (await one<{ value: string }>("SELECT value FROM app_meta WHERE key = $1", [key], db))?.value ?? null;
}

export async function setMeta(key: string, value: string, db: Queryable = pool) {
  await q(
    "INSERT INTO app_meta (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
    [key, value],
    db,
  );
}

/** The day the mess started using MessMate (opt-outs + predictions) */
export async function launchDate(db: Queryable = pool) {
  return (await getMeta("launch_date", db)) ?? "1970-01-01";
}

export async function studentCount(db: Queryable = pool) {
  return (await one<{ n: number }>("SELECT count(*)::int AS n FROM users WHERE role = 'student'", [], db))!.n;
}

export async function eventsBetween(from: string, to: string, db: Queryable = pool) {
  return q<EventRow>(
    "SELECT * FROM calendar_events WHERE end_date >= $1 AND start_date <= $2 ORDER BY start_date",
    [from, to],
    db,
  );
}

export function eventOn(date: string, events: EventRow[]) {
  const ev = events.find((e) => e.start_date <= date && e.end_date >= date);
  return ev ? { factor: Number(ev.factor), title: ev.title } : { factor: 1, title: null };
}

/** Completed meals since launch, with opt-out and attendance counts */
export async function loadHistory(before: string, db: Queryable = pool): Promise<HistoryRow[]> {
  const launch = await launchDate(db);
  const since = addDays(before, -70) > launch ? addDays(before, -70) : launch;
  const rows = await q<{ date: string; meal_type: MealType; main_dish: string; enrolled: number; opt_outs: number; attended: number }>(
    `SELECT s.date, s.meal_type, s.main_dish, s.enrolled,
            (SELECT count(*) FROM opt_outs o WHERE o.session_id = s.id)::int AS opt_outs,
            (SELECT count(*) FROM attendance a WHERE a.session_id = s.id)::int AS attended
       FROM meal_sessions s
      WHERE s.status = 'completed' AND s.date >= $1 AND s.date < $2 AND s.enrolled IS NOT NULL`,
    [since, before],
    db,
  );
  const events = await eventsBetween(since, before, db);
  return rows.map((r) => ({
    date: r.date,
    mealType: r.meal_type,
    mainDish: r.main_dish,
    enrolled: r.enrolled,
    optOuts: r.opt_outs,
    attended: r.attended,
    eventFactor: eventOn(r.date, events).factor,
  }));
}

export async function predictSession(session: SessionRow, db: Queryable = pool, history?: HistoryRow[]): Promise<Prediction> {
  const [enrolled, optOutRow, events] = await Promise.all([
    session.status === "completed" && session.enrolled ? session.enrolled : studentCount(db),
    one<{ n: number }>("SELECT count(*)::int AS n FROM opt_outs WHERE session_id = $1", [session.id], db),
    eventsBetween(session.date, session.date, db),
  ]);
  const ev = eventOn(session.date, events);
  return predict({
    date: session.date,
    mealType: session.meal_type,
    mainDish: session.main_dish,
    enrolled,
    optOuts: optOutRow!.n,
    cutoffPassed: Date.now() > mealTimes(session.date, session.meal_type).cutoffAt.getTime(),
    eventFactor: ev.factor,
    eventTitle: ev.title,
    history: history ?? (await loadHistory(session.date, db)),
  });
}

/** Creates meal sessions from the weekly menu for the coming days */
export async function ensureSessions(from: string, days: number, db: Queryable = pool) {
  const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
  await q(
    `INSERT INTO meal_sessions (date, meal_type, main_dish, items)
     SELECT d.date, t.meal_type, t.main_dish, t.items
       FROM unnest($1::date[]) AS d(date)
       JOIN menu_template t ON t.day_of_week = EXTRACT(DOW FROM d.date)
     ON CONFLICT (date, meal_type) DO NOTHING`,
    [dates],
    db,
  );
}

export const mealOrder = (m: MealType) => MEAL_TYPES.indexOf(m);

/** The meal being served now, or the next one to be served */
export async function currentOrNextSession(db: Queryable = pool): Promise<SessionRow | undefined> {
  const today = todayIST();
  const rows = await q<SessionRow>(
    "SELECT * FROM meal_sessions WHERE date >= $1 AND date <= $2 ORDER BY date, array_position(ARRAY['breakfast','lunch','snacks','dinner'], meal_type)",
    [today, addDays(today, 2)],
    db,
  );
  const now = Date.now();
  return rows.find((s) => s.status === "upcoming" && mealTimes(s.date, s.meal_type).endsAt.getTime() > now) ?? rows.at(-1);
}

/** Marks a meal as completed, snapshotting enrolment and the prediction */
export async function completeSession(session: SessionRow, db: Queryable, extra: { cookedKg?: number | null; leftoverKg?: number | null } = {}) {
  const launch = await launchDate(db);
  const enrolled = await studentCount(db);
  const predicted = session.date >= launch ? (await predictSession({ ...session, status: "upcoming" }, db)).predicted : null;
  await q(
    `UPDATE meal_sessions SET status = 'completed', enrolled = $2,
            predicted_count = COALESCE(predicted_count, $3),
            cooked_kg = COALESCE($4, cooked_kg), leftover_kg = COALESCE($5, leftover_kg)
      WHERE id = $1`,
    [session.id, enrolled, predicted, extra.cookedKg ?? null, extra.leftoverKg ?? null],
    db,
  );
}

let lastFreshCheck = 0;

/**
 * Keeps the app alive between demos: makes sure upcoming meal sessions exist,
 * and (in demo mode) fills meals that already finished with simulated data, so
 * the dashboard never looks stale, whenever you open it.
 */
export async function keepFresh(force = false) {
  if (!force && Date.now() - lastFreshCheck < 60_000) return;
  lastFreshCheck = Date.now();
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock(7310)");
    const today = todayIST();
    await ensureSessions(addDays(today, -1), 9, client);

    const pending = await q<SessionRow & { scans: number }>(
      `SELECT s.*, (SELECT count(*) FROM attendance a WHERE a.session_id = s.id)::int AS scans
         FROM meal_sessions s
        WHERE s.status = 'upcoming' AND s.date <= $1 AND s.date >= $2
        ORDER BY s.date, array_position(ARRAY['breakfast','lunch','snacks','dinner'], s.meal_type)`,
      [today, addDays(today, -120)],
      client,
    );
    const now = Date.now();
    const finished = pending.filter((s) => mealTimes(s.date, s.meal_type).endsAt.getTime() < now);
    if (!finished.length) return;

    const launch = await launchDate(client);
    const students = await q<{ id: number; diet: "veg" | "nonveg" }>("SELECT id, diet FROM users WHERE role = 'student'", [], client);

    for (const s of finished) {
      if (s.scans > 0 || !DEMO_MODE) {
        // Real usage: close the meal with the real counts (leftovers logged by the manager)
        if (s.date < today) await completeSession(s, client);
        continue;
      }
      const existing = await q<{ user_id: number }>("SELECT user_id FROM opt_outs WHERE session_id = $1", [s.id], client);
      const events = await eventsBetween(s.date, s.date, client);
      const sim = simulateMeal({
        date: s.date,
        meal: s.meal_type,
        dish: s.main_dish,
        students,
        existingOptOuts: new Set(existing.map((e) => e.user_id)),
        optOutsEnabled: s.date >= launch,
        eventFactor: eventOn(s.date, events).factor,
      });
      const { startsAt } = mealTimes(s.date, s.meal_type);
      await q(
        `INSERT INTO attendance (user_id, session_id, scanned_at)
         SELECT u, $2, $3::timestamptz + (random() * interval '110 minutes') FROM unnest($1::int[]) AS u
         ON CONFLICT DO NOTHING`,
        [sim.attendees, s.id, startsAt.toISOString()],
        client,
      );
      await q(
        "INSERT INTO opt_outs (user_id, session_id) SELECT u, $2 FROM unnest($1::int[]) AS u ON CONFLICT DO NOTHING",
        [sim.optOuts, s.id],
        client,
      );
      await completeSession(s, client);
      const done = await one<SessionRow>("SELECT * FROM meal_sessions WHERE id = $1", [s.id], client);
      const k = kitchen({
        date: s.date,
        meal: s.meal_type,
        enrolled: done!.enrolled!,
        attended: sim.attendees.length,
        predicted: done!.predicted_count,
      });
      await q("UPDATE meal_sessions SET cooked_kg = $2, leftover_kg = $3 WHERE id = $1", [s.id, k.cookedKg, k.leftoverKg], client);
    }
  } finally {
    await client.query("SELECT pg_advisory_unlock(7310)").catch(() => {});
    client.release();
  }
}

export function serializeSession(s: SessionRow) {
  const t = mealTimes(s.date, s.meal_type);
  return {
    id: s.id,
    date: s.date,
    mealType: s.meal_type,
    label: MEALS[s.meal_type].label,
    mainDish: s.main_dish,
    items: s.items,
    status: s.status,
    startsAt: t.startsAt.toISOString(),
    endsAt: t.endsAt.toISOString(),
    cutoffAt: t.cutoffAt.toISOString(),
    locked: Date.now() > t.cutoffAt.getTime() || s.status === "completed",
  };
}

export { dayOfWeek, nowIST };

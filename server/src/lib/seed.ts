/**
 * Creates the full demo: 200 students, a manager, a weekly menu, calendar
 * events and 90 days of meal history (45 days before MessMate, 45 after).
 */
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { fakerEN_IN as faker } from "@faker-js/faker";
import type pg from "pg";
import { DEMO_PASSWORD, MEAL_TYPES, type MealType } from "./config.js";
import { q } from "./db.js";
import { DEFAULT_MENU } from "./menu.js";
import { predict, type HistoryRow } from "./predictor.js";
import { kitchen, simulateMeal, simulateRating, type SimStudent } from "./simulate.js";
import { addDays, dayOfWeek, mealTimes, nowIST } from "./time.js";

const HISTORY_DAYS = 90;
const LAUNCH_DAYS_AGO = 45;
const STUDENTS = 200;

export async function seed(db: pg.PoolClient) {
  const { date: today } = nowIST();
  faker.seed(2409);
  const hashPw = await bcrypt.hash(DEMO_PASSWORD, 10);
  const secret = () => crypto.randomBytes(12).toString("hex");

  // ---- users ----------------------------------------------------------------
  await q(
    `INSERT INTO users (name, email, password_hash, role, qr_secret) VALUES ($1, $2, $3, 'manager', $4)`,
    ["Rajesh Kumar", "manager@messmate.app", hashPw, secret()],
    db,
  );

  const names: string[] = [], emails: string[] = [], rolls: string[] = [], rooms: string[] = [], diets: string[] = [], secrets: string[] = [];
  const used = new Set<string>();
  for (let i = 0; i < STUDENTS; i++) {
    let first = i === 0 ? "Aarav" : faker.person.firstName();
    let last = i === 0 ? "Sharma" : faker.person.lastName();
    let email = i === 0 ? "student@messmate.app" : `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, "") + `${i}@student.messmate.app`;
    if (used.has(email)) email = `s${i}@student.messmate.app`;
    used.add(email);
    names.push(`${first} ${last}`);
    emails.push(email);
    rolls.push(`HS23${String(i + 1).padStart(3, "0")}`);
    rooms.push(`${"ABCD"[i % 4]}-${100 * (1 + Math.floor((i % 40) / 10)) + (i % 10) + 1}`);
    diets.push(i === 0 ? "veg" : faker.number.float() < 0.58 ? "veg" : "nonveg");
    secrets.push(secret());
  }
  const studentRows = await q<{ id: number; diet: "veg" | "nonveg" }>(
    `INSERT INTO users (name, email, password_hash, role, roll_no, room_no, diet, qr_secret)
     SELECT n, e, $7, 'student', r, rm, d, s FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[]) AS t(n, e, r, rm, d, s)
     RETURNING id, diet`,
    [names, emails, rolls, rooms, diets, secrets, hashPw],
    db,
  );
  // The demo residents have lived in the hostel since before the history starts
  await q("UPDATE users SET joined_at = now() - interval '1 year'", [], db);
  const students: SimStudent[] = studentRows;
  const demoStudentId = students[0].id;

  // ---- menu + events --------------------------------------------------------
  for (let dow = 0; dow < 7; dow++) {
    for (const meal of MEAL_TYPES) {
      const m = DEFAULT_MENU[dow][meal];
      await q("INSERT INTO menu_template (day_of_week, meal_type, main_dish, items) VALUES ($1, $2, $3, $4)", [dow, meal, m.main, m.items], db);
    }
  }
  const events = [
    { title: "Festival break", kind: "holiday", start: -62, end: -58, factor: 0.35 },
    { title: "Mid-semester exams", kind: "exam", start: -33, end: -27, factor: 1.08 },
    { title: "Tech fest", kind: "festival", start: -12, end: -11, factor: 0.85 },
    { title: "End-semester exams", kind: "exam", start: 4, end: 14, factor: 1.08 },
  ];
  for (const e of events) {
    await q(
      "INSERT INTO calendar_events (title, kind, start_date, end_date, factor) VALUES ($1, $2, $3, $4, $5)",
      [e.title, e.kind, addDays(today, e.start), addDays(today, e.end), e.factor],
      db,
    );
  }
  const eventFactor = (date: string) => {
    const ev = events.find((e) => addDays(today, e.start) <= date && addDays(today, e.end) >= date);
    return ev ? ev.factor : 1;
  };

  const launch = addDays(today, -LAUNCH_DAYS_AGO);
  await q("INSERT INTO app_meta (key, value) VALUES ('launch_date', $1), ('seeded_at', $2)", [launch, new Date().toISOString()], db);

  // ---- sessions ---------------------------------------------------------------
  const start = addDays(today, -HISTORY_DAYS);
  const sessionDates: string[] = [], sessionMeals: string[] = [], sessionDishes: string[] = [], sessionItems: string[] = [];
  for (let d = start; d <= addDays(today, 8); d = addDays(d, 1)) {
    for (const meal of MEAL_TYPES) {
      const m = DEFAULT_MENU[dayOfWeek(d)][meal];
      sessionDates.push(d);
      sessionMeals.push(meal);
      sessionDishes.push(m.main);
      sessionItems.push(m.items);
    }
  }
  const sessions = await q<{ id: number; date: string; meal_type: MealType; main_dish: string }>(
    `INSERT INTO meal_sessions (date, meal_type, main_dish, items)
     SELECT * FROM unnest($1::date[], $2::text[], $3::text[], $4::text[])
     RETURNING id, date, meal_type, main_dish`,
    [sessionDates, sessionMeals, sessionDishes, sessionItems],
    db,
  );

  // ---- simulate history -------------------------------------------------------
  const att = { u: [] as number[], s: [] as number[], t: [] as string[] };
  const opt = { u: [] as number[], s: [] as number[], t: [] as string[] };
  const fb = { u: [] as number[], s: [] as number[], r: [] as number[], c: [] as (string | null)[] };
  const upd = { id: [] as number[], enrolled: [] as number[], predicted: [] as (number | null)[], cooked: [] as number[], leftover: [] as number[] };
  const history: HistoryRow[] = [];
  const now = Date.now();

  for (const s of sessions) {
    const times = mealTimes(s.date, s.meal_type);
    const ef = eventFactor(s.date);
    const afterLaunch = s.date >= launch;

    if (times.endsAt.getTime() < now) {
      // A meal that already happened
      const sim = simulateMeal({ date: s.date, meal: s.meal_type, dish: s.main_dish, students, optOutsEnabled: afterLaunch, eventFactor: ef });
      const predicted = afterLaunch
        ? predict({
            date: s.date, mealType: s.meal_type, mainDish: s.main_dish,
            enrolled: students.length, optOuts: sim.optOuts.length, cutoffPassed: true, eventFactor: ef, history,
          }).predicted
        : null;
      const k = kitchen({ date: s.date, meal: s.meal_type, enrolled: students.length, attended: sim.attendees.length, predicted });

      for (const u of sim.attendees) {
        att.u.push(u); att.s.push(s.id);
        att.t.push(new Date(times.startsAt.getTime() + ((u * 7919 + s.id * 31) % 110) * 60_000).toISOString());
        if (s.date >= addDays(today, -14)) {
          const rr = simulateRating(s.main_dish, u, s.date);
          if ((u * 31 + s.id) % 9 === 0 || (u === demoStudentId && s.date < today && s.date >= addDays(today, -4))) {
            fb.u.push(u); fb.s.push(s.id); fb.r.push(rr.rating); fb.c.push(rr.comment);
          }
        }
      }
      for (const u of sim.optOuts) {
        opt.u.push(u); opt.s.push(s.id);
        opt.t.push(new Date(times.cutoffAt.getTime() - ((u * 13 + s.id) % 1200) * 60_000).toISOString());
      }
      upd.id.push(s.id); upd.enrolled.push(students.length); upd.predicted.push(predicted); upd.cooked.push(k.cookedKg); upd.leftover.push(k.leftoverKg);
      if (afterLaunch) {
        history.push({
          date: s.date, mealType: s.meal_type, mainDish: s.main_dish, enrolled: students.length,
          optOuts: sim.optOuts.length, attended: sim.attendees.length, eventFactor: ef,
        });
      }
    } else if (s.date <= addDays(today, 2)) {
      // Upcoming meals: some students have already planned to skip
      const ahead = Math.max(0, Math.round((Date.parse(s.date) - Date.parse(today)) / 86_400_000));
      const sim = simulateMeal({
        date: s.date, meal: s.meal_type, dish: s.main_dish, students, optOutsEnabled: true,
        eventFactor: ef, decided: [0.8, 0.5, 0.25][ahead], skipIds: new Set([demoStudentId]),
      });
      for (const u of sim.optOuts) {
        opt.u.push(u); opt.s.push(s.id);
        opt.t.push(new Date(now - ((u * 13) % 600) * 60_000).toISOString());
      }
    }
  }

  const CHUNK = 15000;
  for (let i = 0; i < att.u.length; i += CHUNK) {
    await q(
      "INSERT INTO attendance (user_id, session_id, scanned_at) SELECT * FROM unnest($1::int[], $2::int[], $3::timestamptz[])",
      [att.u.slice(i, i + CHUNK), att.s.slice(i, i + CHUNK), att.t.slice(i, i + CHUNK)],
      db,
    );
  }
  for (let i = 0; i < opt.u.length; i += CHUNK) {
    await q(
      "INSERT INTO opt_outs (user_id, session_id, created_at) SELECT * FROM unnest($1::int[], $2::int[], $3::timestamptz[])",
      [opt.u.slice(i, i + CHUNK), opt.s.slice(i, i + CHUNK), opt.t.slice(i, i + CHUNK)],
      db,
    );
  }
  await q(
    "INSERT INTO feedback (user_id, session_id, rating, comment) SELECT * FROM unnest($1::int[], $2::int[], $3::int[], $4::text[])",
    [fb.u, fb.s, fb.r, fb.c],
    db,
  );
  await q(
    `UPDATE meal_sessions m SET status = 'completed', enrolled = t.e, predicted_count = t.p, cooked_kg = t.c, leftover_kg = t.l
       FROM unnest($1::int[], $2::int[], $3::int[], $4::numeric[], $5::numeric[]) AS t(id, e, p, c, l)
      WHERE m.id = t.id`,
    [upd.id, upd.enrolled, upd.predicted, upd.cooked, upd.leftover],
    db,
  );

  return { students: students.length, sessions: sessions.length, attendance: att.u.length, optOuts: opt.u.length };
}

export async function wipe(db: pg.PoolClient) {
  await db.query(
    "TRUNCATE feedback, attendance, opt_outs, meal_sessions, calendar_events, menu_template, users, app_meta RESTART IDENTITY CASCADE",
  );
}

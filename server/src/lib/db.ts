import pg from "pg";
import { attachDatabasePool } from "@vercel/functions";
import { MEALS, type MealType } from "./config.js";
import { IST_OFFSET_MIN } from "./time.js";

// Return DATE columns as plain 'YYYY-MM-DD' strings and numerics as numbers
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1700, (v) => (v === null ? null : Number(v)));
pg.types.setTypeParser(20, (v) => Number(v));

const connectionString =
  process.env.DATABASE_URL || process.env.POSTGRES_URL || "postgres://postgres:postgres@127.0.0.1:5433/postgres";

export const pool = new pg.Pool({
  connectionString,
  max: Number(process.env.PG_POOL_MAX || 5),
  idleTimeoutMillis: 10_000,
});
attachDatabasePool(pool);

export type Queryable = pg.Pool | pg.PoolClient;

export async function q<T = any>(sql: string, params: unknown[] = [], db: Queryable = pool): Promise<T[]> {
  const res = await db.query(sql, params);
  return res.rows as T[];
}

export async function one<T = any>(sql: string, params: unknown[] = [], db: Queryable = pool): Promise<T | undefined> {
  return (await q<T>(sql, params, db))[0];
}

export async function withTransaction<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export const SCHEMA = /* sql */ `
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('student', 'manager')),
  roll_no       TEXT UNIQUE,
  room_no       TEXT,
  diet          TEXT NOT NULL DEFAULT 'veg' CHECK (diet IN ('veg', 'nonveg')),
  qr_secret     TEXT NOT NULL,
  -- meals that started before this moment are not counted in the student's stats
  joined_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS joined_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE TABLE IF NOT EXISTS menu_template (
  day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  meal_type   TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
  main_dish   TEXT NOT NULL,
  items       TEXT NOT NULL,
  PRIMARY KEY (day_of_week, meal_type)
);

CREATE TABLE IF NOT EXISTS meal_sessions (
  id              SERIAL PRIMARY KEY,
  date            DATE NOT NULL,
  meal_type       TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
  main_dish       TEXT NOT NULL,
  items           TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'completed')),
  enrolled        INT,
  predicted_count INT,
  cooked_kg       NUMERIC(6,1),
  leftover_kg     NUMERIC(6,1),
  UNIQUE (date, meal_type)
);

CREATE TABLE IF NOT EXISTS opt_outs (
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id INT NOT NULL REFERENCES meal_sessions(id) ON DELETE CASCADE,
  reason     TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, session_id)
);
CREATE INDEX IF NOT EXISTS opt_outs_session_idx ON opt_outs (session_id);

CREATE TABLE IF NOT EXISTS attendance (
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id INT NOT NULL REFERENCES meal_sessions(id) ON DELETE CASCADE,
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, session_id)
);
CREATE INDEX IF NOT EXISTS attendance_session_idx ON attendance (session_id);

CREATE TABLE IF NOT EXISTS feedback (
  user_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id INT NOT NULL REFERENCES meal_sessions(id) ON DELETE CASCADE,
  rating     SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, session_id)
);

CREATE TABLE IF NOT EXISTS calendar_events (
  id         SERIAL PRIMARY KEY,
  title      TEXT NOT NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('exam', 'holiday', 'festival', 'other')),
  start_date DATE NOT NULL,
  end_date   DATE NOT NULL,
  factor     NUMERIC(4,2) NOT NULL CHECK (factor > 0 AND factor <= 2)
);

CREATE TABLE IF NOT EXISTS app_meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

/** SQL for the moment a meal session starts (as a UTC timestamp), built from the IST serving times in MEALS. */
export function mealStartSql(alias = "s"): string {
  const cases = (Object.keys(MEALS) as MealType[])
    .map((m) => `WHEN '${m}' THEN interval '${MEALS[m].start - IST_OFFSET_MIN} minutes'`)
    .join(" ");
  return `((${alias}.date + CASE ${alias}.meal_type ${cases} END) AT TIME ZONE 'UTC')`;
}

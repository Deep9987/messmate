import { MEAL_TYPES } from "./config.js";
import { pool, SCHEMA } from "./db.js";
import { ensureSessions } from "./meals.js";
import { DEFAULT_MENU } from "./menu.js";
import { seed, wipe } from "./seed.js";
import { addDays, todayIST } from "./time.js";

let ready: Promise<void> | null = null;

/** Creates tables and seeds demo data on the very first request (idempotent). */
export function ensureReady() {
  ready ??= init().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

async function migrateSnacksAndMenu(client: import("pg").PoolClient) {
  const { rows } = await client.query("SELECT value FROM app_meta WHERE key = 'menu_v2_snacks'");
  if (rows.length > 0) return;

  await client.query("BEGIN");
  try {
    await client.query(`
      ALTER TABLE menu_template DROP CONSTRAINT IF EXISTS menu_template_meal_type_check;
      ALTER TABLE menu_template ADD CONSTRAINT menu_template_meal_type_check CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner'));
      ALTER TABLE meal_sessions DROP CONSTRAINT IF EXISTS meal_sessions_meal_type_check;
      ALTER TABLE meal_sessions ADD CONSTRAINT meal_sessions_meal_type_check CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner'));
    `);

    for (let dow = 0; dow < 7; dow++) {
      for (const meal of MEAL_TYPES) {
        const { main, items } = DEFAULT_MENU[dow][meal];
        await client.query(
          `INSERT INTO menu_template (day_of_week, meal_type, main_dish, items)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (day_of_week, meal_type) DO UPDATE
             SET main_dish = EXCLUDED.main_dish, items = EXCLUDED.items`,
          [dow, meal, main, items],
        );
      }
    }

    const today = todayIST();
    await client.query(
      `UPDATE meal_sessions s
          SET main_dish = t.main_dish, items = t.items
         FROM menu_template t
        WHERE s.status = 'upcoming'
          AND s.date >= $1
          AND t.day_of_week = EXTRACT(DOW FROM s.date)
          AND t.meal_type = s.meal_type`,
      [today],
    );
    await ensureSessions(addDays(today, -1), 9, client);
    await client.query(
      "INSERT INTO app_meta (key, value) VALUES ('menu_v2_snacks', '1') ON CONFLICT (key) DO UPDATE SET value = '1'",
    );
    await client.query("COMMIT");
    console.log("[messmate] migrated menu_v2_snacks (4 meals + updated weekly menu)");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  }
}

async function init() {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock(7309)");
    await client.query(SCHEMA);
    const { rows } = await client.query("SELECT count(*)::int AS n FROM users");
    if (rows[0].n === 0) {
      await client.query("BEGIN");
      try {
        const stats = await seed(client);
        await client.query("COMMIT");
        console.log("[messmate] seeded demo data", stats);
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      }
    }
    await migrateSnacksAndMenu(client);
  } finally {
    await client.query("SELECT pg_advisory_unlock(7309)").catch(() => {});
    client.release();
  }
}

export async function resetDemo() {
  const client = await pool.connect();
  try {
    await client.query("SELECT pg_advisory_lock(7309)");
    await client.query(SCHEMA);
    await client.query("BEGIN");
    try {
      await wipe(client);
      const stats = await seed(client);
      await client.query("COMMIT");
      return stats;
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    }
  } finally {
    await client.query("SELECT pg_advisory_unlock(7309)").catch(() => {});
    client.release();
  }
}

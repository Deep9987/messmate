import { pool, SCHEMA } from "./db.js";
import { seed, wipe } from "./seed.js";

let ready: Promise<void> | null = null;

/** Creates tables and seeds demo data on the very first request (idempotent). */
export function ensureReady() {
  ready ??= init().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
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

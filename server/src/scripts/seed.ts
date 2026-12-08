// npm run seed: wipes the database and recreates the demo data
import { resetDemo } from "../lib/bootstrap.js";
import { keepFresh } from "../lib/meals.js";
import { pool } from "../lib/db.js";

const stats = await resetDemo();
await keepFresh(true);
console.log("Demo data created:", stats);
await pool.end();

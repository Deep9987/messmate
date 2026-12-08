import { Router } from "express";
import { HOSTEL_NAME } from "../lib/config.js";
import { impact } from "../lib/analytics.js";
import { studentCount } from "../lib/meals.js";

export const publicRouter = Router();

publicRouter.get("/stats", async (_req, res) => {
  const [imp, students] = await Promise.all([impact(), studentCount()]);
  const { daily: _daily, ...rest } = imp;
  res.set("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
  res.json({ hostel: HOSTEL_NAME, students, ...rest });
});

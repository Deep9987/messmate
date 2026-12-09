import { COST_PER_KG, MEAL_TYPES, type MealType } from "./config.js";
import { q } from "./db.js";
import { launchDate, loadHistory } from "./meals.js";
import { addDays, dayOfWeek, todayIST } from "./time.js";

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const r1 = (x: number) => Math.round(x * 10) / 10;

/** Headline impact numbers used by both the dashboard and the landing page */
export async function impact() {
  const today = todayIST();
  const launch = await launchDate();
  const daily = await q<{ date: string; leftover: number; cooked: number; meals: number }>(
    `SELECT date, sum(leftover_kg)::float AS leftover, sum(cooked_kg)::float AS cooked, count(*)::int AS meals
       FROM meal_sessions WHERE status = 'completed' AND leftover_kg IS NOT NULL AND date < $1
      GROUP BY date ORDER BY date`,
    [today],
  );
  const full = daily.filter((d) => d.meals === 3);
  const before = full.filter((d) => d.date < launch);
  const after = full.filter((d) => d.date >= launch);
  const beforeAvg = avg(before.map((d) => d.leftover));
  const recent = after.slice(-14);
  const recentAvg = avg(recent.map((d) => d.leftover));
  const savedKg = after.reduce((sum, d) => sum + Math.max(0, beforeAvg - d.leftover), 0);

  const acc = await q<{ p: number; a: number }>(
    `SELECT s.predicted_count AS p, (SELECT count(*) FROM attendance x WHERE x.session_id = s.id)::int AS a
       FROM meal_sessions s
      WHERE s.status = 'completed' AND s.predicted_count IS NOT NULL AND s.date >= $1`,
    [addDays(today, -30)],
  );
  const errors = acc.filter((r) => r.a > 0).map((r) => Math.abs(r.p - r.a) / r.a);
  const served = await q<{ n: number }>("SELECT count(*)::int AS n FROM attendance");

  return {
    launchDate: launch,
    beforeAvgKg: r1(beforeAvg),
    recentAvgKg: r1(recentAvg),
    reductionPct: beforeAvg ? Math.round((1 - recentAvg / beforeAvg) * 100) : 0,
    savedKg: Math.round(savedKg),
    savedRupees: Math.round(savedKg * COST_PER_KG),
    accuracyPct: errors.length ? Math.round((1 - avg(errors)) * 1000) / 10 : null,
    mealsServed: served[0].n,
    daily,
  };
}

export async function patterns() {
  const today = todayIST();
  const history = await loadHistory(today);
  const normal = history.filter((h) => h.eventFactor === 1);

  // Attendance heatmap: weekday × meal, share of enrolled students who ate
  const heatmap = MEAL_TYPES.flatMap((meal) =>
    [1, 2, 3, 4, 5, 6, 0].map((dow) => {
      const rows = normal.filter((h) => h.mealType === meal && dayOfWeek(h.date) === dow);
      return { mealType: meal, dow, rate: rows.length ? Math.round(avg(rows.map((h) => h.attended / h.enrolled)) * 1000) / 10 : null };
    }),
  );

  const [ratings, menuRows] = await Promise.all([
    q<{ main_dish: string; meal_type: MealType; rating: number; votes: number }>(
      `SELECT s.main_dish, s.meal_type, avg(f.rating)::float AS rating, count(*)::int AS votes
         FROM feedback f JOIN meal_sessions s ON s.id = f.session_id
        GROUP BY s.main_dish, s.meal_type`,
    ),
    q<{ meal_type: MealType; main_dish: string }>("SELECT meal_type, main_dish FROM menu_template"),
  ]);
  const menuKeys = new Set(menuRows.map((m) => `${m.meal_type}|${m.main_dish}`));
  // Dish popularity: share of enrolled students who ate it, vs the average for that meal
  const share = (h: (typeof normal)[number]) => h.attended / h.enrolled;
  const mealAvg = Object.fromEntries(
    MEAL_TYPES.map((m) => [m, avg(normal.filter((h) => h.mealType === m).map(share))]),
  ) as Record<MealType, number>;
  const groups = new Map<string, { dish: string; mealType: MealType; shares: number[] }>();
  for (const h of normal) {
    const key = `${h.mealType}|${h.mainDish}`;
    if (!menuKeys.has(key)) continue;
    if (!groups.has(key)) groups.set(key, { dish: h.mainDish, mealType: h.mealType, shares: [] });
    groups.get(key)!.shares.push(share(h));
  }
  const dishPopularity = [...groups.values()]
    .filter((g) => g.shares.length >= 2 && mealAvg[g.mealType] > 0)
    .map((g) => {
      const rt = ratings.find((r) => r.main_dish === g.dish && r.meal_type === g.mealType);
      return {
        dish: g.dish,
        mealType: g.mealType,
        index: Math.round((avg(g.shares) / mealAvg[g.mealType]) * 100),
        attendancePct: Math.round(avg(g.shares) * 1000) / 10,
        rating: rt ? Math.round(rt.rating * 10) / 10 : null,
        votes: rt?.votes ?? 0,
      };
    })
    .sort((a, b) => b.index - a.index);

  return { heatmap, dishPopularity };
}

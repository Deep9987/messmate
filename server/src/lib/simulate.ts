/**
 * Demo data simulator.
 *
 * Each simulated student has their own habits (how often they eat breakfast,
 * whether they go out on weekends, whether they bother to opt out). Each dish
 * has a hidden popularity. Attendance is then drawn randomly from those
 * probabilities, so the data has real, learnable patterns, which is exactly
 * what the predictor has to discover.
 *
 * Everything is seeded (deterministic), so the same demo looks the same on
 * every machine.
 */
import type { MealType } from "./config.js";
import { MEALS } from "./config.js";
import { dayOfWeek } from "./time.js";

export function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (r: () => number, lo: number, hi: number) => lo + (hi - lo) * r();

export interface Traits {
  base: Record<MealType, number>;
  weekendSensitivity: number;
  planner: number;
}

/** The demo student (Aarav, id 2) is a regular who always plans ahead */
const DEMO_STUDENT_ID = 2;

/** Stable per-student habits derived from the student's id */
export function traits(userId: number): Traits {
  if (userId === DEMO_STUDENT_ID) {
    return { base: { breakfast: 0.75, lunch: 0.93, snacks: 0.7, dinner: 0.95 }, weekendSensitivity: 1, planner: 0.99 };
  }
  const r = rng(hash(`traits:${userId}`));
  return {
    base: {
      breakfast: between(r, 0.4, 0.88),
      lunch: between(r, 0.72, 0.97),
      snacks: between(r, 0.45, 0.85),
      dinner: between(r, 0.8, 0.98),
    },
    weekendSensitivity: between(r, 0.4, 1.6),
    planner: between(r, 0.6, 0.97),
  };
}

/** Hidden "true" popularity of each dish, which the predictor has to learn */
const DISH_POPULARITY: Record<string, { veg: number; nonveg: number }> = {
  "Chole Bhature": { veg: 1.12, nonveg: 1.12 },
  "Veg Biryani": { veg: 1.14, nonveg: 1.08 },
  "Paneer Butter Masala": { veg: 1.12, nonveg: 1.06 },
  Poha: { veg: 0.95, nonveg: 0.95 },
  "Rajma Chawal": { veg: 1.08, nonveg: 1.08 },
  "Mix Veg & Dal": { veg: 0.86, nonveg: 0.84 },
  "Idli Sambar": { veg: 0.93, nonveg: 0.93 },
  "Kadhi Pakora": { veg: 0.95, nonveg: 0.93 },
  "Chicken Curry": { veg: 0.86, nonveg: 1.16 },
  "Aloo Paratha": { veg: 1.15, nonveg: 1.15 },
  "Chole Rice": { veg: 1.0, nonveg: 1.0 },
  "Lauki Chana Dal": { veg: 0.8, nonveg: 0.76 },
  Upma: { veg: 0.82, nonveg: 0.8 },
  "Dal Makhani": { veg: 1.05, nonveg: 1.03 },
  "Egg Curry": { veg: 0.88, nonveg: 1.08 },
  "Masala Dosa": { veg: 1.1, nonveg: 1.1 },
  "Kadai Paneer": { veg: 1.08, nonveg: 1.04 },
  "Bread Omelette": { veg: 0.96, nonveg: 1.02 },
  "Aloo Gobhi & Dal": { veg: 0.9, nonveg: 0.9 },
  "Pav Bhaji": { veg: 1.1, nonveg: 1.1 },
};

/** Weekend habits: lazy Sunday breakfasts, Saturday dinners outside */
function dayFactor(dow: number, meal: MealType): number {
  if (dow === 6 && meal === "dinner") return 0.78;
  if (dow === 0 && meal === "breakfast") return 0.72;
  if (dow === 0 && meal === "dinner") return 0.86;
  if (dow === 5 && meal === "dinner") return 0.9;
  return 1;
}

export interface SimStudent {
  id: number;
  diet: "veg" | "nonveg";
}

export interface SimResult {
  attendees: number[];
  optOuts: number[];
}

/**
 * Decides who eats and who opts out for one meal.
 * `decided` = fraction of absentees who have already opted out (1 for past meals,
 * lower for meals a few days ahead).
 */
export function simulateMeal(opts: {
  date: string;
  meal: MealType;
  dish: string;
  students: SimStudent[];
  existingOptOuts?: Set<number>;
  optOutsEnabled: boolean;
  eventFactor: number;
  decided?: number;
  skipIds?: Set<number>;
}): SimResult {
  const { date, meal, dish, students, eventFactor } = opts;
  const dow = dayOfWeek(date);
  const dayNoise = 1 + (rng(hash(`day:${date}:${meal}`))() - 0.5) * 0.16;
  const attendees: number[] = [];
  const optOuts: number[] = [];

  for (const s of students) {
    if (opts.existingOptOuts?.has(s.id)) continue;
    const t = traits(s.id);
    const r = rng(hash(`${date}:${meal}:${s.id}`));
    const dayF = Math.pow(dayFactor(dow, meal), t.weekendSensitivity);
    const dishF = DISH_POPULARITY[dish]?.[s.diet] ?? 1;
    const p = Math.min(0.99, Math.max(0.02, t.base[meal] * dayF * dishF * eventFactor * dayNoise));

    if (r() < p) {
      if (opts.decided === undefined) attendees.push(s.id);
    } else if (opts.optOutsEnabled && r() < t.planner * (opts.decided ?? 1) && !opts.skipIds?.has(s.id)) {
      optOuts.push(s.id);
    }
  }
  return { attendees, optOuts };
}

/** How much the kitchen cooked and how much was left over */
export function kitchen(opts: {
  date: string;
  meal: MealType;
  enrolled: number;
  attended: number;
  predicted: number | null;
}): { cookedKg: number; leftoverKg: number } {
  const r = rng(hash(`kitchen:${opts.date}:${opts.meal}`));
  const plate = MEALS[opts.meal].perPlateKg;
  // Before MessMate: cook for (almost) everyone enrolled, by guesswork
  const cooked = opts.predicted === null
    ? opts.enrolled * plate * between(r, 0.8, 0.92)
    : opts.predicted * 1.05 * plate;
  const eaten = opts.attended * plate * between(r, 0.9, 0.99);
  const minimumWaste = opts.predicted === null ? between(r, 1.5, 3.5) : between(r, 1.2, 3);
  const leftover = Math.max(cooked - eaten, 0) + minimumWaste;
  return { cookedKg: Math.round(cooked * 10) / 10, leftoverKg: Math.round(leftover * 10) / 10 };
}

const COMMENTS: Record<number, string[]> = {
  5: ["Loved it!", "Best meal of the week", "Please make this more often", "Perfect taste today"],
  4: ["Good, quantity was enough", "Tasty", "Nice, but a bit oily", "Good meal"],
  3: ["Okay okay", "Average", "Roti was cold", "Could be better"],
  2: ["Too spicy", "Dal was watery", "Not fresh", "Too salty today"],
  1: ["Please change this dish", "Could not eat it", "Very bland"],
};

export function simulateRating(dish: string, userId: number, date: string) {
  const r = rng(hash(`rating:${date}:${dish}:${userId}`));
  const pop = DISH_POPULARITY[dish] ? (DISH_POPULARITY[dish].veg + DISH_POPULARITY[dish].nonveg) / 2 : 1;
  const score = Math.round(Math.min(5, Math.max(1, 3.5 + (pop - 1) * 9 + (r() - 0.5) * 2.4)));
  const comment = r() < 0.35 ? COMMENTS[score][Math.floor(r() * COMMENTS[score].length)] : null;
  return { rating: score, comment };
}

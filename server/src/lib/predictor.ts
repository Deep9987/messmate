/**
 * MessMate headcount predictor.
 *
 * A transparent statistical model (no black-box ML), so every number can be
 * explained to the mess manager:
 *
 *   predicted = (enrolled − optOuts) × showUpRate × dishFactor × eventFactor
 *
 * 1. showUpRate  – of the students who did NOT opt out, what fraction actually
 *                  came? Weighted average of the same meal on the last 4 same
 *                  weekdays (weights 4,3,2,1 so recent weeks matter more).
 * 2. dishFactor  – if today's main dish differs from the dish served on those
 *                  weekdays, adjust by how popular each dish has been.
 * 3. eventFactor – exams, holidays and fests change attendance (set by manager).
 * 4. expected opt-outs – before the cutoff, not everyone has opted out yet, so
 *                  we expect at least as many opt-outs as on the sample days.
 *
 * The result gets a ±range from the spread of past show-up rates, and a
 * recommended quantity to cook (headcount × kg per plate × 1.05 safety buffer).
 */
import { MEALS, SAFETY_BUFFER, type MealType } from "./config.js";
import { dayOfWeek } from "./time.js";

export interface HistoryRow {
  date: string;
  mealType: MealType;
  mainDish: string;
  enrolled: number;
  optOuts: number;
  attended: number;
  /** 1 when the day had no special event */
  eventFactor: number;
}

export interface PredictionInput {
  date: string;
  mealType: MealType;
  mainDish: string;
  enrolled: number;
  optOuts: number;
  /** false while students can still opt out */
  cutoffPassed: boolean;
  eventFactor: number;
  eventTitle?: string | null;
  history: HistoryRow[];
}

export interface Prediction {
  predicted: number;
  low: number;
  high: number;
  enrolled: number;
  optOuts: number;
  expectedOptOuts: number;
  eligible: number;
  showUpRate: number;
  basis: "same-weekday" | "recent-days" | "default";
  samples: { date: string; rate: number; dish: string; weight: number }[];
  dishFactor: number;
  dishNote: string | null;
  eventFactor: number;
  eventTitle: string | null;
  perPlateKg: number;
  recommendedKg: number;
  cookForAllKg: number;
  savingKg: number;
}

const WEIGHTS = [4, 3, 2, 1];
const DEFAULT_RATE = 0.8;

const rateOf = (h: HistoryRow) => h.attended / Math.max(1, h.enrolled - h.optOuts);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const round1 = (x: number) => Math.round(x * 10) / 10;

/** Popularity of a dish relative to the average of that meal (1.0 = average) */
export function dishIndex(history: HistoryRow[], mealType: MealType, dish: string): number | null {
  const normal = history.filter((h) => h.mealType === mealType && h.eventFactor === 1);
  const withDish = normal.filter((h) => h.mainDish === dish);
  if (withDish.length < 2 || normal.length < 7) return null;
  return mean(withDish.map(rateOf)) / mean(normal.map(rateOf));
}

export function predict(input: PredictionInput): Prediction {
  const { date, mealType, mainDish, enrolled, optOuts, eventFactor } = input;
  const dow = dayOfWeek(date);

  // Only compare with "normal" days of the same meal (no exam/holiday distortion)
  const normal = input.history
    .filter((h) => h.mealType === mealType && h.eventFactor === 1 && h.date < date && h.enrolled - h.optOuts > 0)
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  let basis: Prediction["basis"] = "default";
  let samples: Prediction["samples"] = [];

  const sameWeekday = normal.filter((h) => dayOfWeek(h.date) === dow).slice(0, WEIGHTS.length);
  if (sameWeekday.length >= 2) {
    basis = "same-weekday";
    samples = sameWeekday.map((h, i) => ({ date: h.date, rate: rateOf(h), dish: h.mainDish, weight: WEIGHTS[i] }));
  } else if (normal.length >= 3) {
    basis = "recent-days";
    samples = normal.slice(0, 7).map((h) => ({ date: h.date, rate: rateOf(h), dish: h.mainDish, weight: 1 }));
  }

  const totalWeight = samples.reduce((a, s) => a + s.weight, 0);
  const showUpRate = totalWeight
    ? samples.reduce((a, s) => a + s.rate * s.weight, 0) / totalWeight
    : DEFAULT_RATE;

  // Before the cutoff, more opt-outs will still come in
  let expectedOptOuts = optOuts;
  if (!input.cutoffPassed && totalWeight) {
    const used = basis === "same-weekday" ? sameWeekday : normal.slice(0, 7);
    const share = used.reduce((a, h, i) => a + (h.optOuts / h.enrolled) * samples[i].weight, 0) / totalWeight;
    expectedOptOuts = Math.max(optOuts, Math.round(share * enrolled));
  }
  const eligible = Math.max(0, enrolled - expectedOptOuts);

  // Dish adjustment: swap the effect of the dishes in the samples for today's dish
  let dishFactor = 1;
  let dishNote: string | null = null;
  const sampleDishes = [...new Set(samples.map((s) => s.dish))];
  const changed = sampleDishes.length > 0 && !(sampleDishes.length === 1 && sampleDishes[0] === mainDish);
  if (changed) {
    const today = dishIndex(input.history, mealType, mainDish);
    const before = samples.map((s) => dishIndex(input.history, mealType, s.dish));
    if (today !== null && before.every((x) => x !== null)) {
      const beforeAvg = mean(before as number[]);
      dishFactor = clamp(today / beforeAvg, 0.8, 1.2);
      const pct = Math.round((dishFactor - 1) * 100);
      dishNote = `${mainDish} is ${Math.abs(pct)}% ${pct >= 0 ? "more" : "less"} popular than ${sampleDishes.join(", ")}`;
    }
  }

  const raw = eligible * showUpRate * dishFactor * eventFactor;
  const predicted = Math.round(clamp(raw, 0, eligible));

  // Uncertainty band: 1.5 × standard deviation of the sample rates
  const sd = samples.length >= 2
    ? Math.sqrt(mean(samples.map((s) => (s.rate - showUpRate) ** 2)))
    : 0.06;
  const spread = Math.max(3, Math.round(1.5 * sd * eligible));

  const perPlateKg = MEALS[mealType].perPlateKg;
  const recommendedKg = round1(predicted * (1 + SAFETY_BUFFER) * perPlateKg);
  const cookForAllKg = round1(enrolled * perPlateKg);

  return {
    predicted,
    low: Math.max(0, predicted - spread),
    high: Math.min(eligible, predicted + spread),
    enrolled,
    optOuts,
    expectedOptOuts,
    eligible,
    showUpRate: Math.round(showUpRate * 1000) / 1000,
    basis,
    samples,
    dishFactor: Math.round(dishFactor * 1000) / 1000,
    dishNote,
    eventFactor,
    eventTitle: input.eventTitle ?? null,
    perPlateKg,
    recommendedKg,
    cookForAllKg,
    savingKg: round1(Math.max(0, cookForAllKg - recommendedKg)),
  };
}

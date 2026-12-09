// Central configuration for the mess. Change these to match a real hostel.

export type MealType = "breakfast" | "lunch" | "snacks" | "dinner";
export const MEAL_TYPES: MealType[] = ["breakfast", "lunch", "snacks", "dinner"];

export interface MealConfig {
  label: string;
  /** Serving window, minutes after midnight (IST) */
  start: number;
  end: number;
  /** Opt-out cutoff: day offset relative to the meal date + minutes after midnight */
  cutoffDayOffset: number;
  cutoffMinutes: number;
  /** Average cooked food per plate, in kg */
  perPlateKg: number;
}

export const MEALS: Record<MealType, MealConfig> = {
  breakfast: { label: "Breakfast", start: 7 * 60 + 50, end: 8 * 60 + 50, cutoffDayOffset: -1, cutoffMinutes: 22 * 60, perPlateKg: 0.22 },
  lunch: { label: "Lunch", start: 12 * 60 + 30, end: 14 * 60, cutoffDayOffset: 0, cutoffMinutes: 10 * 60, perPlateKg: 0.45 },
  snacks: { label: "Snacks", start: 17 * 60, end: 17 * 60 + 30, cutoffDayOffset: 0, cutoffMinutes: 14 * 60 + 30, perPlateKg: 0.14 },
  dinner: { label: "Dinner", start: 19 * 60 + 45, end: 21 * 60 + 15, cutoffDayOffset: 0, cutoffMinutes: 16 * 60, perPlateKg: 0.42 },
};

export const HOSTEL_NAME = process.env.HOSTEL_NAME || "Sunrise Hostel Mess";
/** Assumed cost of cooked food (ingredients + fuel + labour), ₹ per kg */
export const COST_PER_KG = Number(process.env.COST_PER_KG || 80);
/** Extra food cooked on top of the prediction as a safety margin */
export const SAFETY_BUFFER = 0.05;
/** Demo mode keeps the history filled up to "now" with simulated data */
export const DEMO_MODE = process.env.DEMO_MODE !== "false";
export const DEMO_PASSWORD = "demo1234";

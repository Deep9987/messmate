// All dates are handled as 'YYYY-MM-DD' strings in Indian Standard Time.
import { MEALS, type MealType } from "./config.js";

export const IST_OFFSET_MIN = 330; // UTC+5:30

export function nowIST(): { date: string; minutes: number } {
  const ist = new Date(Date.now() + IST_OFFSET_MIN * 60_000);
  return {
    date: ist.toISOString().slice(0, 10),
    minutes: ist.getUTCHours() * 60 + ist.getUTCMinutes(),
  };
}

export const todayIST = () => nowIST().date;

export function addDays(date: string, n: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** 0 = Sunday … 6 = Saturday */
export function dayOfWeek(date: string): number {
  return new Date(date + "T00:00:00Z").getUTCDay();
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86_400_000);
}

/** Converts an IST date + minutes-after-midnight into a real instant */
export function istInstant(date: string, minutes: number): Date {
  return new Date(Date.parse(date + "T00:00:00Z") + (minutes - IST_OFFSET_MIN) * 60_000);
}

export function mealTimes(date: string, meal: MealType) {
  const m = MEALS[meal];
  return {
    startsAt: istInstant(date, m.start),
    endsAt: istInstant(date, m.end),
    cutoffAt: istInstant(addDays(date, m.cutoffDayOffset), m.cutoffMinutes),
  };
}

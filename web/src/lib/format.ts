const TZ = "Asia/Kolkata";

export type MealType = "breakfast" | "lunch" | "snacks" | "dinner";

export const MEAL_META: Record<MealType, { label: string; time: string; tone: string }> = {
  breakfast: { label: "Breakfast", time: "7:50 – 8:50 AM", tone: "bg-saffron-soft text-saffron-ink" },
  lunch: { label: "Lunch", time: "12:30 – 2:00 PM", tone: "bg-brand-soft text-brand-ink" },
  snacks: { label: "Snacks", time: "5:00 – 5:30 PM", tone: "bg-[#f3e8ff] text-[#6b21a8]" },
  dinner: { label: "Dinner", time: "7:45 – 9:15 PM", tone: "bg-[#e9eefb] text-[#233f7a]" },
};

export const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DOW_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function todayIST() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

export function addDays(date: string, n: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "Today", "Tomorrow", or "Wed, 10 Dec" */
export function dayLabel(date: string) {
  const today = todayIST();
  if (date === today) return "Today";
  if (date === addDays(today, 1)) return "Tomorrow";
  if (date === addDays(today, -1)) return "Yesterday";
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

export function shortDate(date: string) {
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

export function timeIST(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: TZ });
}

export function dateTimeIST(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: TZ });
}

/** "in 3h 20m", "in 12m" */
export function until(iso: string, now = Date.now()) {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return "closed";
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `in ${mins}m`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `in ${h}h ${mins % 60}m`;
  const d = Math.floor(h / 24);
  return `in ${d}d ${h % 24}h`;
}

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export const kg = (n: number) => `${n.toLocaleString("en-IN", { maximumFractionDigits: 1 })} kg`;
export const firstName = (name: string) => name.split(" ")[0];

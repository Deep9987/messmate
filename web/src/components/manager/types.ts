import type { MealType } from "@/lib/format";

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

export interface Session {
  id: number;
  date: string;
  mealType: MealType;
  label: string;
  mainDish: string;
  items: string;
  status: "upcoming" | "completed";
  startsAt: string;
  endsAt: string;
  cutoffAt: string;
  locked: boolean;
}

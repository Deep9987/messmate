"use client";

import useSWR from "swr";
import { toast } from "sonner";
import { api, fetcher } from "@/lib/api";
import type { MealType } from "@/lib/format";

export interface StudentMeal {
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
  optedOut: boolean;
  optOutReason: string | null;
  attended: boolean;
  rating: number | null;
}

export interface StudentDashboard {
  hostel: string;
  user: { id: number; name: string; email: string; rollNo: string; roomNo: string; diet: "veg" | "nonveg"; joinedAt: string };
  meals: StudentMeal[];
  recent: StudentMeal[];
  notices: { id: number; title: string; kind: "exam" | "holiday" | "festival" | "other"; startDate: string; endDate: string }[];
  stats: { eaten: number; skippedInAdvance: number; noShows: number; savedKg: number; planningScore: number };
}

export function useStudentDashboard() {
  const swr = useSWR<StudentDashboard>("/student/dashboard", fetcher, { refreshInterval: 60_000 });

  async function setSkip(meal: StudentMeal, skip: boolean, reason?: string) {
    const update = (d?: StudentDashboard) =>
      d && { ...d, meals: d.meals.map((m) => (m.id === meal.id ? { ...m, optedOut: skip, optOutReason: reason ?? null } : m)) };
    try {
      await swr.mutate(
        async (d) => {
          await api("/student/optout", { method: "PUT", body: { sessionId: meal.id, skip, reason } });
          return update(d);
        },
        { optimisticData: (d) => update(d)!, rollbackOnError: true, revalidate: true },
      );
      toast.success(skip ? `Skipped ${meal.label.toLowerCase()}. Thanks for telling the mess!` : `You're in for ${meal.label.toLowerCase()}.`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return { ...swr, setSkip };
}

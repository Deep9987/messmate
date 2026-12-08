"use client";

import { Check, Lock, X } from "lucide-react";
import { cx } from "@/components/ui";
import { dishIcon } from "@/lib/dishes";
import { useNow } from "@/lib/use-now";
import type { StudentMeal } from "./use-dashboard";

/** Compact chip used in the week planner */
export function MealChip({ meal, onToggle }: { meal: StudentMeal; onToggle: () => void }) {
  const now = useNow(60_000);
  const done = meal.status === "completed" || new Date(meal.endsAt).getTime() < now;
  const eating = !meal.optedOut;
  return (
    <button
      onClick={onToggle}
      disabled={meal.locked}
      aria-pressed={eating}
      className={cx(
        "group flex min-h-[4.5rem] w-full flex-col justify-between rounded-2xl p-3 text-left ring-1 transition active:scale-[0.98]",
        meal.locked && "cursor-not-allowed opacity-70",
        eating ? "bg-surface ring-line hover:ring-brand/50" : "bg-[repeating-linear-gradient(135deg,#f7f5f0,#f7f5f0_6px,#efebe3_6px,#efebe3_7px)] ring-line",
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
          <span className={cx("text-[17px] leading-none", !eating && "grayscale opacity-60")}>{dishIcon(meal.mainDish, meal.mealType)}</span>
          {meal.label}
        </span>
        {meal.locked ? (
          <Lock className="size-3.5 text-faint" />
        ) : eating ? (
          <span className="flex size-5 items-center justify-center rounded-full bg-brand text-white"><Check className="size-3" strokeWidth={3} /></span>
        ) : (
          <span className="flex size-5 items-center justify-center rounded-full bg-ink/80 text-white"><X className="size-3" strokeWidth={3} /></span>
        )}
      </span>
      <span className={cx("mt-1.5 line-clamp-2 text-[13px] font-medium leading-snug", !eating && "text-muted line-through decoration-faint")}>{meal.mainDish}</span>
      <span className="mt-1 text-[11px] text-muted">
        {done ? (meal.attended ? "Eaten" : meal.optedOut ? "Skipped" : "Missed") : meal.locked ? (eating ? "Locked · eating" : "Locked · skipping") : eating ? "Eating" : "Skipping"}
      </span>
    </button>
  );
}

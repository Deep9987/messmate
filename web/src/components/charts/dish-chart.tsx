"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { Segmented, cx } from "@/components/ui";
import { MEAL_META, type MealType } from "@/lib/format";
import { dishIcon } from "@/lib/dishes";

interface Dish {
  dish: string;
  mealType: MealType;
  index: number;
  attendancePct: number;
  rating: number | null;
  votes: number;
}

const UP = "#257de0";
const DOWN = "#ec4647";

/** Diverging bars: how much more/less students turn up for each dish vs. that meal's average */
export function DishChart({ dishes }: { dishes: Dish[] }) {
  const [meal, setMeal] = useState<"all" | MealType>("all");
  const [hover, setHover] = useState<string | null>(null);
  const rows = dishes.filter((d) => meal === "all" || d.mealType === meal);
  const max = Math.max(10, ...rows.map((d) => Math.abs(d.index - 100)));

  return (
    <div>
      <div className="mb-3 px-5">
        <Segmented
          value={meal}
          onChange={setMeal}
          options={[{ value: "all", label: "All" }, ...(["breakfast", "lunch", "snacks", "dinner"] as MealType[]).map((m) => ({ value: m, label: MEAL_META[m].label }))]}
        />
      </div>
      <div className="space-y-px px-3 pb-1">
        {rows.map((d) => {
          const delta = d.index - 100;
          const w = (Math.abs(delta) / max) * 50;
          const key = `${d.mealType}|${d.dish}`;
          return (
            <div
              key={key}
              onMouseEnter={() => setHover(key)}
              onMouseLeave={() => setHover(null)}
              className={cx("relative grid grid-cols-[minmax(0,9.5rem)_1fr_3.2rem] items-center gap-2 rounded-lg px-2 py-1 transition-colors", hover === key && "bg-line-soft")}
            >
              <span className="truncate text-[12.5px]" title={d.dish}><span className="mr-1.5">{dishIcon(d.dish, d.mealType)}</span>{d.dish}</span>
              <div className="relative h-4">
                <div className="absolute inset-y-0 left-1/2 w-px bg-faint/60" />
                <div
                  className="absolute inset-y-0.5 rounded-[3px]"
                  style={{
                    background: delta >= 0 ? UP : DOWN,
                    left: delta >= 0 ? "50%" : `${50 - w}%`,
                    width: `${Math.max(w, 0.6)}%`,
                  }}
                />
              </div>
              <span className="num text-right text-[12px] font-medium text-ink">{delta > 0 ? "+" : ""}{delta}%</span>
              {hover === key && (
                <div className="pointer-events-none absolute left-1/2 top-full z-10 mt-1 -translate-x-1/2 whitespace-nowrap rounded-xl bg-ink px-3 py-2 text-xs text-white shadow-lift">
                  <p className="font-medium">{d.dish} · {MEAL_META[d.mealType].label}</p>
                  <p className="text-white/80">{d.attendancePct}% of students eat it</p>
                  {d.rating !== null && (
                    <p className="flex items-center gap-1 text-white/80">
                      <Star className="size-3 fill-current" /> {d.rating} from {d.votes} ratings
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between px-5 text-[11.5px] text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-[3px]" style={{ background: DOWN }} /> Fewer students than usual</span>
        <span className="inline-flex items-center gap-1.5">More students than usual <span className="size-2.5 rounded-[3px]" style={{ background: UP }} /></span>
      </div>
    </div>
  );
}

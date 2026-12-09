"use client";

import { DOW, MEAL_META, type MealType } from "@/lib/format";

interface Cell {
  mealType: MealType;
  dow: number;
  rate: number | null;
}

// Sequential single-hue ramp (light → dark blue)
const RAMP = ["#cce3fd", "#9dc8f7", "#6aabf1", "#338ced", "#2370cd", "#1757ac", "#0e3d7e"];

export function AttendanceHeatmap({ cells }: { cells: Cell[] }) {
  const values = cells.map((c) => c.rate).filter((v): v is number => v !== null);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = (v: number) => Math.min(RAMP.length - 1, Math.floor(((v - min) / Math.max(1, max - min)) * RAMP.length));
  const days = [1, 2, 3, 4, 5, 6, 0];

  return (
    <div className="px-5">
      <div className="grid grid-cols-[4.5rem_repeat(7,minmax(0,1fr))] gap-[3px] text-center">
        <span />
        {days.map((d) => (
          <span key={d} className="pb-1 text-[11px] font-medium text-muted">{DOW[d]}</span>
        ))}
        {(["breakfast", "lunch", "snacks", "dinner"] as MealType[]).map((meal) => (
          <div key={meal} className="contents">
            <span className="flex items-center text-left text-[12px] text-muted">{MEAL_META[meal].label}</span>
            {days.map((d) => {
              const c = cells.find((x) => x.mealType === meal && x.dow === d);
              const v = c?.rate ?? null;
              const s = v === null ? -1 : step(v);
              return (
                <div
                  key={d}
                  title={v === null ? "No data" : `${MEAL_META[meal].label} on ${DOW[d]}: ${v}% of students eat`}
                  className="num flex h-10 items-center justify-center rounded-md text-[11.5px] font-medium transition-transform hover:scale-[1.06]"
                  style={{ background: s < 0 ? "#f0ece4" : RAMP[s], color: s >= 3 ? "#fff" : "#1b1a17" }}
                >
                  {v === null ? "–" : Math.round(v)}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px] text-muted">
        <span className="num">{Math.round(min)}%</span>
        <div className="flex h-2 flex-1 overflow-hidden rounded-full">
          {RAMP.map((c) => (
            <span key={c} className="flex-1" style={{ background: c }} />
          ))}
        </div>
        <span className="num">{Math.round(max)}%</span>
        <span>of students who eat</span>
      </div>
    </div>
  );
}

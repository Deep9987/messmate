"use client";

import { useState } from "react";
import { Table2, LineChart as LineIcon } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Segmented } from "@/components/ui";
import { MEAL_META, shortDate, type MealType } from "@/lib/format";

const ACTUAL = "#257de0";
const PREDICTED = "#f47230";

interface Row {
  date: string;
  mealType: MealType;
  predicted: number;
  actual: number;
}

export function PredictionChart({ rows }: { rows: Row[] }) {
  const [meal, setMeal] = useState<MealType>("dinner");
  const [view, setView] = useState<"chart" | "table">("chart");
  const data = rows.filter((r) => r.mealType === meal).slice(-14);
  const err = data.length ? data.reduce((a, r) => a + Math.abs(r.predicted - r.actual), 0) / data.length : 0;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-5">
        <Segmented
          value={meal}
          onChange={setMeal}
          options={(["breakfast", "lunch", "snacks", "dinner"] as MealType[]).map((m) => ({ value: m, label: MEAL_META[m].label }))}
        />
        <div className="flex items-center gap-4 text-[12.5px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded" style={{ background: ACTUAL }} /> Actual
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded" style={{ background: PREDICTED }} /> Predicted
          </span>
          <button
            onClick={() => setView(view === "chart" ? "table" : "chart")}
            className="rounded-full p-1.5 hover:bg-line-soft hover:text-ink"
            aria-label={view === "chart" ? "Show as table" : "Show as chart"}
            title={view === "chart" ? "Show as table" : "Show as chart"}
          >
            {view === "chart" ? <Table2 className="size-4" /> : <LineIcon className="size-4" />}
          </button>
        </div>
      </div>
      {view === "chart" ? (
        <div className="h-60 w-full pr-3">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#efebe3" />
              <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 11, fill: "#8a857c" }} tickLine={false} axisLine={{ stroke: "#e7e2d8" }} minTickGap={24} />
              <YAxis tick={{ fontSize: 11, fill: "#8a857c" }} tickLine={false} axisLine={false} width={36} domain={[(min: number) => Math.max(0, Math.floor((min - 5) / 20) * 20), (max: number) => Math.ceil((max + 5) / 20) * 20]} allowDecimals={false} />
              <Tooltip
                cursor={{ stroke: "#1b1a17", strokeOpacity: 0.15 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const r = payload[0].payload as Row;
                  const diff = r.predicted - r.actual;
                  return (
                    <div className="rounded-xl bg-ink px-3 py-2 text-xs text-white shadow-lift">
                      <p className="font-medium">{shortDate(r.date)} · {MEAL_META[r.mealType].label}</p>
                      <p className="mt-1 text-white/80">Actual <span className="num font-semibold text-white">{r.actual}</span></p>
                      <p className="text-white/80">Predicted <span className="num font-semibold text-white">{r.predicted}</span> <span className="text-white/60">({diff >= 0 ? "+" : ""}{diff})</span></p>
                    </div>
                  );
                }}
              />
              <Line type="linear" dataKey="actual" stroke={ACTUAL} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: "#fff", fill: ACTUAL }} activeDot={{ r: 5 }} isAnimationActive={false} />
              <Line type="linear" dataKey="predicted" stroke={PREDICTED} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: "#fff", fill: PREDICTED }} activeDot={{ r: 5 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="max-h-60 overflow-y-auto px-5">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-surface text-left text-xs text-muted">
              <tr><th className="py-1.5 font-medium">Date</th><th className="font-medium">Predicted</th><th className="font-medium">Actual</th><th className="font-medium">Difference</th></tr>
            </thead>
            <tbody className="num">
              {[...data].reverse().map((r) => (
                <tr key={r.date} className="border-t border-line-soft">
                  <td className="py-1.5">{shortDate(r.date)}</td><td>{r.predicted}</td><td>{r.actual}</td><td>{r.predicted - r.actual > 0 ? "+" : ""}{r.predicted - r.actual}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-2 px-5 text-xs text-muted">
        Average miss: <span className="num font-medium text-ink">±{err.toFixed(1)} plates</span> per {MEAL_META[meal].label.toLowerCase()} over the last {data.length} days
      </p>
    </div>
  );
}

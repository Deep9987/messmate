"use client";

import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { kg, shortDate } from "@/lib/format";

const BEFORE = "#c9c3b8";
const AFTER = "#257de0";

interface Day {
  date: string;
  leftover: number;
  cooked: number;
  meals: number;
}

export function WasteChart({ daily, launchDate, beforeAvg, afterAvg }: { daily: Day[]; launchDate: string; beforeAvg: number; afterAvg: number }) {
  const data = daily.filter((d) => d.meals === 3);
  const before = data.filter((d) => d.date < launchDate);
  const after = data.filter((d) => d.date >= launchDate);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 px-5 text-[12.5px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ background: BEFORE }} /> Before MessMate
          <span className="num text-faint">· avg {kg(beforeAvg)}/day</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ background: AFTER }} /> With MessMate
          <span className="num text-faint">· last 14 days avg {kg(afterAvg)}/day</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-ink/60" /> Average
        </span>
      </div>
      <div className="h-64 w-full pr-3">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barCategoryGap={2} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#efebe3" />
            <XAxis
              dataKey="date"
              tickFormatter={shortDate}
              tick={{ fontSize: 11, fill: "#8a857c" }}
              tickLine={false}
              axisLine={{ stroke: "#e7e2d8" }}
              minTickGap={28}
            />
            <YAxis tick={{ fontSize: 11, fill: "#8a857c" }} tickLine={false} axisLine={false} width={44} tickFormatter={(v) => `${v} kg`} />
            <Tooltip
              cursor={{ fill: "rgb(27 26 23 / 0.04)" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as Day;
                return (
                  <div className="rounded-xl bg-ink px-3 py-2 text-xs text-white shadow-lift">
                    <p className="font-medium">{shortDate(d.date)}</p>
                    <p className="mt-1 text-white/80">
                      Wasted <span className="num font-semibold text-white">{kg(d.leftover)}</span> of {kg(d.cooked)} cooked
                    </p>
                  </div>
                );
              }}
            />
            {before.length > 0 && (
              <ReferenceLine
                segment={[{ x: before[0].date, y: beforeAvg }, { x: before.at(-1)!.date, y: beforeAvg }]}
                stroke="#1b1a17"
                strokeOpacity={0.6}
                strokeWidth={1.5}
              />
            )}
            {after.length > 0 && (
              <ReferenceLine
                segment={[{ x: after[0].date, y: afterAvg }, { x: after.at(-1)!.date, y: afterAvg }]}
                stroke="#1b1a17"
                strokeOpacity={0.6}
                strokeWidth={1.5}
              />
            )}
            {after.length > 0 && <ReferenceLine x={after[0].date} stroke="#1b1a17" strokeOpacity={0.25} />}
            <Bar dataKey="leftover" radius={[4, 4, 0, 0]} isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.date} fill={d.date < launchDate ? BEFORE : AFTER} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

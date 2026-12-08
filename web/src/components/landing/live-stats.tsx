"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { inr } from "@/lib/format";
import { Skeleton } from "@/components/ui";

interface Stats {
  reductionPct: number;
  savedKg: number;
  savedRupees: number;
  accuracyPct: number | null;
  students: number;
  mealsServed: number;
}

export function LiveStats() {
  const { data } = useSWR<Stats>("/public/stats", fetcher);
  const items = data
    ? [
        { value: `${data.reductionPct}%`, label: "less food wasted per day" },
        { value: `${data.savedKg.toLocaleString("en-IN")} kg`, label: "food saved since launch" },
        { value: inr(data.savedRupees), label: "saved on ingredients" },
        { value: data.accuracyPct ? `${data.accuracyPct}%` : "–", label: "headcount prediction accuracy" },
      ]
    : null;

  return (
    <div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-line ring-1 ring-line lg:grid-cols-4">
        {(items ?? Array.from({ length: 4 })).map((it, i) => (
          <div key={i} className="bg-surface px-6 py-6 sm:py-7">
            {it ? (
              <>
                <p className="num font-display text-3xl font-semibold tracking-tight text-ink sm:text-[40px]">{it.value}</p>
                <p className="mt-1 text-sm text-muted">{it.label}</p>
              </>
            ) : (
              <>
                <Skeleton className="h-10 w-28" />
                <Skeleton className="mt-2 h-4 w-36" />
              </>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-muted">
        <span className="mr-1.5 inline-block size-1.5 translate-y-[-1px] rounded-full bg-brand align-middle" />
        Live from the demo hostel{data ? ` · ${data.students} students · ${data.mealsServed.toLocaleString("en-IN")} meals logged` : ""} · demo data is simulated
      </p>
    </div>
  );
}

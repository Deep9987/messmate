"use client";

import { Info } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { Card, Skeleton } from "@/components/ui";
import { MealChip } from "@/components/student/meal-toggle";
import { useStudentDashboard } from "@/components/student/use-dashboard";
import { DOW_LONG, dayLabel, shortDate } from "@/lib/format";

export default function WeekPlanner() {
  const { data, setSkip } = useStudentDashboard();

  if (!data) return <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>;

  const days = [...new Set(data.meals.map((m) => m.date))];
  const skipping = data.meals.filter((m) => m.optedOut).length;

  return (
    <>
      <PageHeader eyebrow="Next 7 days" title="Plan your week" />
      <div className="mb-5 flex items-start gap-3 rounded-2xl bg-saffron-soft px-4 py-3 text-sm text-saffron-ink animate-rise">
        <Info className="mt-0.5 size-4 shrink-0" />
        <p>
          Going home for the weekend or have plans? Skip those meals now. Breakfast locks at <b>10 PM the night before</b>, lunch at <b>10 AM</b> and dinner at <b>4 PM</b>.
          {skipping > 0 && <> You’re skipping <b>{skipping}</b> meal{skipping > 1 ? "s" : ""} this week.</>}
        </p>
      </div>
      <div className="space-y-3">
        {days.map((date, i) => (
          <Card key={date} className="p-4 animate-rise" style={{ animationDelay: `${i * 40}ms` }}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="sm:w-36">
                <p className="font-semibold">{dayLabel(date)}</p>
                <p className="text-[13px] text-muted">{DOW_LONG[new Date(date + "T00:00:00Z").getUTCDay()]}, {shortDate(date)}</p>
              </div>
              <div className="grid flex-1 grid-cols-3 gap-2.5">
                {data.meals.filter((m) => m.date === date).map((m) => (
                  <MealChip key={m.id} meal={m} onToggle={() => setSkip(m, !m.optedOut)} />
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

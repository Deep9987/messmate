"use client";

import { useState } from "react";
import { CalendarOff, Home, Info, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { Button, Card, CardHeader, Input, Skeleton, cx } from "@/components/ui";
import { MealChip } from "@/components/student/meal-toggle";
import { useStudentDashboard } from "@/components/student/use-dashboard";
import { api } from "@/lib/api";
import { DOW_LONG, MEAL_META, dayLabel, shortDate, type MealType } from "@/lib/format";

const PLAN_PRESETS = ["Going home", "Weekend trip", "Eating outside", "Extra plan"] as const;
const ALL_MEALS: MealType[] = ["breakfast", "lunch", "snacks", "dinner"];

export default function WeekPlanner() {
  const { data, setSkip, mutate } = useStudentDashboard();
  const days = data ? [...new Set(data.meals.map((m) => m.date))] : [];

  const [preset, setPreset] = useState<string>("Going home");
  const [note, setNote] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMeals, setSelectedMeals] = useState<MealType[]>(ALL_MEALS);
  const [busy, setBusy] = useState<"skip" | "clear" | null>(null);

  if (!data) return <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>;

  const skipping = data.meals.filter((m) => m.optedOut).length;
  const from = startDate || days[0] || "";
  const to = endDate || days[Math.min(2, days.length - 1)] || from;

  function toggleMeal(m: MealType) {
    setSelectedMeals((prev) =>
      prev.includes(m) ? (prev.length > 1 ? prev.filter((x) => x !== m) : prev) : [...prev, m],
    );
  }

  async function applyPlan(skip: boolean) {
    if (!from || !to) return;
    setBusy(skip ? "skip" : "clear");
    const reason = note.trim() ? `${preset}: ${note.trim()}` : preset;
    try {
      const res = await api<{ updated: number }>("/student/plan", {
        method: "PUT",
        body: {
          startDate: from,
          endDate: to < from ? from : to,
          skip,
          reason: skip ? reason : undefined,
          meals: selectedMeals,
        },
      });
      await mutate();
      toast.success(
        skip
          ? `Marked ${res.updated} meal${res.updated > 1 ? "s" : ""} as skipping (${reason})`
          : `Restored ${res.updated} meal${res.updated > 1 ? "s" : ""} to eating`,
      );
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Next 7 days" title="Plan your week" />

      <Card id="plan" className="mb-5 animate-rise">
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Home className="size-4 text-brand" /> Going home or extra plan
            </span>
          }
          subtitle="Mark a multi-day leave or special plan at once, or update it anytime before cutoff."
        />
        <div className="space-y-4 p-5 pt-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Plan type</p>
            <div className="flex flex-wrap gap-2">
              {PLAN_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPreset(p)}
                  className={cx(
                    "rounded-full px-3.5 py-1.5 text-[13px] font-medium ring-1 transition cursor-pointer",
                    preset === p
                      ? "bg-brand-soft text-brand-ink ring-brand/40"
                      : "bg-surface text-muted ring-line hover:text-ink",
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">From date</span>
              <select
                value={from}
                onChange={(e) => {
                  const next = e.target.value;
                  setStartDate(next);
                  if (to < next) setEndDate(next);
                }}
                className="h-10 w-full rounded-xl bg-surface px-3 text-sm text-ink ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand/60"
              >
                {days.map((d) => (
                  <option key={d} value={d}>
                    {dayLabel(d)} ({shortDate(d)})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">To date</span>
              <select
                value={to < from ? from : to}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-10 w-full rounded-xl bg-surface px-3 text-sm text-ink ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand/60"
              >
                {days
                  .filter((d) => d >= from)
                  .map((d) => (
                    <option key={d} value={d}>
                      {dayLabel(d)} ({shortDate(d)})
                    </option>
                  ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-muted">Extra note (optional)</span>
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={50}
                placeholder="e.g. Back Sunday night"
                className="h-10 text-sm"
              />
            </label>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Meals included</p>
            <div className="flex flex-wrap gap-2">
              {ALL_MEALS.map((m) => {
                const active = selectedMeals.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMeal(m)}
                    className={cx(
                      "rounded-xl px-3 py-1.5 text-xs font-medium ring-1 transition cursor-pointer",
                      active
                        ? "bg-ink text-white ring-ink"
                        : "bg-paper text-muted ring-line hover:text-ink",
                    )}
                  >
                    {MEAL_META[m].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button onClick={() => applyPlan(true)} loading={busy === "skip"} disabled={!!busy}>
              <CalendarOff className="size-4" /> Mark as skipping
            </Button>
            <Button variant="secondary" onClick={() => applyPlan(false)} loading={busy === "clear"} disabled={!!busy}>
              <RotateCcw className="size-4" /> I&apos;m back / Restore meals
            </Button>
          </div>
        </div>
      </Card>

      <div className="mb-5 flex items-start gap-3 rounded-2xl bg-saffron-soft px-4 py-3 text-sm text-saffron-ink animate-rise">
        <Info className="mt-0.5 size-4 shrink-0" />
        <p>
          Going home for the weekend or have plans? Skip those meals now. Breakfast locks at <b>10 PM the night before</b>, lunch at <b>10 AM</b>, snacks at <b>2:30 PM</b> and dinner at <b>4 PM</b>.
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
              <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-4">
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

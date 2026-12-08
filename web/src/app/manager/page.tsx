"use client";

import Link from "next/link";
import useSWR from "swr";
import { useState } from "react";
import { CalendarDays, CheckCircle2, Clock3, Gauge, Leaf, MessageSquareText, RotateCcw, ScanLine, Star, TrendingDown, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, EmptyState, Modal, Skeleton, cx } from "@/components/ui";
import { WasteChart } from "@/components/charts/waste-chart";
import { PredictionChart } from "@/components/charts/pred-chart";
import { DishChart } from "@/components/charts/dish-chart";
import { AttendanceHeatmap } from "@/components/charts/heatmap";
import { PredictionBreakdown } from "@/components/manager/prediction-breakdown";
import { KitchenOrder } from "@/components/manager/kitchen-order";
import { DishIcon } from "@/components/hostel";
import { dishIcon } from "@/lib/dishes";
import type { Prediction, Session } from "@/components/manager/types";
import { api, fetcher } from "@/lib/api";
import { MEAL_META, dayLabel, inr, kg, shortDate, timeIST, until, type MealType } from "@/lib/format";
import { useNow } from "@/lib/use-now";

interface Overview {
  hostel: string;
  enrolled: number;
  costPerKg: number;
  nextMeal: { session: Session; prediction: Prediction; attendedSoFar: number; recentOptOuts: { name: string; room_no: string; reason: string | null; created_at: string }[] } | null;
  today: (Session & { optOuts: number; attended: number; leftoverKg: number | null; cookedKg: number | null; predicted: number | null })[];
  impact: {
    launchDate: string;
    beforeAvgKg: number;
    recentAvgKg: number;
    reductionPct: number;
    savedKg: number;
    savedRupees: number;
    accuracyPct: number | null;
    mealsServed: number;
    daily: { date: string; leftover: number; cooked: number; meals: number }[];
  };
  predVsActual: { date: string; mealType: MealType; predicted: number; actual: number }[];
  heatmap: { mealType: MealType; dow: number; rate: number | null }[];
  dishPopularity: { dish: string; mealType: MealType; index: number; attendancePct: number; rating: number | null; votes: number }[];
  events: { id: number; title: string; kind: string; start_date: string; end_date: string; factor: number }[];
}

function Kpi({ icon: Icon, label, value, sub, accent }: { icon: React.ComponentType<{ className?: string }>; label: string; value: React.ReactNode; sub: React.ReactNode; accent?: boolean }) {
  return (
    <div className={cx("rounded-card p-5 shadow-card ring-1", accent ? "bg-ink text-white ring-ink" : "bg-surface ring-line/80")}>
      <div className={cx("flex items-center gap-2 text-[13px]", accent ? "text-white/70" : "text-muted")}>
        <Icon className="size-4" /> {label}
      </div>
      <p className="num mt-3 font-display text-[34px] font-semibold leading-none tracking-tight">{value}</p>
      <p className={cx("mt-2 text-[12.5px]", accent ? "text-white/60" : "text-muted")}>{sub}</p>
    </div>
  );
}

function NextMeal({ data }: { data: Overview }) {
  const n = data.nextMeal!;
  const p = n.prediction;
  const s = n.session;
  const now = useNow();
  const serving = now >= new Date(s.startsAt).getTime();
  const fill = Math.min(100, (n.attendedSoFar / Math.max(1, p.predicted)) * 100);

  return (
    <Card className="overflow-hidden">
      <div className="grid md:grid-cols-[1fr_1.1fr]">
        <div className="relative flex flex-col justify-between gap-6 bg-brand p-6 text-white">
          <div className="absolute inset-0 opacity-[0.1] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:18px_18px]" />
          <div className="relative">
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11.5px] font-medium">{dayLabel(s.date)} · {s.label}</span>
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-[11.5px] font-medium">
                {s.locked ? "Opt-outs closed" : `Cutoff ${until(s.cutoffAt, now)}`}
              </span>
            </div>
            <div className="mt-5 flex items-start gap-3.5">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-[30px]">{dishIcon(s.mainDish, s.mealType)}</span>
              <div className="min-w-0">
                <p className="text-sm text-white/70">{MEAL_META[s.mealType].time}</p>
                <h2 className="font-display text-[28px] font-semibold leading-tight tracking-tight">{s.mainDish}</h2>
                <p className="mt-1 text-sm text-white/70">{s.items}</p>
              </div>
            </div>
          </div>
          <div className="relative">
            <KitchenOrder plates={p.predicted} meal={s.mealType} />
          </div>
          <div className="relative">
            <p className="text-sm text-white/70">Expected plates</p>
            <div className="flex items-end gap-3">
              <p className="num font-display text-[76px] font-semibold leading-[0.9] tracking-tight">{p.predicted}</p>
              <p className="num pb-2 text-sm text-white/70">range<br />{p.low}–{p.high}</p>
            </div>
            <div className="mt-4 rounded-2xl bg-white/12 p-3.5">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-white/75">Cook</span>
                <span className="num text-xl font-semibold">{kg(p.recommendedKg)}</span>
              </div>
              <p className="num mt-0.5 text-right text-xs text-white/60">not {kg(p.cookForAllKg)} · saves {inr(p.savingKg * data.costPerKg)}</p>
            </div>
            {serving && (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-white/75">
                  <span>Checked in so far</span>
                  <span className="num">{n.attendedSoFar} / {p.predicted}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-saffron transition-all" style={{ width: `${fill}%` }} />
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="p-5 sm:p-6">
          <p className="mb-1 text-sm font-semibold">Why this number?</p>
          <p className="mb-2 text-xs text-muted">Every step of the forecast, so you can check it yourself.</p>
          <PredictionBreakdown p={p} date={s.date} costPerKg={data.costPerKg} />
          {n.recentOptOuts.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-muted">Latest opt-outs</p>
              <ul className="mt-1.5 space-y-1">
                {n.recentOptOuts.slice(0, 3).map((o, i) => (
                  <li key={i} className="flex justify-between gap-3 text-[13px]">
                    <span className="truncate">{o.name} <span className="text-muted">· {o.room_no}</span></span>
                    <span className="shrink-0 text-muted">{o.reason ?? "No reason"}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

function ResetDemo({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}><RotateCcw className="size-3.5" /> Reset demo</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Reset demo data?">
        <p className="text-sm text-muted">
          This deletes everything (including accounts you registered) and recreates 200 students with 90 days of fresh history ending today. It takes a few seconds.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            variant="danger"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api("/manager/reset-demo", { method: "POST" });
                toast.success("Demo data recreated");
                setOpen(false);
                onDone();
              } catch (e) {
                toast.error((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Reset everything
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default function ManagerDashboard() {
  const { data, mutate } = useSWR<Overview>("/manager/overview", fetcher, { refreshInterval: 30_000 });
  const now = useNow();
  const feedback = useSWR<{ feedback: { rating: number; comment: string; name: string; main_dish: string; meal_type: MealType; date: string }[] }>("/manager/feedback", fetcher);

  if (!data) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-96" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  const imp = data.impact;

  return (
    <>
      <PageHeader eyebrow={`${data.hostel} · ${data.enrolled} students`} title="Kitchen dashboard">
        <ResetDemo onDone={() => mutate()} />
        <Link href="/manager/scan"><Button><ScanLine className="size-4" /> Open scanner</Button></Link>
      </PageHeader>

      <div className="grid gap-5 xl:grid-cols-[1fr_20rem]">
        <div className="animate-rise">{data.nextMeal ? <NextMeal data={data} /> : <Card><EmptyState title="No upcoming meals" /></Card>}</div>
        <Card className="animate-rise [animation-delay:60ms]">
          <CardHeader title="Today" subtitle={shortDate(data.today[0]?.date ?? "")} />
          <ol className="relative mt-3 space-y-1 px-3 pb-4">
            {data.today.map((m) => {
              const done = m.status === "completed";
              const live = !done && now >= new Date(m.startsAt).getTime() && now <= new Date(m.endsAt).getTime();
              return (
                <li key={m.id} className="flex gap-3 rounded-xl p-2.5">
                  <span className="relative flex h-fit shrink-0">
                    <DishIcon dish={m.mainDish} meal={m.mealType} size="sm" />
                    <span className={cx("absolute -bottom-1 -right-1 flex size-4 items-center justify-center rounded-full ring-2 ring-surface", done ? "bg-brand text-white" : live ? "bg-saffron text-white" : "bg-line text-muted")}>
                      {done ? <CheckCircle2 className="size-3" /> : <Clock3 className="size-3" />}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{m.label}</p>
                      {live ? <Badge tone="saffron">Serving</Badge> : <span className="text-xs text-muted">{timeIST(m.startsAt)}</span>}
                    </div>
                    <p className="truncate text-[13px] text-muted">{m.mainDish}</p>
                    <p className="num mt-1 text-xs text-muted">
                      {done ? (
                        <>
                          <span className="font-medium text-ink">{m.attended}</span> ate · predicted {m.predicted ?? "–"}
                          {m.leftoverKg !== null && <> · {kg(m.leftoverKg)} left</>}
                        </>
                      ) : (
                        <>{m.optOuts} opted out{m.attended > 0 && <> · {m.attended} checked in</>}</>
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
          {data.events.length > 0 && (
            <div className="border-t border-line-soft px-5 py-4">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted"><CalendarDays className="size-3.5" /> Coming up</p>
              {data.events.slice(0, 2).map((e) => (
                <p key={e.id} className="mt-1.5 text-[13px]">
                  <span className="font-medium">{e.title}</span>{" "}
                  <span className="text-muted">· {shortDate(e.start_date)}–{shortDate(e.end_date)} · {e.factor > 1 ? "+" : ""}{Math.round((e.factor - 1) * 100)}% attendance</span>
                </p>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi accent icon={TrendingDown} label="Food waste" value={`−${imp.reductionPct}%`} sub={<>{kg(imp.recentAvgKg)}/day now vs {kg(imp.beforeAvgKg)}/day before</>} />
        <Kpi icon={Leaf} label="Food saved" value={`${imp.savedKg.toLocaleString("en-IN")} kg`} sub={<>≈ {inr(imp.savedRupees)} since {shortDate(imp.launchDate)}</>} />
        <Kpi icon={Gauge} label="Prediction accuracy" value={imp.accuracyPct ? `${imp.accuracyPct}%` : "–"} sub="Average over the last 30 days" />
        <Kpi icon={Users} label="Meals served" value={imp.mealsServed.toLocaleString("en-IN")} sub="Checked in with QR" />
      </div>

      <Card className="mt-5 animate-rise">
        <CardHeader title="Food wasted per day" subtitle="Leftovers logged after every meal. The line marks the day the mess started using MessMate." />
        <div className="pt-4 pb-4"><WasteChart daily={imp.daily} launchDate={imp.launchDate} beforeAvg={imp.beforeAvgKg} afterAvg={imp.recentAvgKg} /></div>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Predicted vs actual headcount" subtitle="How close the forecast was, meal by meal" />
          <div className="pt-4 pb-4"><PredictionChart rows={data.predVsActual} /></div>
        </Card>
        <Card>
          <CardHeader title="When students eat" subtitle="Share of students who eat each meal, on normal days (no exams or holidays)" />
          <div className="pt-5 pb-5"><AttendanceHeatmap cells={data.heatmap} /></div>
          <p className="border-t border-line-soft px-5 py-3 text-xs text-muted">
            Tip: low cells are good candidates for smaller batches or a menu change.
          </p>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader title="Dish popularity" subtitle="How many more or fewer students come when a dish is served, vs. that meal’s average" />
          <div className="pt-4 pb-4"><DishChart dishes={data.dishPopularity} /></div>
        </Card>
        <Card>
          <CardHeader title="What students are saying" subtitle="Latest ratings with comments" action={<MessageSquareText className="size-4 text-muted" />} />
          <ul className="mt-2 divide-y divide-line-soft">
            {(feedback.data?.feedback ?? []).slice(0, 8).map((f, i) => (
              <li key={i} className="px-5 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-[13px] font-medium">{dishIcon(f.main_dish, f.meal_type)} {f.main_dish} <span className="font-normal text-muted">· {dayLabel(f.date)}</span></p>
                  <span className="flex shrink-0 items-center gap-0.5 text-xs text-muted">
                    <Star className="size-3.5 fill-saffron text-saffron" /> {f.rating}
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-muted">“{f.comment}” <span className="text-faint">· {f.name}</span></p>
              </li>
            ))}
            {!feedback.data && <li className="p-5"><Skeleton className="h-24" /></li>}
          </ul>
        </Card>
      </div>
    </>
  );
}

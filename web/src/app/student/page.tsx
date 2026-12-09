"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarOff, Clock, Leaf, QrCode, Sparkles, Star, Target, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, DietDot, EmptyState, Modal, Skeleton, cx } from "@/components/ui";
import { MealChip } from "@/components/student/meal-toggle";
import { Chalkboard, DishIcon, Notice } from "@/components/hostel";
import { useStudentDashboard, type StudentMeal } from "@/components/student/use-dashboard";
import { api } from "@/lib/api";
import { MEAL_META, dayLabel, firstName, shortDate, timeIST, todayIST, until } from "@/lib/format";
import { dishIcon } from "@/lib/dishes";
import { useNow } from "@/lib/use-now";

const REASONS = ["Going home", "Eating outside", "Not hungry", "Exam / busy"];

function greeting() {
  const h = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}


function NextMealCard({ meal, onSkip }: { meal: StudentMeal; onSkip: (skip: boolean, reason?: string) => void }) {
  const now = useNow();
  const [picking, setPicking] = useState(false);
  const serving = now >= new Date(meal.startsAt).getTime() && now <= new Date(meal.endsAt).getTime();

  return (
    <Card className="relative overflow-hidden animate-rise">
      <div className={cx("absolute inset-x-0 top-0 h-1", meal.optedOut ? "bg-faint" : "bg-brand")} />
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={serving ? "brand" : "neutral"}>{serving ? "Serving now" : `${dayLabel(meal.date)} · ${MEAL_META[meal.mealType].time}`}</Badge>
          {!meal.locked && (
            <Badge tone="saffron"><Clock className="size-3" /> Cutoff {until(meal.cutoffAt, now)}</Badge>
          )}
        </div>
        <div className="mt-5 flex items-start gap-4">
          <DishIcon dish={meal.mainDish} meal={meal.mealType} size="xl" className={meal.optedOut ? "grayscale opacity-60" : ""} />
          <div className="min-w-0">
            <p className="text-sm font-medium text-muted">{meal.label}</p>
            <h2 className="mt-0.5 font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{meal.mainDish}</h2>
            <p className="mt-1.5 text-[15px] text-muted">{meal.items}</p>
          </div>
        </div>

        <div className="mt-6">
          {meal.attended ? (
            <div className="flex items-center gap-2 rounded-2xl bg-brand-soft px-4 py-3 text-sm font-medium text-brand-ink">
              <UtensilsCrossed className="size-4" /> Checked in. Enjoy your meal!
            </div>
          ) : meal.locked ? (
            <div className="rounded-2xl bg-paper px-4 py-3 text-sm text-muted ring-1 ring-line">
              {meal.optedOut ? "You skipped this meal." : "You're eating this meal."} The cutoff has passed, so the kitchen is already cooking.
              {!meal.optedOut && (
                <Link href="/student/qr" className="mt-2 flex items-center gap-1.5 font-medium text-brand">
                  <QrCode className="size-4" /> Show my QR pass at the counter
                </Link>
              )}
            </div>
          ) : meal.optedOut ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-paper px-4 py-3 ring-1 ring-line">
              <p className="text-sm">
                <span className="font-medium">You’re skipping this meal</span>
                {meal.optOutReason && <span className="text-muted"> · {meal.optOutReason}</span>}
              </p>
              <Button size="sm" variant="secondary" onClick={() => onSkip(false)}>Changed my mind, I’ll eat</Button>
            </div>
          ) : picking ? (
            <div className="animate-rise">
              <p className="mb-2.5 text-sm font-medium">Why are you skipping? <span className="font-normal text-muted">(optional)</span></p>
              <div className="flex flex-wrap gap-2">
                {REASONS.map((r) => (
                  <Button key={r} size="sm" variant="secondary" onClick={() => { setPicking(false); onSkip(true, r); }}>{r}</Button>
                ))}
                <Button size="sm" variant="ghost" onClick={() => { setPicking(false); onSkip(true); }}>Just skip</Button>
                <Button size="sm" variant="ghost" onClick={() => setPicking(false)}>Cancel</Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex h-12 items-center gap-2 rounded-full bg-brand-soft px-5 text-[15px] font-medium text-brand-ink">
                <span className="size-2 rounded-full bg-brand" /> You’re eating
              </span>
              <Button size="lg" variant="secondary" onClick={() => setPicking(true)}>Skip this meal</Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

function RateModal({ meal, onClose, onDone }: { meal: StudentMeal; onClose: () => void; onDone: () => void }) {
  const [rating, setRating] = useState(meal.rating ?? 0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal open onClose={onClose} title={`Rate ${meal.mainDish}`}>
      <p className="text-sm text-muted">{dayLabel(meal.date)} · {meal.label}</p>
      <div className="mt-4 flex gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => setRating(n)} aria-label={`${n} stars`} className="rounded-lg p-1 transition hover:scale-110">
            <Star className={cx("size-8", n <= rating ? "fill-saffron text-saffron" : "text-line")} />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={200}
        placeholder="Anything the mess should know? (optional)"
        className="mt-4 h-24 w-full resize-none rounded-xl bg-surface p-3 text-sm ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-brand/60"
      />
      <Button
        className="mt-4 w-full"
        disabled={!rating}
        loading={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await api("/student/feedback", { method: "POST", body: { sessionId: meal.id, rating, comment: comment || undefined } });
            toast.success("Thanks for the feedback!");
            onDone();
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        Submit rating
      </Button>
    </Modal>
  );
}

const NOTICE_TEXT: Record<string, string> = {
  exam: "Mess timings unchanged. All the best! 📚",
  holiday: "Going home? Skip your meals in advance 🏠",
  festival: "Eating at the stalls? Skip those meals 🎉",
  other: "Plan your meals accordingly.",
};

function TodayBoard({ meals, joinedAt }: { meals: StudentMeal[]; joinedAt: string }) {
  if (!meals.length) return null;
  return (
    <Chalkboard title="Aaj ka menu" subtitle={dayLabel(meals[0].date) === "Today" ? shortDate(meals[0].date) : dayLabel(meals[0].date)}>
      <ul className="space-y-2.5">
        {meals.map((m) => {
          const beforeJoining = !m.attended && m.startsAt < joinedAt;
          const status = m.attended ? "eaten ✓" : m.optedOut ? "skipping ✗" : beforeJoining ? "—" : m.status === "completed" ? "missed" : "eating ✓";
          return (
            <li key={m.id} className="flex items-center gap-3">
              <span className={cx("text-[24px]", m.optedOut && "grayscale opacity-50")}>{dishIcon(m.mainDish, m.mealType)}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] leading-none text-[#f6d77a]">{m.label} · {MEAL_META[m.mealType].time}</p>
                <p className={cx("truncate text-[18px] leading-tight", m.optedOut && "text-white/50 line-through")}>{m.items}</p>
              </div>
              <span className={cx("shrink-0 text-[15px]", m.optedOut ? "text-[#f3a19a]" : beforeJoining ? "text-white/40" : "text-[#9fe0a8]")}>{status}</span>
            </li>
          );
        })}
      </ul>
    </Chalkboard>
  );
}

export default function StudentHome() {
  const { data, setSkip, mutate } = useStudentDashboard();
  const [rating, setRating] = useState<StudentMeal | null>(null);
  const now = useNow();

  if (!data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64" />
        <div className="grid grid-cols-3 gap-3"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      </div>
    );
  }

  const next = data.meals.find((m) => new Date(m.endsAt).getTime() > now);
  const tomorrow = data.meals.filter((m) => m.date === (next && next.date !== todayIST() ? next.date : data.meals.find((x) => x.date > todayIST())?.date));

  return (
    <>
      <PageHeader eyebrow={`${data.hostel} · Room ${data.user.roomNo}`} title={`${greeting()}, ${firstName(data.user.name)}`}>
        <Link href="/student/week#plan">
          <Button variant="secondary"><CalendarOff className="size-4" /> Going home / Plan</Button>
        </Link>
        <Link href="/student/qr">
          <Button variant="secondary"><QrCode className="size-4" /> My QR pass</Button>
        </Link>
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          {next ? <NextMealCard meal={next} onSkip={(skip, reason) => setSkip(next, skip, reason)} /> : <Card><EmptyState title="No upcoming meals" /></Card>}

          <TodayBoard meals={data.meals.filter((m) => m.date === todayIST())} joinedAt={data.user.joinedAt} />

          {tomorrow.length > 0 && (
            <Card>
              <CardHeader
                title={`Plan ${dayLabel(tomorrow[0].date).toLowerCase()}`}
                subtitle="Tap a meal to skip it. Every skip helps the kitchen cook less."
                action={<Link href="/student/week" className="text-sm font-medium text-brand hover:underline">Whole week</Link>}
              />
              <div className="grid grid-cols-2 gap-2.5 p-5 sm:grid-cols-4">
                {tomorrow.map((m) => (
                  <MealChip key={m.id} meal={m} onToggle={() => setSkip(m, !m.optedOut)} />
                ))}
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-5">
          {data.notices.length > 0 && (
            <div className="grid gap-4 pt-1 sm:grid-cols-2 lg:grid-cols-1">
              {data.notices.slice(0, 2).map((n, i) => (
                <Notice key={n.id} tilt={i % 2 ? 1.2 : -1.2}>
                  <span className="font-bold">📢 {n.title}</span>
                  <span className="text-[#7a6420]"> · {shortDate(n.startDate)}–{shortDate(n.endDate)}</span>
                  <br />
                  {NOTICE_TEXT[n.kind]}
                </Notice>
              ))}
            </div>
          )}
          <Card className="overflow-hidden">
            <div className="bg-brand p-5 text-white">
              <p className="flex items-center gap-1.5 text-sm text-white/75"><Leaf className="size-4" /> Your impact · last 30 days</p>
              <p className="num mt-2 font-display text-5xl font-semibold tracking-tight">{data.stats.savedKg} <span className="text-2xl text-white/70">kg</span></p>
              <p className="mt-1 text-sm text-white/75">of food not cooked because you skipped in advance</p>
            </div>
            <div className="grid grid-cols-3 divide-x divide-line-soft">
              {[
                { icon: UtensilsCrossed, v: data.stats.eaten, l: "meals eaten" },
                { icon: Sparkles, v: data.stats.skippedInAdvance, l: "skipped in advance" },
                { icon: Target, v: data.stats.skippedInAdvance + data.stats.noShows > 0 ? `${data.stats.planningScore}%` : "—", l: "planning score" },
              ].map((s) => (
                <div key={s.l} className="p-4">
                  <s.icon className="size-4 text-muted" />
                  <p className="num mt-2 text-xl font-semibold">{s.v}</p>
                  <p className="text-xs text-muted">{s.l}</p>
                </div>
              ))}
            </div>
            {data.stats.noShows > 0 && (
              <p className="border-t border-line-soft px-5 py-3 text-[13px] text-muted">
                You missed <span className="font-medium text-ink">{data.stats.noShows} meals</span> without telling the mess. Skipping in advance raises your planning score.
              </p>
            )}
          </Card>

          <Card>
            <CardHeader title="Recent meals" subtitle="Rate what you ate. The mess sees every rating." />
            {data.recent.length === 0 && (
              <EmptyState title="No meals yet">Your meals show up here after you eat in the mess. Show your QR pass at the counter.</EmptyState>
            )}
            <ul className="mt-2 divide-y divide-line-soft">
              {data.recent.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                  <DishIcon dish={m.mainDish} meal={m.mealType} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{m.mainDish}</p>
                    <p className="text-xs text-muted">{dayLabel(m.date)} · {m.label}</p>
                  </div>
                  {m.attended ? (
                    <button onClick={() => setRating(m)} className="flex items-center gap-0.5 rounded-full px-2 py-1 hover:bg-line-soft" aria-label="Rate meal">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className={cx("size-3.5", m.rating && n <= m.rating ? "fill-saffron text-saffron" : "text-line")} />
                      ))}
                    </button>
                  ) : (
                    <Badge>{m.optedOut ? "Skipped" : "Missed"}</Badge>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          <div className="flex items-center gap-2 px-1 text-xs text-muted">
            <DietDot diet={data.user.diet} /> {data.user.diet === "veg" ? "Vegetarian" : "Non-vegetarian"} · {data.user.rollNo}
          </div>
        </div>
      </div>

      {rating && <RateModal key={rating.id} meal={rating} onClose={() => setRating(null)} onDone={() => { setRating(null); mutate(); }} />}
      {next && !next.locked && <p className="sr-only">Cutoff for {next.label} at {timeIST(next.cutoffAt)}</p>}
    </>
  );
}

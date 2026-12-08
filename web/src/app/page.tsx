import Link from "next/link";
import {
  ArrowRight, BarChart3, BellRing, CalendarDays, ChefHat, Leaf, QrCode, ScanLine, Smartphone, Sparkles, Star, UtensilsCrossed,
} from "lucide-react";
import { Logo } from "@/components/ui";
import { HeroMock } from "@/components/landing/hero-mock";
import { LiveStats } from "@/components/landing/live-stats";

const steps = [
  {
    icon: Smartphone,
    title: "Students tap “Skip”",
    body: "Going home, eating out, or skipping breakfast? One tap before the cutoff tells the kitchen. No forms, no register.",
  },
  {
    icon: Sparkles,
    title: "MessMate predicts the headcount",
    body: "It learns from past weeks, the weekday, the dish on the menu, and exams or holidays, then explains every number.",
  },
  {
    icon: ChefHat,
    title: "The kitchen cooks the right amount",
    body: "The manager sees exactly how many kg to cook. A daily QR check-in at the counter measures who actually came.",
  },
];

const features = [
  { icon: ScanLine, title: "QR check-in that can't be faked", body: "Each student's QR code changes every day, so yesterday's screenshot won't work." },
  { icon: BarChart3, title: "Explainable predictions", body: "No black box. Every forecast shows enrolled, opt-outs, show-up rate and adjustments, step by step." },
  { icon: CalendarDays, title: "Exam & holiday aware", body: "Mark exam weeks, fests and breaks. The forecast adjusts for them automatically." },
  { icon: Star, title: "Dish popularity & ratings", body: "See which dishes students skip and which they love, so the menu improves too." },
  { icon: Leaf, title: "Waste you can measure", body: "Log leftovers after every meal and watch the waste trend fall, in kg and rupees." },
  { icon: BellRing, title: "Cutoffs built in", body: "Opt-outs lock before cooking starts, so the kitchen always plans on final numbers." },
];

const stack = ["Next.js 16", "React 19", "TypeScript", "Node.js + Express 5", "PostgreSQL", "Tailwind CSS 4", "Recharts", "JWT auth", "Vercel"];

export default function Home() {
  return (
    <div className="overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-paper/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Link href="/" aria-label="MessMate home"><Logo /></Link>
          <nav className="hidden items-center gap-7 text-sm text-muted md:flex">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#demo" className="hover:text-ink">Live demo</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login" className="hidden rounded-full px-4 py-2 text-sm font-medium text-muted hover:text-ink sm:block">Log in</Link>
            <Link href="/login" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4.5 text-sm font-medium text-white transition hover:bg-ink/85">
              Open demo <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      <section className="relative">
        <div className="grain absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-14 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-[13px] font-medium text-muted ring-1 ring-line">
              <UtensilsCrossed className="size-3.5 text-brand" /> For college hostel & PG messes
            </span>
            <p className="mt-7 font-hand text-[26px] leading-none text-saffron-ink">
              “Aaj kitne log khaayenge?”
              <svg viewBox="0 0 220 12" className="mt-1 h-3 w-56 text-turmeric" aria-hidden><path d="M2 8 Q 55 1 110 7 T 218 5" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" /></svg>
            </p>
            <h1 className="mt-4 font-display text-[44px] font-semibold leading-[1.02] tracking-[-0.02em] sm:text-6xl lg:text-[68px]">
              Cook for the students who are <em className="font-medium text-brand">actually coming.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              Every hostel mess asks this before cooking, and usually guesses. Students go home, eat at the dhaba or sleep through breakfast,
              and the extra dal and rice end up in the bin. MessMate lets students skip a meal in one tap, predicts the headcount,
              and tells the cook exactly how much to make.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/login?as=manager" className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-6 text-[15px] font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] transition hover:bg-brand-strong">
                Try the manager dashboard <ArrowRight className="size-4" />
              </Link>
              <Link href="/login?as=student" className="inline-flex h-12 items-center gap-2 rounded-full bg-surface px-6 text-[15px] font-medium ring-1 ring-line transition hover:ring-faint">
                Try the student app
              </Link>
            </div>
            <p className="mt-4 text-[13px] text-muted">No sign-up needed. Demo accounts are ready.</p>
          </div>
          <HeroMock />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-24">
        <LiveStats />
      </section>

      <section id="how" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <p className="text-sm font-medium text-brand">How it works</p>
          <h2 className="mt-2 max-w-2xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">Three small habits. Much less food in the bin.</h2>
          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {steps.map((s, i) => (
              <div key={s.title} className="relative">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-soft text-brand"><s.icon className="size-5" /></span>
                  <span className="font-display text-sm text-faint">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-16 rounded-3xl bg-paper p-6 ring-1 ring-line sm:p-8">
            <p className="text-sm font-medium text-muted">The prediction, in one line</p>
            <p className="num mt-3 overflow-x-auto whitespace-nowrap font-mono text-[15px] sm:text-lg">
              plates = (<span className="text-brand">enrolled</span> − <span className="text-saffron-ink">opt-outs</span>) × <span className="text-[#1b64be]">show-up rate</span> × dish × event
            </p>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
              The show-up rate is a weighted average of the same meal on the last four same weekdays (recent weeks count more).
              The dish factor compares today’s dish with what was served on those days. The event factor comes from the exam and holiday calendar.
            </p>
          </div>
        </div>
      </section>

      <section id="features" className="scroll-mt-20 mx-auto max-w-6xl px-5 py-24">
        <p className="text-sm font-medium text-brand">Features</p>
        <h2 className="mt-2 max-w-2xl font-display text-4xl font-semibold tracking-tight sm:text-5xl">Everything a mess needs, nothing it doesn’t.</h2>
        <div className="mt-14 grid gap-px overflow-hidden rounded-3xl bg-line ring-1 ring-line sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="group bg-surface p-7 transition-colors hover:bg-paper">
              <f.icon className="size-6 text-brand transition-transform group-hover:-translate-y-0.5" />
              <h3 className="mt-5 font-semibold tracking-tight">{f.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="demo" className="scroll-mt-20 mx-auto max-w-6xl px-5 pb-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-14 text-white sm:px-12">
          <div className="absolute -right-24 -top-24 size-80 rounded-full bg-brand/40 blur-3xl" />
          <div className="absolute -bottom-32 left-10 size-72 rounded-full bg-saffron/25 blur-3xl" />
          <div className="relative grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">See it working with a real-looking hostel.</h2>
              <p className="mt-4 max-w-lg text-white/70">
                The demo hostel has 200 students and 90 days of history: 45 days before MessMate and 45 days after. Log in as either side and click around.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { as: "student", who: "Aarav Sharma", role: "Student", email: "student@messmate.app", icon: QrCode },
                { as: "manager", who: "Rajesh Kumar", role: "Mess manager", email: "manager@messmate.app", icon: BarChart3 },
              ].map((d) => (
                <Link key={d.as} href={`/login?as=${d.as}`} className="group rounded-2xl bg-white/8 p-5 ring-1 ring-white/10 transition hover:bg-white/12">
                  <d.icon className="size-5 text-saffron" />
                  <p className="mt-4 font-semibold">{d.who}</p>
                  <p className="text-sm text-white/60">{d.role}</p>
                  <p className="mt-4 font-mono text-xs text-white/50">{d.email}<br />demo1234</p>
                  <p className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-white">Open <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Logo />
            <p className="mt-2 text-sm text-muted">Built as a BCA project · Less waste, better meals.</p>
          </div>
          <div className="flex max-w-md flex-wrap gap-1.5 sm:justify-end">
            {stack.map((s) => (
              <span key={s} className="rounded-full bg-surface px-2.5 py-1 text-xs text-muted ring-1 ring-line">{s}</span>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}

import Link from "next/link";
import {
  ArrowRight, BarChart3, BellRing, CalendarDays, ChefHat, Leaf, QrCode, ScanLine, Smartphone, Sparkles, Star, UtensilsCrossed,
} from "lucide-react";
import { Logo } from "@/components/ui";
import { HeroMock } from "@/components/landing/hero-mock";
import { LiveStats } from "@/components/landing/live-stats";
import { SiteHeader } from "@/components/landing/site-header";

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

export default function Home() {
  return (
    <div className="overflow-x-clip">
      <SiteHeader />

      <section className="relative flex min-h-[calc(100dvh-61px)] items-center">
        <div className="grain absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="grid w-full items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:py-12">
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
              <Link href="/register" className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-6 text-[15px] font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] transition hover:bg-brand-strong">
                Create student account <ArrowRight className="size-4" />
              </Link>
              <Link href="/login" className="inline-flex h-12 items-center gap-2 rounded-full bg-surface px-6 text-[15px] font-medium ring-1 ring-line transition hover:ring-faint">
                Log in
              </Link>
            </div>
          </div>
          <HeroMock />
        </div>
      </section>

      <section className="w-full px-4 pb-16 sm:px-6 lg:px-8">
        <LiveStats />
      </section>

      <section id="how" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="w-full px-4 py-16 sm:px-6 lg:px-8">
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

      <section id="features" className="scroll-mt-20 w-full px-4 py-16 sm:px-6 lg:px-8">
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

      <section id="get-started" className="scroll-mt-20 w-full px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-14 text-white sm:px-12">
          <div className="absolute -right-24 -top-24 size-80 rounded-full bg-brand/40 blur-3xl" />
          <div className="absolute -bottom-32 left-10 size-72 rounded-full bg-saffron/25 blur-3xl" />
          <div className="relative grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Ready for your hostel mess.</h2>
              <p className="mt-4 max-w-lg text-white/70">
                Sign in with your student or mess manager account, or register as a new student to start planning your meals and get your daily QR pass.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link href="/register" className="group rounded-2xl bg-white/8 p-5 ring-1 ring-white/10 transition hover:bg-white/12">
                <QrCode className="size-5 text-saffron" />
                <p className="mt-4 font-semibold">New student</p>
                <p className="text-sm text-white/60">Create an account with your roll number and room.</p>
                <p className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-white">Register <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></p>
              </Link>
              <Link href="/login" className="group rounded-2xl bg-white/8 p-5 ring-1 ring-white/10 transition hover:bg-white/12">
                <BarChart3 className="size-5 text-saffron" />
                <p className="mt-4 font-semibold">Existing member</p>
                <p className="text-sm text-white/60">Log in as a student or mess manager.</p>
                <p className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-white">Log in <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></p>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-line bg-surface/60">
        <div className="flex w-full flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <Logo />
            <p className="mt-2 text-sm text-muted">Cook for who&apos;s coming · Less waste, better meals.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-6 text-sm text-muted">
            <a href="#how" className="transition-colors hover:text-ink">How it works</a>
            <a href="#features" className="transition-colors hover:text-ink">Features</a>
            <Link href="/login" className="transition-colors hover:text-ink">Log in</Link>
            <Link href="/register" className="transition-colors hover:text-ink">Register</Link>
            <span className="text-faint">·</span>
            <span className="text-xs text-faint">© {new Date().getFullYear()} MessMate</span>
          </nav>
        </div>
      </footer>
    </div>
  );
}

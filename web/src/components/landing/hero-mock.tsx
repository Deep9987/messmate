import { CalendarCheck, TrendingDown } from "lucide-react";

/** A static illustration of the manager dashboard for the landing page */
export function HeroMock() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-br from-brand-soft via-transparent to-saffron-soft blur-2xl" />
      <div className="rounded-[1.75rem] bg-surface p-5 shadow-lift ring-1 ring-line sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted">Tonight · Dinner</p>
            <p className="mt-0.5 font-medium">Paneer Butter Masala</p>
          </div>
          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-medium text-brand-ink">Cutoff 4:00 PM</span>
        </div>
        <div className="mt-5 flex items-end gap-3">
          <p className="num font-display text-6xl font-semibold leading-none tracking-tight">174</p>
          <div className="pb-1.5 text-sm text-muted">
            plates expected
            <br />
            <span className="num">range 169–179</span>
          </div>
        </div>
        <div className="mt-5 space-y-2 text-[13px]">
          {[
            ["Enrolled students", "200"],
            ["Opted out", "− 23"],
            ["Show-up rate (last 4 Sundays)", "× 97.2%"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-dashed border-line pb-2">
              <span className="text-muted">{k}</span>
              <span className="num font-medium">{v}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between rounded-2xl bg-brand px-4 py-3 text-white">
          <div>
            <p className="text-xs text-white/70">Cook</p>
            <p className="num text-lg font-semibold">76.7 kg</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-white/70">instead of</p>
            <p className="num text-lg font-semibold text-white/60 line-through decoration-saffron decoration-2">84 kg</p>
          </div>
        </div>
      </div>

      <div className="absolute -right-3 top-[6.6rem] hidden animate-rise rounded-2xl bg-surface px-3.5 py-2.5 shadow-lift ring-1 ring-line [animation-delay:.3s] sm:flex sm:items-center sm:gap-2.5 lg:-right-10">
        <span className="rounded-xl bg-saffron-soft p-1.5 text-saffron-ink"><CalendarCheck className="size-4" /></span>
        <div className="text-xs">
          <p className="font-medium">Aarav skipped dinner</p>
          <p className="text-muted">Going home for the weekend</p>
        </div>
      </div>
      <div className="absolute -bottom-9 left-6 hidden animate-rise rounded-2xl bg-ink px-3.5 py-2.5 text-white shadow-lift [animation-delay:.5s] sm:flex sm:items-center sm:gap-2.5 lg:-left-8">
        <span className="rounded-xl bg-white/10 p-1.5"><TrendingDown className="size-4" /></span>
        <div className="text-xs">
          <p className="font-medium">Waste cut by half</p>
          <p className="text-white/60">vs. before MessMate</p>
        </div>
      </div>
    </div>
  );
}

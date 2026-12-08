import { Chalkboard, Notice, Thali } from "@/components/hostel";

const TODAY = [
  { icon: "🫓", meal: "Breakfast", dish: "Aloo Paratha, curd & chai", time: "7:30" },
  { icon: "🫘", meal: "Lunch", dish: "Rajma Chawal, roti, salad", time: "12:30" },
  { icon: "🧀", meal: "Dinner", dish: "Paneer Butter Masala, dal", time: "7:30" },
];

/** Landing illustration: the mess menu board, a pinned note and a thali */
export function HeroMock() {
  return (
    <div className="relative mx-auto w-full max-w-md pb-40 pt-6 sm:pb-44 lg:max-w-none">
      <Chalkboard title="Aaj ka menu" className="rotate-[0.6deg]">
        <ul className="space-y-3">
          {TODAY.map((m) => (
            <li key={m.meal} className="flex items-center gap-3">
              <span className="text-[26px]">{m.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] leading-none text-[#f6d77a]">{m.meal} · {m.time}</p>
                <p className="truncate text-[19px] leading-tight">{m.dish}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-lg border-2 border-dashed border-white/20 px-3 py-2 text-[17px] leading-snug">
          Tonight: <span className="text-[#9fe0a8]">172 plates</span> expected
          <br />
          Cook <span className="text-[#9fe0a8]">76 kg</span>, not 84 kg ✓
        </div>
      </Chalkboard>

      <div className="absolute -right-2 -top-3 z-10 w-44 animate-rise [animation-delay:.25s] sm:-right-6 lg:-right-10">
        <Notice tilt={5}>
          <span className="font-bold">Aarav, A-101</span>
          <br />
          Skipping dinner, going home 🏠
        </Notice>
      </div>

      <div className="absolute bottom-0 left-2 w-44 animate-rise [animation-delay:.4s] sm:w-48 lg:-left-6 lg:w-52">
        <Thali className="w-full drop-shadow-xl" />
      </div>

      <div className="absolute bottom-12 right-0 animate-rise rounded-2xl bg-surface px-4 py-3 shadow-lift ring-1 ring-line [animation-delay:.55s] sm:right-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Wasted food</p>
        <p className="num mt-0.5 font-display text-2xl font-semibold">
          <span className="text-faint line-through decoration-danger/70">48</span> → 22 <span className="text-base text-muted">kg/day</span>
        </p>
      </div>
    </div>
  );
}

// Hostel-mess visual elements: thali illustration, chalkboard, notices, dish icons, mess timings.
import { dishIcon, MESS_TIMINGS } from "@/lib/dishes";
import type { MealType } from "@/lib/format";
import { cx } from "@/lib/cx";

const MEAL_TINT: Record<MealType, string> = {
  breakfast: "bg-[#fcefd4]",
  lunch: "bg-[#e3f0e6]",
  snacks: "bg-[#f3e8ff]",
  dinner: "bg-[#e7ebf8]",
};

export function DishIcon({ dish, meal, size = "md", className }: { dish: string; meal?: MealType; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-2xl ring-1 ring-black/5",
        meal ? MEAL_TINT[meal] : "bg-line-soft",
        size === "sm" && "size-8 rounded-xl text-[17px]",
        size === "md" && "size-11 text-[22px]",
        size === "lg" && "size-16 text-[34px]",
        size === "xl" && "size-20 rounded-3xl text-[44px]",
        className,
      )}
    >
      {dishIcon(dish, meal)}
    </span>
  );
}

/** Steel thali illustration: dal, sabzi, paneer, raita, rice, rotis and salad */
export function Thali({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label="A steel thali with dal, sabzi, rice and rotis">
      <defs>
        <radialGradient id="steel" cx="40%" cy="35%" r="75%">
          <stop offset="0" stopColor="#fbfcfc" />
          <stop offset="0.6" stopColor="#dfe4e7" />
          <stop offset="1" stopColor="#b9c1c6" />
        </radialGradient>
        <radialGradient id="bowl" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#b7bfc4" />
        </radialGradient>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#1b1a17" floodOpacity="0.18" />
        </filter>
      </defs>
      {/* plate */}
      <circle cx="200" cy="200" r="186" fill="url(#steel)" filter="url(#soft)" />
      <circle cx="200" cy="200" r="186" fill="none" stroke="#a4acb2" strokeWidth="2" />
      <circle cx="200" cy="200" r="158" fill="#e7ebee" stroke="#c3cacf" strokeWidth="2" />
      <ellipse cx="140" cy="95" rx="70" ry="18" fill="#fff" opacity="0.35" transform="rotate(-30 140 95)" />

      {/* rice mound */}
      <ellipse cx="222" cy="252" rx="74" ry="44" fill="#fbf8ee" stroke="#e6dfc9" strokeWidth="2" />
      {Array.from({ length: 26 }).map((_, i) => {
        const x = 165 + ((i * 37) % 112);
        const y = 228 + ((i * 23) % 46);
        return <rect key={i} x={x} y={y} width="7" height="2.6" rx="1.3" fill="#e9e1c8" transform={`rotate(${(i * 47) % 180} ${x} ${y})`} />;
      })}
      <circle cx="232" cy="236" r="5" fill="#7a9b3a" />
      <circle cx="244" cy="240" r="3" fill="#7a9b3a" />

      {/* rotis */}
      <circle cx="118" cy="292" r="54" fill="#d9a55a" stroke="#b9823a" strokeWidth="2" />
      <circle cx="140" cy="272" r="54" fill="#e6b86f" stroke="#c48d42" strokeWidth="2" />
      {[[120, 255], [152, 262], [133, 290], [160, 290], [118, 272], [145, 245]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={5 + (i % 3)} ry={3.5} fill="#a8692a" opacity="0.55" />
      ))}

      {/* salad: onion, lemon, chilli */}
      <circle cx="306" cy="300" r="15" fill="none" stroke="#b05a8c" strokeWidth="4" />
      <circle cx="306" cy="300" r="8" fill="none" stroke="#c97aa7" strokeWidth="3" />
      <path d="M318 262 a20 20 0 0 1 38 8 z" fill="#f2d34f" stroke="#d6a91d" strokeWidth="2" />
      <path d="M272 330 q22 10 48 -6" stroke="#3f8a2a" strokeWidth="6" strokeLinecap="round" fill="none" />

      {/* katoris */}
      {[
        { x: 128, y: 120, food: "#e8b23b", dots: "#b5651d" }, // dal
        { x: 236, y: 98, food: "#7f9f36", dots: "#c9662b" }, // sabzi
        { x: 312, y: 178, food: "#f2ede1", dots: "#6f9a3a" }, // raita
        { x: 86, y: 212, food: "#e07a35", dots: "#fff1dc" }, // paneer
      ].map((b, i) => (
        <g key={i}>
          <circle cx={b.x} cy={b.y + 4} r="48" fill="#1b1a17" opacity="0.08" />
          <circle cx={b.x} cy={b.y} r="48" fill="url(#bowl)" stroke="#a4acb2" strokeWidth="2" />
          <circle cx={b.x} cy={b.y} r="38" fill={b.food} />
          {[[-14, -8], [10, -14], [16, 8], [-6, 12], [-18, 6], [4, 0]].map(([dx, dy], j) =>
            i === 3 ? (
              <rect key={j} x={b.x + dx - 4} y={b.y + dy - 4} width="9" height="9" rx="2" fill={b.dots} />
            ) : (
              <circle key={j} cx={b.x + dx} cy={b.y + dy} r={i === 2 ? 1.8 : 3} fill={b.dots} opacity="0.85" />
            ),
          )}
          <ellipse cx={b.x - 14} cy={b.y - 18} rx="14" ry="6" fill="#fff" opacity="0.35" transform={`rotate(-30 ${b.x - 14} ${b.y - 18})`} />
        </g>
      ))}
      {/* pickle */}
      <path d="M182 168 q12 -10 22 0 q-4 12 -22 0z" fill="#b8341f" />
    </svg>
  );
}

/** Mess menu board with a wooden frame and chalk handwriting */
export function Chalkboard({ title, subtitle, children, className }: { title?: React.ReactNode; subtitle?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cx("chalkboard relative rounded-2xl p-6 pt-5 font-hand sm:p-7 sm:pt-6", className)}>
      {title && (
        <div className="mb-3 flex items-baseline justify-between gap-3 border-b-2 border-dashed border-white/15 pb-2">
          <p className="text-[26px] font-bold leading-none tracking-wide text-[#fdf6d8]">{title}</p>
          {subtitle && <p className="text-[15px] text-white/60">{subtitle}</p>}
        </div>
      )}
      {children}
      {/* chalk + duster on the ledge */}
      <span className="absolute -bottom-1 right-10 h-2 w-9 rounded-sm bg-[#f5f2e6] shadow" />
      <span className="absolute -bottom-1.5 right-24 h-3 w-14 rounded-sm bg-[#6b4a2a] shadow" />
    </div>
  );
}

/** A pinned paper notice, like the mess notice board */
export function Notice({ children, className, tilt = -1 }: { children: React.ReactNode; className?: string; tilt?: number }) {
  return (
    <div
      className={cx("relative rounded-sm bg-note px-4 pb-3.5 pt-5 font-hand text-[17px] leading-snug text-[#4a3a12] shadow-[0_8px_18px_-10px_rgb(27_26_23/0.45)]", className)}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <span className="absolute left-1/2 top-1.5 size-3.5 -translate-x-1/2 rounded-full bg-[#d23b2a] shadow-[inset_-2px_-2px_0_rgb(0_0_0/0.2),0_2px_3px_rgb(0_0_0/0.3)]" />
      {children}
    </div>
  );
}

export function MessTimings({ dark = false }: { dark?: boolean }) {
  return (
    <div className={cx("rounded-2xl p-3.5", dark ? "bg-white/8 text-white" : "bg-paper ring-1 ring-line")}>
      <p className={cx("mb-2 text-[11px] font-semibold uppercase tracking-wider", dark ? "text-white/60" : "text-muted")}>Mess timings</p>
      <ul className="space-y-1.5">
        {MESS_TIMINGS.map((t) => (
          <li key={t.meal} className="flex items-center gap-2 text-[12.5px]">
            <span className="text-[14px]">{t.icon}</span>
            <span className="flex-1 font-medium">{t.label}</span>
            <span className={cx("num", dark ? "text-white/60" : "text-muted")}>{t.time}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

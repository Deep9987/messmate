import Link from "next/link";
import { Logo } from "@/components/ui";
import { Notice, Thali } from "@/components/hostel";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Link href="/" className="w-fit"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10 animate-rise">{children}</div>
      </div>
      <div className="relative hidden overflow-hidden bg-brand lg:block">
        <div className="absolute inset-0 opacity-[0.12] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="absolute -right-32 -top-32 size-[28rem] rounded-full bg-saffron/30 blur-3xl" />
        <div className="absolute right-[-7rem] top-[-5rem] w-[30rem] rotate-12 opacity-95">
          <Thali className="w-full drop-shadow-2xl" />
        </div>
        <div className="absolute left-14 top-16 w-56">
          <Notice tilt={-4}>
            <span className="font-bold">📢 Mess notice</span>
            <br />
            Skip your meal before the cutoff. Breakfast 10 PM, lunch 10 AM, dinner 4 PM.
          </Notice>
        </div>
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <p className="font-display text-[48px] font-semibold leading-[1.04] tracking-tight">
            Cook for who’s coming.
            <br />
            <span className="text-white/60">Not for the register.</span>
          </p>
          <p className="mt-6 max-w-md text-white/70">Students plan their meals, MessMate predicts the headcount, and the kitchen stops throwing food away.</p>
          <div className="mt-12 grid grid-cols-3 gap-6 border-t border-white/15 pt-8">
            {[
              ["1 tap", "to skip a meal"],
              ["3 factors", "behind every forecast"],
              ["Daily", "rotating QR check-in"],
            ].map(([a, b]) => (
              <div key={a}>
                <p className="font-display text-2xl font-semibold">{a}</p>
                <p className="mt-1 text-sm text-white/65">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

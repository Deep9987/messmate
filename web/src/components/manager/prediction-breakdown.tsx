"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cx } from "@/components/ui";
import { DOW_LONG, shortDate, kg, inr } from "@/lib/format";
import type { Prediction } from "./types";

function Row({ label, hint, value, tone, children }: { label: React.ReactNode; hint?: React.ReactNode; value: React.ReactNode; tone?: "total" | "muted"; children?: React.ReactNode }) {
  return (
    <div className={cx("py-2.5", tone === "total" ? "border-t-2 border-ink/80" : "border-t border-dashed border-line")}>
      <div className="flex items-baseline justify-between gap-4">
        <div className="min-w-0">
          <p className={cx("text-[13.5px]", tone === "total" ? "font-semibold" : "text-ink")}>{label}</p>
          {hint && <p className="text-xs text-muted">{hint}</p>}
        </div>
        <p className={cx("num shrink-0 text-[14px] font-medium", tone === "total" && "text-base font-semibold", tone === "muted" && "text-muted")}>{value}</p>
      </div>
      {children}
    </div>
  );
}

/** Step-by-step explanation of how a headcount prediction was calculated */
export function PredictionBreakdown({ p, date, costPerKg = 80 }: { p: Prediction; date: string; costPerKg?: number }) {
  const [open, setOpen] = useState(false);
  const pending = p.expectedOptOuts - p.optOuts;
  const weekday = DOW_LONG[new Date(date + "T00:00:00Z").getUTCDay()];

  return (
    <div>
      <Row label="Students enrolled" value={p.enrolled} />
      <Row label="Opted out so far" value={`− ${p.optOuts}`} />
      {pending > 0 && <Row label="More opt-outs expected before cutoff" hint="Based on how many usually skip this meal" value={`− ${pending}`} />}
      <Row label="Likely to come" value={p.eligible} tone="muted" />
      <Row
        label={
          <button onClick={() => setOpen(!open)} className="inline-flex items-center gap-1 text-left hover:text-brand">
            Show-up rate
            <ChevronDown className={cx("size-3.5 transition-transform", open && "rotate-180")} />
          </button>
        }
        hint={
          p.basis === "same-weekday"
            ? `Weighted average of the last ${p.samples.length} ${weekday}s`
            : p.basis === "recent-days"
              ? "Average of recent days (not enough same-weekday history yet)"
              : "Default estimate (no history yet)"
        }
        value={`× ${(p.showUpRate * 100).toFixed(1)}%`}
      >
        {open && p.samples.length > 0 && (
          <div className="mt-2 overflow-hidden rounded-xl bg-paper text-xs ring-1 ring-line">
            <table className="w-full">
              <thead className="text-left text-muted">
                <tr><th className="px-3 py-1.5 font-medium">Date</th><th className="font-medium">Dish</th><th className="font-medium">Came</th><th className="pr-3 text-right font-medium">Weight</th></tr>
              </thead>
              <tbody className="num">
                {p.samples.map((s) => (
                  <tr key={s.date} className="border-t border-line">
                    <td className="px-3 py-1.5">{shortDate(s.date)}</td>
                    <td className="max-w-[8rem] truncate">{s.dish}</td>
                    <td>{(s.rate * 100).toFixed(1)}%</td>
                    <td className="pr-3 text-right">×{s.weight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Row>
      {p.dishFactor !== 1 && <Row label="Dish adjustment" hint={p.dishNote} value={`× ${p.dishFactor.toFixed(2)}`} />}
      {p.eventFactor !== 1 && <Row label={`Event: ${p.eventTitle}`} hint="From the mess calendar" value={`× ${p.eventFactor.toFixed(2)}`} />}
      <Row label="Expected plates" hint={`Likely range ${p.low}–${p.high}`} value={p.predicted} tone="total" />
      <div className="mt-3 rounded-2xl bg-brand-soft p-3.5 text-[13px] text-brand-ink">
        Cook <b className="num">{kg(p.recommendedKg)}</b> ({p.predicted} × {p.perPlateKg} kg per plate + 5% buffer) instead of{" "}
        <span className="num">{kg(p.cookForAllKg)}</span> for everyone, saving <b className="num">{kg(p.savingKg)}</b> ≈ {inr(p.savingKg * costPerKg)}.
      </div>
    </div>
  );
}

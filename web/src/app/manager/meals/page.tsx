"use client";

import useSWR from "swr";
import { useState } from "react";
import { CheckCircle2, Info, Scale } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { Badge, Button, Card, Field, Input, Modal, Segmented, Skeleton, cx } from "@/components/ui";
import { PredictionBreakdown } from "@/components/manager/prediction-breakdown";
import { OptOutList } from "@/components/manager/opt-out-list";
import { DishIcon } from "@/components/hostel";
import type { Prediction, Session } from "@/components/manager/types";
import { api, fetcher } from "@/lib/api";
import { DOW_LONG, dayLabel, kg, shortDate, todayIST } from "@/lib/format";
import { useNow } from "@/lib/use-now";

type Row = Session & {
  optOuts: number;
  attended: number;
  enrolled: number | null;
  predicted: number | null;
  prediction: Prediction | null;
  cookedKg: number | null;
  leftoverKg: number | null;
};

function LogModal({ row, onClose, onSaved }: { row: Row; onClose: () => void; onSaved: () => void }) {
  const [cooked, setCooked] = useState(row.cookedKg?.toString() ?? row.prediction?.recommendedKg.toString() ?? "");
  const [leftover, setLeftover] = useState(row.leftoverKg?.toString() ?? "");
  const [busy, setBusy] = useState(false);
  const now = useNow();
  const finished = now > new Date(row.endsAt).getTime();

  return (
    <Modal open onClose={onClose} title={`Log ${row.label.toLowerCase()} · ${dayLabel(row.date)}`}>
      <p className="text-sm text-muted">{row.mainDish}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Field label="Food cooked (kg)">
          <Input type="number" inputMode="decimal" step="0.1" min="0" value={cooked} onChange={(e) => setCooked(e.target.value)} />
        </Field>
        <Field label="Food left over (kg)">
          <Input type="number" inputMode="decimal" step="0.1" min="0" value={leftover} onChange={(e) => setLeftover(e.target.value)} autoFocus />
        </Field>
      </div>
      {row.status === "upcoming" && (
        <p className="mt-3 flex gap-2 rounded-xl bg-paper p-3 text-xs text-muted ring-1 ring-line">
          <Info className="size-4 shrink-0" />
          {finished
            ? `Saving will close this meal with ${row.attended} check-ins and record it in the history the predictor learns from.`
            : "This meal hasn't finished yet. You can save the cooked amount now and log leftovers after serving."}
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await api(`/manager/sessions/${row.id}`, {
                method: "PATCH",
                body: {
                  cookedKg: cooked === "" ? null : Number(cooked),
                  leftoverKg: leftover === "" ? null : Number(leftover),
                  complete: finished && leftover !== "",
                },
              });
              toast.success("Saved");
              onSaved();
            } catch (e) {
              toast.error((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Save
        </Button>
      </div>
    </Modal>
  );
}

export default function MealsPage() {
  const [range, setRange] = useState<"today" | "7" | "30">("today");
  const queryDays = range === "today" ? "1" : range;
  const { data, mutate } = useSWR<{ sessions: Row[] }>(`/manager/sessions?days=${queryDays}`, fetcher);
  const [log, setLog] = useState<Row | null>(null);
  const [why, setWhy] = useState<Row | null>(null);
  const today = todayIST();
  const now = useNow();

  const visibleSessions = data
    ? range === "today"
      ? data.sessions.filter((s) => s.date === today)
      : data.sessions
    : [];
  const dates = [...new Set(visibleSessions.map((s) => s.date))];

  return (
    <>
      <PageHeader eyebrow="Plan, cook, measure" title="Meals">
        <Segmented
          value={range}
          onChange={setRange}
          options={[
            { value: "today", label: "Today" },
            { value: "7", label: "Last 7 days" },
            { value: "30", label: "Last 30 days" },
          ]}
        />
      </PageHeader>

      {!data ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40" />)}</div>
      ) : (
        <div className="space-y-4">
          {dates.map((date) => (
            <Card key={date} className="overflow-hidden">
              <div className={cx("flex items-center justify-between px-5 py-3", date === today ? "bg-brand-soft" : "bg-paper/60")}>
                <p className="text-sm font-semibold">
                  {DOW_LONG[new Date(date + "T00:00:00Z").getUTCDay()]} <span className="font-normal text-muted">· {shortDate(date)}</span>
                </p>
                {["Today", "Tomorrow", "Yesterday"].includes(dayLabel(date)) ? (
                  <Badge tone={date === today ? "brand" : date > today ? "blue" : "neutral"}>{dayLabel(date)}</Badge>
                ) : (
                  date > today && <Badge tone="blue">Upcoming</Badge>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] table-fixed text-sm">
                  <colgroup><col className="w-[30%]" /><col className="w-[13%]" /><col className="w-[11%]" /><col className="w-[11%]" /><col className="w-[11%]" /><col className="w-[12%]" /><col className="w-[12%]" /></colgroup>
                  <thead>
                    <tr className="text-left text-xs text-muted">
                      <th className="px-5 py-2 font-medium">Meal</th>
                      <th className="py-2 font-medium">Predicted</th>
                      <th className="py-2 font-medium">Ate</th>
                      <th className="py-2 font-medium">Opted out</th>
                      <th className="py-2 font-medium">Cooked</th>
                      <th className="py-2 font-medium">Left over</th>
                      <th className="px-5 py-2" />
                    </tr>
                  </thead>
                  <tbody className="num">
                    {visibleSessions.filter((s) => s.date === date).reverse().map((s) => {
                      const ended = now > new Date(s.endsAt).getTime();
                      const diff = s.predicted !== null && s.status === "completed" ? s.predicted - s.attended : null;
                      const wastePct = s.cookedKg && s.leftoverKg !== null ? (s.leftoverKg / s.cookedKg) * 100 : null;
                      return (
                        <tr key={s.id} className="border-t border-line-soft">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <DishIcon dish={s.mainDish} meal={s.mealType} size="sm" />
                              <div className="min-w-0">
                                <p className="font-medium">{s.label}</p>
                                <p className="truncate text-xs text-muted">{s.mainDish}</p>
                              </div>
                            </div>
                          </td>
                          <td>
                            {s.predicted ?? "–"}
                            {s.prediction && (
                              <button onClick={() => setWhy(s)} className="ml-1.5 text-xs font-medium text-brand hover:underline">why?</button>
                            )}
                          </td>
                          <td>
                            {s.status === "completed" || s.attended > 0 ? s.attended : <span className="text-faint">–</span>}
                            {diff !== null && <span className={cx("ml-1.5 text-xs", Math.abs(diff) <= 5 ? "text-brand" : "text-muted")}>({diff > 0 ? "+" : ""}{diff})</span>}
                          </td>
                          <td>{s.optOuts}</td>
                          <td>{s.cookedKg !== null ? kg(s.cookedKg) : <span className="text-faint">–</span>}</td>
                          <td>
                            {s.leftoverKg !== null ? (
                              <span className={cx(wastePct !== null && wastePct > 20 && "text-danger")}>
                                {kg(s.leftoverKg)}
                                {wastePct !== null && <span className="ml-1 text-xs text-muted">({wastePct.toFixed(0)}%)</span>}
                              </span>
                            ) : (
                              <span className="text-faint">–</span>
                            )}
                          </td>
                          <td className="px-5 text-right">
                            {s.status === "completed" ? (
                              <button onClick={() => setLog(s)} className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink">
                                <CheckCircle2 className="size-3.5 text-brand" /> Edit
                              </button>
                            ) : now >= new Date(s.startsAt).getTime() ? (
                              <Button size="sm" variant={ended ? "primary" : "secondary"} onClick={() => setLog(s)}>
                                <Scale className="size-3.5" /> {ended ? "Log leftovers" : "Log"}
                              </Button>
                            ) : (
                              <span className="text-xs text-faint">Not served yet</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          ))}
        </div>
      )}

      {log && <LogModal row={log} onClose={() => setLog(null)} onSaved={() => { setLog(null); mutate(); }} />}
      {why?.prediction && (
        <Modal open onClose={() => setWhy(null)} title={`${why.label} · ${dayLabel(why.date)}: ${why.mainDish}`}>
          <PredictionBreakdown p={why.prediction} date={why.date} />
          <OptOutList sessionId={why.id} />
        </Modal>
      )}
    </>
  );
}

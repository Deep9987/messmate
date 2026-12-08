"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/api";
import { timeIST, dayLabel } from "@/lib/format";

interface OptOut { name: string; roomNo: string | null; rollNo: string | null; reason: string | null; at: string }

const istDate = (iso: string) => new Date(Date.parse(iso) + 330 * 60_000).toISOString().slice(0, 10);
const when = (iso: string) => (dayLabel(istDate(iso)) === "Today" ? timeIST(iso) : dayLabel(istDate(iso)));

/** Who has skipped a meal so far, newest first */
export function OptOutList({ sessionId }: { sessionId: number }) {
  const { data } = useSWR<{ optOuts: OptOut[] }>(`/manager/sessions/${sessionId}/opt-outs`, fetcher);
  if (!data) return null;
  if (!data.optOuts.length) return <p className="mt-4 text-xs text-muted">Nobody has skipped this meal yet.</p>;
  return (
    <div className="mt-4">
      <p className="text-xs font-medium text-muted">Who skipped ({data.optOuts.length === 50 ? "latest 50" : data.optOuts.length})</p>
      <ul className="mt-1.5 max-h-48 space-y-1 overflow-y-auto pr-1">
        {data.optOuts.map((o, i) => (
          <li key={i} className="flex justify-between gap-3 text-[13px]">
            <span className="truncate">
              {o.name} <span className="text-muted">· {o.roomNo}</span>
            </span>
            <span className="shrink-0 text-muted">
              {o.reason ?? "No reason"} · {when(o.at)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

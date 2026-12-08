"use client";

import dynamic from "next/dynamic";
import useSWR from "swr";
import { useCallback, useRef, useState } from "react";
import { AlertTriangle, Camera, CameraOff, CheckCircle2, Copy, Keyboard, XCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, DietDot, Input, Segmented, Skeleton, cx } from "@/components/ui";
import type { Session } from "@/components/manager/types";
import { api, fetcher } from "@/lib/api";
import { timeIST, type MealType } from "@/lib/format";

const Scanner = dynamic(() => import("@yudiel/react-qr-scanner").then((m) => m.Scanner), {
  ssr: false,
  loading: () => <Skeleton className="aspect-square w-full rounded-2xl" />,
});

interface ScanState {
  current: Session | null;
  sessions: (Session & { optOuts: number; attended: number })[];
  recent: { name: string; roll_no: string; room_no: string; diet: "veg" | "nonveg"; scanned_at: string }[];
  enrolled: number;
}

interface Result {
  result: "ok" | "duplicate" | "opted_out" | "invalid" | "expired";
  message: string;
  student?: { name: string; rollNo: string; roomNo: string; diet: "veg" | "nonveg" };
  input: { code?: string; rollNo?: string };
}

const STYLE: Record<Result["result"], { tone: string; icon: React.ComponentType<{ className?: string }>; title: string }> = {
  ok: { tone: "bg-brand text-white", icon: CheckCircle2, title: "Checked in" },
  duplicate: { tone: "bg-saffron-soft text-saffron-ink ring-1 ring-saffron/30", icon: Copy, title: "Already checked in" },
  opted_out: { tone: "bg-saffron-soft text-saffron-ink ring-1 ring-saffron/30", icon: AlertTriangle, title: "Opted out" },
  invalid: { tone: "bg-danger-soft text-danger ring-1 ring-danger/20", icon: XCircle, title: "Not valid" },
  expired: { tone: "bg-danger-soft text-danger ring-1 ring-danger/20", icon: XCircle, title: "Old QR code" },
};

export default function ScanPage() {
  const { data, mutate } = useSWR<ScanState>("/manager/scan/session", fetcher, { refreshInterval: 15_000 });
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [camera, setCamera] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [roll, setRoll] = useState("");
  const [busy, setBusy] = useState(false);
  const last = useRef<{ code: string; at: number } | null>(null);

  const activeId = sessionId ?? data?.current?.id ?? null;
  const session = data?.sessions.find((s) => s.id === activeId) ?? null;

  const submit = useCallback(
    async (input: { code?: string; rollNo?: string }, force = false) => {
      if (!activeId) return;
      setBusy(true);
      try {
        const r = await api<Omit<Result, "input">>("/manager/scan", { method: "POST", body: { sessionId: activeId, ...input, force } });
        setResult({ ...r, input });
        if (r.result === "ok") mutate();
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [activeId, mutate],
  );

  const onScan = useCallback(
    (codes: { rawValue: string }[]) => {
      const code = codes[0]?.rawValue;
      if (!code) return;
      const now = Date.now();
      if (last.current && last.current.code === code && now - last.current.at < 4000) return;
      last.current = { code, at: now };
      submit({ code });
    },
    [submit],
  );

  if (!data) return <Skeleton className="h-[32rem]" />;

  const style = result ? STYLE[result.result] : null;

  return (
    <>
      <PageHeader eyebrow="Mess counter" title="Check-in scanner">
        <Segmented
          value={String(activeId ?? "")}
          onChange={(v) => { setSessionId(Number(v)); setResult(null); }}
          options={data.sessions.map((s) => ({ value: String(s.id), label: s.label }))}
        />
      </PageHeader>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <Card className="overflow-hidden p-4 sm:p-5">
          {camera ? (
            <div className="overflow-hidden rounded-2xl bg-ink">
              <Scanner
                onScan={onScan}
                onError={(e) => { toast.error(`Camera: ${e.message || "not available"}`); setCamera(false); }}
                formats={["qr_code"]}
                sound
                allowMultiple
                scanDelay={1500}
                constraints={{ facingMode: "environment" }}
                styles={{ container: { aspectRatio: "1 / 1" } }}
              />
            </div>
          ) : (
            <button
              onClick={() => setCamera(true)}
              className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-2xl bg-[repeating-linear-gradient(135deg,#f7f5f0,#f7f5f0_10px,#f0ece4_10px,#f0ece4_11px)] text-muted ring-1 ring-line transition hover:text-ink"
            >
              <span className="rounded-2xl bg-surface p-4 shadow-card"><Camera className="size-8 text-brand" /></span>
              <span className="font-medium">Start camera</span>
              <span className="max-w-xs text-center text-xs">Point it at a student’s QR pass. Works on phones and laptops (HTTPS needed).</span>
            </button>
          )}
          <div className="mt-4 flex items-center gap-2">
            {camera && (
              <Button variant="secondary" size="sm" onClick={() => setCamera(false)}><CameraOff className="size-3.5" /> Stop</Button>
            )}
            <form
              className="flex flex-1 items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (roll.trim()) submit({ rollNo: roll.trim() });
                setRoll("");
              }}
            >
              <div className="relative flex-1">
                <Keyboard className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
                <Input value={roll} onChange={(e) => setRoll(e.target.value)} placeholder="Or type roll no. (e.g. HS23001)" className="h-10 pl-9 text-sm" />
              </div>
              <Button type="submit" size="md" loading={busy}>Check in</Button>
            </form>
          </div>
        </Card>

        <div className="space-y-5">
          <Card className={cx("min-h-40 p-5 transition-colors", style?.tone)}>
            {result && style ? (
              <div key={JSON.stringify(result)} className="animate-pop">
                <div className="flex items-center gap-2 text-sm font-medium opacity-90">
                  <style.icon className="size-5" /> {style.title}
                </div>
                {result.student && (
                  <div className="mt-3">
                    <p className="font-display text-3xl font-semibold tracking-tight">{result.student.name}</p>
                    <p className="mt-1 flex items-center gap-2 text-sm opacity-80">
                      {result.student.rollNo} · Room {result.student.roomNo} · <DietDot diet={result.student.diet} /> {result.student.diet === "veg" ? "Veg" : "Non-veg"}
                    </p>
                  </div>
                )}
                <p className="mt-3 text-sm opacity-85">{result.message}</p>
                {result.result === "opted_out" && (
                  <div className="mt-4 flex gap-2">
                    <Button size="sm" onClick={() => submit(result.input, true)}>Serve anyway</Button>
                    <Button size="sm" variant="secondary" onClick={() => setResult(null)}>Don’t serve</Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-full min-h-32 flex-col items-center justify-center text-center text-sm text-muted">
                <p className="font-medium text-ink">Ready to scan</p>
                <p className="mt-1 max-w-xs">Demo tip: open the student QR pass in another browser or phone, or type roll number <span className="font-mono">HS23001</span>.</p>
              </div>
            )}
          </Card>

          {session && (
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">{session.label} · {session.mainDish}</p>
                  <p className="text-xs text-muted">{timeIST(session.startsAt)} – {timeIST(session.endsAt)}</p>
                </div>
                <Badge tone={session.status === "completed" ? "neutral" : "brand"}>{session.status === "completed" ? "Closed" : "Open"}</Badge>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                {[
                  ["Checked in", session.attended],
                  ["Opted out", session.optOuts],
                  ["Enrolled", data.enrolled],
                ].map(([l, v]) => (
                  <div key={l as string} className="rounded-xl bg-paper py-3 ring-1 ring-line">
                    <p className="num text-2xl font-semibold">{v}</p>
                    <p className="text-[11.5px] text-muted">{l}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Latest check-ins" subtitle={data.current ? `${data.current.label}` : undefined} />
            <ul className="mt-2 divide-y divide-line-soft pb-1">
              {data.recent.length === 0 && <li className="px-5 py-4 text-sm text-muted">No check-ins yet for this meal.</li>}
              {data.recent.map((r, i) => (
                <li key={i} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                  <DietDot diet={r.diet} />
                  <span className="flex-1 truncate">{r.name} <span className="text-muted">· {r.roll_no}</span></span>
                  <span className="num text-xs text-muted">{timeIST(r.scanned_at)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}

export type { MealType };

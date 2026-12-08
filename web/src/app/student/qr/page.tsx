"use client";

import useSWR from "swr";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { Card, Skeleton } from "@/components/ui";
import { fetcher } from "@/lib/api";
import { dayLabel } from "@/lib/format";

export default function QrPass() {
  const { data, mutate, isValidating } = useSWR<{ code: string; date: string; name: string; rollNo: string; roomNo: string }>("/student/qr", fetcher, {
    refreshInterval: 5 * 60_000,
  });
  const [clock, setClock] = useState("");
  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" }));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="mx-auto max-w-sm animate-rise">
      <Card className="overflow-hidden">
        <div className="relative overflow-hidden bg-brand px-6 pb-16 pt-6 text-white">
          <div className="absolute inset-0 animate-[pulse_3s_ease-in-out_infinite] bg-[radial-gradient(circle_at_30%_20%,rgb(255_255_255/0.18),transparent_60%)]" />
          <p className="relative text-sm text-white/75">Mess pass · {data ? dayLabel(data.date) : "…"}</p>
          <p className="relative mt-1 font-display text-2xl font-semibold">{data?.name ?? " "}</p>
          <p className="relative text-sm text-white/75">{data ? `${data.rollNo} · Room ${data.roomNo}` : " "}</p>
        </div>
        <div className="-mt-10 px-6 pb-6">
          <div className="relative mx-auto w-fit rounded-3xl bg-surface p-4 shadow-lift ring-1 ring-line">
            {data ? <QRCodeSVG value={data.code} size={220} level="M" marginSize={0} fgColor="#1b1a17" /> : <Skeleton className="size-[220px]" />}
          </div>
          <p className="num mt-5 text-center font-mono text-2xl font-semibold tracking-wider">{clock}</p>
          <p className="mt-1 flex items-center justify-center gap-1.5 text-center text-xs text-muted">
            <ShieldCheck className="size-3.5 text-brand" /> Valid today only · the live clock proves it’s not a screenshot
          </p>
          <button
            onClick={() => mutate()}
            className="mx-auto mt-4 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted hover:bg-line-soft hover:text-ink"
          >
            <RefreshCw className={`size-3.5 ${isValidating ? "animate-spin" : ""}`} /> Refresh code
          </button>
        </div>
      </Card>
      <p className="mt-4 text-center text-sm text-muted">Show this at the mess counter. Turn your screen brightness up for faster scanning.</p>
    </div>
  );
}

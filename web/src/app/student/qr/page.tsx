"use client";

import useSWR from "swr";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui";
import { fetcher } from "@/lib/api";
import { DOW_LONG, shortDate } from "@/lib/format";

interface Pass { code: string; date: string; name: string; rollNo: string; roomNo: string }

export default function QrPass() {
  const { data, mutate, isValidating } = useSWR<Pass>("/student/qr", fetcher, { refreshInterval: 5 * 60_000 });
  const [clock, setClock] = useState("");
  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" }));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="mx-auto max-w-sm animate-rise">
      {/* Paper mess token with a tear line */}
      <div className="token relative bg-[#fffaf0] shadow-lift" style={{ ["--tear" as string]: "136px", borderRadius: 18 }}>
        <div className="relative h-[136px] overflow-hidden rounded-t-[18px] bg-brand px-6 pt-5 text-white">
          <div className="absolute inset-0 opacity-[0.12] [background-image:repeating-linear-gradient(45deg,white_0_1px,transparent_1px_10px)]" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">Mess token</p>
              <p className="mt-1 font-display text-xl font-semibold">Sunrise Hostel Mess</p>
              <p className="mt-0.5 text-sm text-white/75">
                {data ? `${DOW_LONG[new Date(data.date + "T00:00:00Z").getUTCDay()]}, ${shortDate(data.date)}` : " "}
              </p>
            </div>
            <div className="flex size-[4.5rem] rotate-[-14deg] items-center justify-center rounded-full border-2 border-dashed border-[#f6d77a] text-center font-hand text-[13px] font-bold leading-[1.05] text-[#f6d77a]">
              VALID
              <br />
              TODAY
            </div>
          </div>
        </div>
        <div className="mx-6 border-t-2 border-dashed border-line" />
        <div className="px-6 pb-6 pt-5">
          <div className="mx-auto w-fit rounded-2xl bg-white p-3.5 ring-1 ring-line">
            {data ? <QRCodeSVG value={data.code} size={208} level="M" marginSize={0} fgColor="#1b1a17" /> : <Skeleton className="size-[208px]" />}
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            {[
              ["Name", data?.name.split(" ")[0]],
              ["Roll no.", data?.rollNo],
              ["Room", data?.roomNo],
            ].map(([k, v]) => (
              <div key={k}>
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-faint">{k}</p>
                <p className="mt-0.5 truncate font-hand text-[19px] font-bold leading-tight">{v ?? "…"}</p>
              </div>
            ))}
          </div>
          <p className="num mt-5 text-center font-mono text-2xl font-semibold tracking-wider">{clock}</p>
          <p className="mt-1 text-center text-xs text-muted">
            <ShieldCheck className="mr-1 inline size-3.5 -translate-y-px text-brand" />
            Changes every day · the live clock shows it isn’t a screenshot
          </p>
          <button
            onClick={() => mutate()}
            className="mx-auto mt-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted hover:bg-line-soft hover:text-ink"
          >
            <RefreshCw className={`size-3.5 ${isValidating ? "animate-spin" : ""}`} /> Refresh token
          </button>
        </div>
      </div>
      <p className="mt-5 text-center text-sm text-muted">Show this token at the mess counter. Turn your screen brightness up for faster scanning.</p>
    </div>
  );
}

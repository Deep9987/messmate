"use client";

import useSWR from "swr";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Clock, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, Skeleton, cx } from "@/components/ui";
import { DishIcon } from "@/components/hostel";
import { useStudentDashboard } from "@/components/student/use-dashboard";
import { fetcher } from "@/lib/api";
import { DOW_LONG, MEAL_META, shortDate, todayIST } from "@/lib/format";

interface Pass {
  code: string;
  date: string;
  name: string;
  rollNo: string;
  roomNo: string;
}

export default function QrPass() {
  const { data, mutate, isValidating } = useSWR<Pass>("/student/qr", fetcher, { refreshInterval: 5 * 60_000 });
  const { data: dash } = useStudentDashboard();
  const [clock, setClock] = useState("");

  useEffect(() => {
    const tick = () =>
      setClock(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          timeZone: "Asia/Kolkata",
        }),
      );
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  const todayMeals = dash?.meals.filter((m) => m.date === todayIST()) ?? [];

  return (
    <>
      <PageHeader
        eyebrow={data ? `${DOW_LONG[new Date(data.date + "T00:00:00Z").getUTCDay()]}, ${shortDate(data.date)}` : "Daily rotating pass"}
        title="My QR pass"
      >
        <Button variant="secondary" onClick={() => mutate()} disabled={isValidating}>
          <RefreshCw className={cx("size-4", isValidating && "animate-spin")} />
          Refresh token
        </Button>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[420px_1fr] lg:items-start">
        <Card className="overflow-hidden animate-rise">
          <div className="flex items-center justify-between bg-brand px-6 py-4 text-white">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">Sunrise Hostel Mess</p>
              <p className="mt-0.5 text-lg font-semibold tracking-tight">Counter Entry Pass</p>
            </div>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-white">
              Valid today
            </span>
          </div>

          <div className="p-6">
            <div className="mx-auto w-fit rounded-2xl border border-line bg-white p-4 shadow-xs">
              {data ? (
                <QRCodeSVG value={data.code} size={220} level="M" marginSize={0} fgColor="#1b1a17" />
              ) : (
                <Skeleton className="size-[220px]" />
              )}
            </div>

            <div className="mt-6 grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-paper py-3 text-center">
              {[
                ["Name", data?.name.split(" ")[0]],
                ["Roll no.", data?.rollNo],
                ["Room", data?.roomNo],
              ].map(([k, v]) => (
                <div key={k} className="px-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{k}</p>
                  <p className="num mt-0.5 truncate text-sm font-semibold text-ink">{v ?? "—"}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-col items-center border-t border-line pt-4 text-center">
              <p className="num font-mono text-2xl font-semibold tracking-wider text-ink">{clock}</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                <ShieldCheck className="size-4 shrink-0 text-brand" />
                Rotates daily · live IST clock prevents screenshot reuse
              </p>
            </div>
          </div>
        </Card>

        <div className="space-y-5 animate-rise [animation-delay:60ms]">
          <Card>
            <CardHeader
              title="Today's meal eligibility"
              subtitle="Show your QR pass at the counter during serving hours for meals you haven't skipped."
            />
            <div className="p-5">
              {todayMeals.length === 0 ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-14" />
                  ))}
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {todayMeals.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <DishIcon
                          dish={m.mainDish}
                          meal={m.mealType}
                          size="md"
                          className={m.optedOut ? "grayscale opacity-50" : ""}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink">
                            {m.label} <span className="font-normal text-muted">· {MEAL_META[m.mealType].time}</span>
                          </p>
                          <p className={cx("truncate text-xs text-muted", m.optedOut && "line-through")}>
                            {m.items}
                          </p>
                        </div>
                      </div>
                      {m.attended ? (
                        <Badge tone="brand">
                          <CheckCircle2 className="size-3.5" /> Checked in
                        </Badge>
                      ) : m.optedOut ? (
                        <Badge tone="danger">
                          <XCircle className="size-3.5" /> Skipped
                        </Badge>
                      ) : (
                        <Badge tone="neutral">
                          <Clock className="size-3.5" /> Eligible
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          <Card className="bg-paper p-5">
            <p className="text-sm font-semibold text-ink">Scanning tips</p>
            <p className="mt-1 text-sm text-muted">
              Turn your screen brightness up at the counter for faster scanning. If your camera pass won&apos;t scan, the mess manager can check you in using your roll number ({data?.rollNo ?? "—"}).
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}

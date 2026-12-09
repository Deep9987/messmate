"use client";

import useSWR from "swr";
import { useState } from "react";
import { CalendarPlus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { Button, Field, Input, Modal, Skeleton, cx, inputClass } from "@/components/ui";
import { api, fetcher } from "@/lib/api";
import { Chalkboard, Notice } from "@/components/hostel";
import { dishIcon } from "@/lib/dishes";
import { DOW, DOW_LONG, MEAL_META, shortDate, todayIST, type MealType } from "@/lib/format";

interface MenuItem { dayOfWeek: number; mealType: MealType; mainDish: string; items: string }
interface Ev { id: number; title: string; kind: "exam" | "holiday" | "festival" | "other"; start_date: string; end_date: string; factor: number }

const KINDS: { value: Ev["kind"]; label: string; factor: number; hint: string }[] = [
  { value: "exam", label: "Exams", factor: 1.08, hint: "Students stay in and eat at the mess more" },
  { value: "holiday", label: "Holiday / break", factor: 0.35, hint: "Most students go home" },
  { value: "festival", label: "Fest / event", factor: 0.85, hint: "Many eat at stalls outside" },
  { value: "other", label: "Other", factor: 1, hint: "Set your own adjustment" },
];

function EditMenu({ item, onClose, onSaved }: { item: MenuItem; onClose: () => void; onSaved: () => void }) {
  const [main, setMain] = useState(item.mainDish);
  const [items, setItems] = useState(item.items);
  const [busy, setBusy] = useState(false);
  return (
    <Modal open onClose={onClose} title={`${DOW_LONG[item.dayOfWeek]} ${MEAL_META[item.mealType].label.toLowerCase()}`}>
      <div className="space-y-4">
        <Field label="Main dish" hint="Used to learn which dishes students like">
          <Input value={main} onChange={(e) => setMain(e.target.value)} maxLength={40} />
        </Field>
        <Field label="Full menu">
          <Input value={items} onChange={(e) => setItems(e.target.value)} maxLength={160} />
        </Field>
        <p className="text-xs text-muted">Changes apply to every upcoming {DOW_LONG[item.dayOfWeek]} that hasn’t been served yet.</p>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await api("/manager/menu", { method: "PUT", body: { dayOfWeek: item.dayOfWeek, mealType: item.mealType, mainDish: main, items } });
              toast.success("Menu updated");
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

function AddEvent({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const t = todayIST();
  const [f, setF] = useState({ title: "", kind: "exam" as Ev["kind"], startDate: t, endDate: t, factor: 1.08 });
  const [busy, setBusy] = useState(false);
  const kind = KINDS.find((k) => k.value === f.kind)!;
  return (
    <Modal open onClose={onClose} title="Add to mess calendar">
      <div className="space-y-4">
        <Field label="Title">
          <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Diwali break" maxLength={60} />
        </Field>
        <Field label="Type" hint={kind.hint}>
          <div className="grid grid-cols-2 gap-2">
            {KINDS.map((k) => (
              <button
                key={k.value}
                type="button"
                onClick={() => setF({ ...f, kind: k.value, factor: k.factor })}
                className={cx("h-10 rounded-xl text-sm font-medium ring-1 transition", f.kind === k.value ? "bg-brand-soft text-brand-ink ring-brand/60" : "ring-line text-muted")}
              >
                {k.label}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From"><input type="date" className={inputClass} value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
          <Field label="To"><input type="date" className={inputClass} value={f.endDate} min={f.startDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></Field>
        </div>
        <Field label={`Expected attendance: ${f.factor >= 1 ? "+" : ""}${Math.round((f.factor - 1) * 100)}%`} hint="Predictions on these days are multiplied by this">
          <input type="range" min={0.1} max={1.5} step={0.01} value={f.factor} onChange={(e) => setF({ ...f, factor: Number(e.target.value) })} className="w-full accent-[#1f7a4d]" />
        </Field>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button
          loading={busy}
          disabled={f.title.trim().length < 2}
          onClick={async () => {
            setBusy(true);
            try {
              await api("/manager/events", { method: "POST", body: f });
              toast.success("Added to calendar");
              onSaved();
            } catch (e) {
              toast.error((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          Add
        </Button>
      </div>
    </Modal>
  );
}

export default function MenuPage() {
  const menu = useSWR<{ menu: MenuItem[] }>("/manager/menu", fetcher);
  const events = useSWR<{ events: Ev[] }>("/manager/events", fetcher);
  const [edit, setEdit] = useState<MenuItem | null>(null);
  const [adding, setAdding] = useState(false);
  const days = [1, 2, 3, 4, 5, 6, 0];
  const today = todayIST();
  const todayDow = new Date(today + "T00:00:00Z").getUTCDay();

  return (
    <>
      <PageHeader eyebrow="Weekly menu & calendar" title="Menu" />

      <Chalkboard title="Weekly mess menu" subtitle="tap any meal to change it" className="overflow-hidden">
        {!menu.data ? (
          <Skeleton className="h-72 bg-white/10" />
        ) : (
          <div className="-mx-2 overflow-x-auto px-2 pb-3">
            <div className="grid min-w-[860px] grid-cols-[5.5rem_repeat(7,minmax(0,1fr))] gap-1.5">
              <span />
              {days.map((d) => (
                <p key={d} className={cx("pb-1 text-center text-[18px]", d === todayDow ? "text-[#f6d77a]" : "text-white/70")}>
                  {DOW[d]}{d === todayDow && " ★"}
                </p>
              ))}
              {(["breakfast", "lunch", "snacks", "dinner"] as MealType[]).map((meal) => (
                <div key={meal} className="contents">
                  <div className="flex flex-col justify-center pr-1">
                    <p className="text-[18px] leading-none text-[#f6d77a]">{MEAL_META[meal].label}</p>
                    <p className="mt-1 text-[12px] leading-tight text-white/50">{MEAL_META[meal].time}</p>
                  </div>
                  {days.map((d) => {
                    const it = menu.data!.menu.find((m) => m.dayOfWeek === d && m.mealType === meal);
                    return (
                      <button
                        key={d}
                        onClick={() => it && setEdit(it)}
                        className={cx(
                          "group relative min-h-28 rounded-lg border-2 border-dashed p-2 text-left transition hover:bg-white/8",
                          d === todayDow ? "border-[#f6d77a]/50 bg-white/5" : "border-white/12",
                        )}
                      >
                        <span className="text-[22px] leading-none">{it ? dishIcon(it.mainDish, meal) : ""}</span>
                        <p className="mt-1 text-[16px] leading-[1.15]">{it?.mainDish}</p>
                        <p className="mt-1 line-clamp-2 text-[12.5px] leading-tight text-white/55">{it?.items}</p>
                        <Pencil className="absolute right-2 top-2 size-3 text-white/60 opacity-0 transition group-hover:opacity-100" />
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </Chalkboard>

      <div className="mt-6 rounded-2xl bg-[#c79a67] p-5 shadow-card ring-8 ring-[#8a5a2b] [background-image:radial-gradient(rgb(0_0_0/0.10)_1px,transparent_1.5px),radial-gradient(rgb(255_255_255/0.12)_1px,transparent_1.5px)] [background-position:0_0,7px_9px] [background-size:14px_14px] sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="rounded-md bg-surface/95 px-3 py-1.5 shadow">
            <p className="font-hand text-[22px] font-bold leading-none">Mess notice board</p>
            <p className="text-xs text-muted">Exams, holidays and fests change how many students eat. Predictions adjust automatically.</p>
          </div>
          <Button size="sm" onClick={() => setAdding(true)}><CalendarPlus className="size-3.5" /> Pin a notice</Button>
        </div>
        {!events.data ? (
          <Skeleton className="h-32 bg-white/30" />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {events.data.events.map((e, i) => {
              const past = e.end_date < today;
              return (
                <Notice key={e.id} tilt={[-2, 1.5, -1, 2][i % 4]} className={cx("group", past && "opacity-60 saturate-50")}>
                  <button
                    onClick={async () => {
                      await api(`/manager/events/${e.id}`, { method: "DELETE" });
                      toast.success("Notice removed");
                      events.mutate();
                    }}
                    className="absolute right-1.5 top-1.5 rounded-full p-1 text-[#7a6420]/60 opacity-0 transition hover:bg-black/5 hover:text-danger group-hover:opacity-100"
                    aria-label={`Remove ${e.title}`}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                  <p className="font-bold">{{ exam: "📚", holiday: "🏠", festival: "🎉", other: "📌" }[e.kind]} {e.title}</p>
                  <p className="num text-[15px] text-[#7a6420]">{shortDate(e.start_date)} – {shortDate(e.end_date)}{past && " · over"}</p>
                  <p className="mt-1.5 text-[15px]">
                    Attendance {e.factor >= 1 ? "+" : ""}{Math.round((e.factor - 1) * 100)}%
                  </p>
                </Notice>
              );
            })}
          </div>
        )}
      </div>

      {edit && <EditMenu item={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); menu.mutate(); }} />}
      {adding && <AddEvent onClose={() => setAdding(false)} onSaved={() => { setAdding(false); events.mutate(); }} />}
    </>
  );
}

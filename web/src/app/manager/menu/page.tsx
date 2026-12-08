"use client";

import useSWR from "swr";
import { useState } from "react";
import { CalendarPlus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app-shell";
import { Badge, Button, Card, CardHeader, Field, Input, Modal, Skeleton, cx, inputClass } from "@/components/ui";
import { api, fetcher } from "@/lib/api";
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

      <Card className="overflow-hidden">
        <CardHeader title="Weekly menu" subtitle="Click any meal to change it" />
        {!menu.data ? (
          <Skeleton className="m-5 h-72" />
        ) : (
          <div className="overflow-x-auto p-5">
            <div className="grid min-w-[820px] grid-cols-[6rem_repeat(7,minmax(0,1fr))] gap-2">
              <span />
              {days.map((d) => (
                <p key={d} className={cx("pb-1 text-center text-xs font-semibold", d === todayDow ? "text-brand" : "text-muted")}>
                  {DOW[d]} {d === todayDow && <span className="font-normal">(today)</span>}
                </p>
              ))}
              {(["breakfast", "lunch", "dinner"] as MealType[]).map((meal) => (
                <div key={meal} className="contents">
                  <div className="flex flex-col justify-center">
                    <p className="text-sm font-medium">{MEAL_META[meal].label}</p>
                    <p className="text-[11px] text-muted">{MEAL_META[meal].time}</p>
                  </div>
                  {days.map((d) => {
                    const it = menu.data!.menu.find((m) => m.dayOfWeek === d && m.mealType === meal);
                    return (
                      <button
                        key={d}
                        onClick={() => it && setEdit(it)}
                        className={cx(
                          "group relative min-h-24 rounded-xl p-2.5 text-left ring-1 transition hover:shadow-card hover:ring-brand/40",
                          d === todayDow ? "bg-brand-soft/60 ring-brand/30" : "bg-paper ring-line",
                        )}
                      >
                        <p className="text-[13px] font-medium leading-snug">{it?.mainDish}</p>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted">{it?.items}</p>
                        <Pencil className="absolute right-2 top-2 size-3 text-faint opacity-0 transition group-hover:opacity-100" />
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card className="mt-5">
        <CardHeader
          title="Mess calendar"
          subtitle="Exams, holidays and fests change how many students eat. Predictions adjust automatically."
          action={<Button size="sm" onClick={() => setAdding(true)}><CalendarPlus className="size-3.5" /> Add</Button>}
        />
        <ul className="mt-3 divide-y divide-line-soft">
          {events.data?.events.map((e) => {
            const past = e.end_date < today;
            return (
              <li key={e.id} className={cx("flex items-center gap-4 px-5 py-3", past && "opacity-60")}>
                <div className="w-24 shrink-0 text-xs text-muted">
                  <p className="num font-medium text-ink">{shortDate(e.start_date)}</p>
                  <p className="num">to {shortDate(e.end_date)}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{e.title}</p>
                  <p className="text-xs text-muted">{KINDS.find((k) => k.value === e.kind)?.label}{past && " · past"}</p>
                </div>
                <Badge tone={e.factor >= 1 ? "blue" : "saffron"}>{e.factor >= 1 ? "+" : ""}{Math.round((e.factor - 1) * 100)}% attendance</Badge>
                <button
                  onClick={async () => {
                    await api(`/manager/events/${e.id}`, { method: "DELETE" });
                    toast.success("Removed");
                    events.mutate();
                  }}
                  className="rounded-full p-1.5 text-faint hover:bg-danger-soft hover:text-danger"
                  aria-label={`Delete ${e.title}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            );
          })}
          {!events.data && <li className="p-5"><Skeleton className="h-16" /></li>}
        </ul>
      </Card>

      {edit && <EditMenu item={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); menu.mutate(); }} />}
      {adding && <AddEvent onClose={() => setAdding(false)} onSaved={() => { setAdding(false); events.mutate(); }} />}
    </>
  );
}

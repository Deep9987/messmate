"use client";

import useSWR from "swr";
import { useDeferredValue, useState } from "react";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/app-shell";
import { Card, DietDot, Input, Skeleton, cx } from "@/components/ui";
import { fetcher } from "@/lib/api";

interface Student { id: number; name: string; email: string; rollNo: string; roomNo: string; diet: "veg" | "nonveg"; eaten: number; optedOut: number; noShows: number; total: number }

export default function StudentsPage() {
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const { data } = useSWR<{ students: Student[] }>(`/manager/students?q=${encodeURIComponent(dq)}`, fetcher, { keepPreviousData: true });

  return (
    <>
      <PageHeader eyebrow="Last 30 days" title="Students">
        <div className="relative w-72 max-w-full">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, roll no. or room" className="h-10 pl-9 text-sm" />
        </div>
      </PageHeader>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-paper/70 text-left text-xs text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Student</th>
                <th className="font-medium">Roll no.</th>
                <th className="font-medium">Room</th>
                <th className="font-medium">Ate</th>
                <th className="font-medium">Skipped in advance</th>
                <th className="font-medium">Missed without telling</th>
                <th className="px-5 font-medium">Planning score</th>
              </tr>
            </thead>
            <tbody className="num">
              {!data && (
                <tr><td colSpan={7} className="p-5"><Skeleton className="h-64" /></td></tr>
              )}
              {data?.students.map((s) => {
                const skipped = s.optedOut + s.noShows;
                const score = skipped ? Math.round((s.optedOut / skipped) * 100) : 100;
                return (
                  <tr key={s.id} className="border-t border-line-soft hover:bg-paper/60">
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-2">
                        <DietDot diet={s.diet} />
                        <span className="font-medium">{s.name}</span>
                      </div>
                    </td>
                    <td className="font-mono text-xs">{s.rollNo}</td>
                    <td>{s.roomNo}</td>
                    <td>{s.eaten}</td>
                    <td>{s.optedOut}</td>
                    <td className={cx(s.noShows > 15 && "text-danger")}>{s.noShows}</td>
                    <td className="px-5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-line-soft">
                          <div className={cx("h-full rounded-full", score >= 70 ? "bg-brand" : score >= 40 ? "bg-saffron" : "bg-danger")} style={{ width: `${score}%` }} />
                        </div>
                        <span className="text-xs text-muted">{score}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {data && <p className="border-t border-line-soft px-5 py-3 text-xs text-muted">{data.students.length} students · planning score = share of skipped meals the student told the mess about in advance</p>}
      </Card>
    </>
  );
}

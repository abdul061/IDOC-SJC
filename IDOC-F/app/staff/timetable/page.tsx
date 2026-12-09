"use client";

import { useEffect, useState, useCallback } from "react";
import { useToast } from "@/components/toast/ToastContext";
import { apiClient } from "@/lib/apiClient";
import { calendarService } from "@/services/calendar.service";
import { getMyAssignments } from "@/services/staff/subjectAssignment.service";

const WEEKDAYS: { value: number; label: string }[] = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
];

const getEntriesForDay = (entries: any[], weekday: number) =>
  entries
    .filter((e: any) => e.weekday === weekday)
    .sort((a: any, b: any) => (a.startTime || "").localeCompare(b.startTime || ""));

export default function StaffTimetablePage() {
  const { showToast } = useToast();
  const [timetables, setTimetables] = useState<Array<{
    classId: string;
    className: string;
    section: string;
    timetable: any;
  }>>([]);
  const [loading, setLoading] = useState(true);

  const loadStaffTimetables = useCallback(async () => {
    try {
      setLoading(true);
      const assignments = await getMyAssignments();
      const classIds = new Set<string>();
      const classNames: Record<string, { name: string; section: string }> = {};

      try {
        const classesData = await apiClient("/api/classes");
        const classesList = classesData.classes || [];
        classesList.forEach((c: any) => {
          classNames[c._id] = { name: c.name, section: c.section || "" };
        });
      } catch {}

      assignments.forEach((assignment: any) => {
        const subj = assignment?.subject;
        const cid = typeof subj?.class === "object" ? subj?.class?._id : subj?.class;
        if (cid) classIds.add(cid);
      });

      const timetablePromises = Array.from(classIds).map(async (classId) => {
        try {
          const data = await calendarService.getTimetable(classId);
          if (data?.entries && data.entries.length > 0) {
            return {
              classId,
              className: classNames[classId]?.name || "Class",
              section: classNames[classId]?.section || "",
              timetable: data,
            };
          }
        } catch {}
        return null;
      });

      const results = await Promise.all(timetablePromises);
      setTimetables(results.filter((r): r is NonNullable<typeof r> => r !== null));
    } catch (error) {
      console.error("Failed to load staff timetables:", error);
      showToast({
        type: "error",
        title: "Failed to load timetables",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadStaffTimetables();
  }, [loadStaffTimetables]);

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-teal-700">My Timetable</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">My Teaching Schedule</h1>
        <p className="py-16 text-center text-sm text-black/50">Loading…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-teal-700">My Timetable</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">My Teaching Schedule</h1>
      <p className="mt-2 text-sm text-black/55 dark:text-white/50">
        View your weekly teaching timetable across all assigned classes.
      </p>

      {timetables.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-black/15 px-12 py-20 text-center dark:border-white/15">
          <h2 className="font-medium">No timetables published yet</h2>
          <p className="mt-2 text-sm text-black/50">
            Your department hasn't published any timetables for your assigned classes.
          </p>
        </div>
      )}

      {timetables.map((ct) => {
        const entries = ct.timetable.entries || [];
        return (
          <section key={ct.classId} className="mt-8 rounded-2xl border border-black/[0.08] bg-white p-6 dark:border-white/[0.08] dark:bg-white/[0.035]">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold">{ct.className}</h2>
                <p className="mt-1 text-xs text-black/40">{ct.section}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-full border-collapse text-[10px]">
                <thead>
                  <tr className="border-b border-black/[0.06] bg-black/[0.02]">
                    <th className="px-3 py-3 text-left font-semibold uppercase tracking-[0.12em] text-black/25">Period / Time</th>
                    {WEEKDAYS.map((d) => (
                      <th key={d.value} className="px-3 py-3 text-center font-semibold uppercase tracking-[0.12em] text-black/25">
                        {d.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((period) => {
                    const timeEntry = WEEKDAYS
                      .map((d) => getEntriesForDay(entries, d.value).find((e: any) => e.period === period))
                      .find(Boolean);
                    return (
                      <tr key={period} className="border-b border-black/[0.05]">
                        <td className="px-3 py-4 font-medium text-black/60">
                          Period {period}
                          {timeEntry ? (
                            <span className="ml-1 text-[9px] text-black/30">{timeEntry.startTime}–{timeEntry.endTime}</span>
                          ) : null}
                        </td>
                        {WEEKDAYS.map((d) => {
                          const entry = getEntriesForDay(entries, d.value).find((e: any) => e.period === period);
                          return (
                            <td key={d.value} className="px-3 py-4 text-center h-20">
                              {entry ? (
                                <div className="flex flex-col items-center justify-center h-full gap-1">
                                  <div className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black text-[9px] font-bold text-white">
                                    {entry.subject?.code || entry.subject || "SUBJ"}
                                  </div>
                                  <span className="text-[9px] text-black/40">{entry.staff?.name || entry.staff || "Staff"}</span>
                                </div>
                              ) : (
                                <div className="h-full flex items-center justify-center">
                                  <span className="text-black/10">–</span>
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </main>
  );
}

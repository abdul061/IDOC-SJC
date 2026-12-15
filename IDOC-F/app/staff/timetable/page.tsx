"use client";

import { useEffect, useState, useCallback } from "react";
import { useToast } from "@/components/toast/ToastContext";
import { apiClient } from "@/lib/apiClient";
import { calendarService, Timetable } from "@/services/calendar.service";
import { getMyAssignments } from "@/services/staff/subjectAssignment.service";
import { useDayOrder } from "@/hooks/useDayOrder";
import DayOrderCard from "@/components/academic/DayOrderCard";
import TodayTimetable from "@/components/academic/TodayTimetable";
import AcademicCalendar from "@/components/academic/AcademicCalendar";
import type { TodayTimetableEntry } from "@/types/academic";

const DAY_ORDERS = [1, 2, 3, 4, 5, 6];

export default function StaffTimetablePage() {
  const { showToast } = useToast();
  const { dayInfo, timetable: todayTimetable, loading: todayLoading, error: todayError } =
    useDayOrder({ includeTimetable: true });

  const [timetables, setTimetables] = useState<
    Array<{
      classId: string;
      className: string;
      section: string;
      timetable: Timetable;
    }>
  >([]);
  const [loading, setLoading] = useState(true);

  const loadStaffTimetables = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const assignments = await getMyAssignments();
      const classIds = new Set<string>();
      const classNames: Record<string, { name: string; section: string }> = {};

      try {
        const classesData = await apiClient("/api/classes");
        const classesList: Array<{ _id: string; name: string; section?: string }> =
          classesData.classes || [];
        classesList.forEach((c) => {
          classNames[c._id] = { name: c.name, section: c.section || "" };
        });
      } catch {}

      assignments.forEach((assignment) => {
        const subj = assignment?.subject as unknown as { class?: string | { _id?: string } } | undefined;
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
    const t = setTimeout(() => {
      void loadStaffTimetables();
    }, 0);
    return () => clearTimeout(t);
  }, [loadStaffTimetables]);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-5 py-8 md:px-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700 dark:text-teal-400">
          My Timetable
        </p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight">My Teaching Schedule</h1>
        <p className="mt-1 text-sm text-black/55 dark:text-white/55">
          View your day-order teaching schedule across assigned classes and the institutional calendar.
        </p>
      </div>

      <DayOrderCard
        dayInfo={dayInfo}
        loading={todayLoading}
        error={todayError}
        subtitle="Faculty schedule"
      />

      <TodayTimetable
        data={todayTimetable}
        loading={todayLoading}
        error={todayError}
        role="staff"
      />

      {/* Full Day Order 1-6 Schedule per Assigned Class */}
      {loading ? (
        <p className="py-12 text-center text-sm text-black/50 dark:text-white/50">
          Loading assigned class timetables…
        </p>
      ) : timetables.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 px-8 py-14 text-center dark:border-white/15">
          <h2 className="font-medium">No published teaching timetables yet</h2>
          <p className="mt-2 text-sm text-black/50 dark:text-white/50">
            Your department hasn&apos;t published timetables containing your periods yet.
          </p>
        </div>
      ) : (
        timetables.map((ct) => {
          const entries = (ct.timetable.entries || []) as unknown as TodayTimetableEntry[];
          const usesExplicit = entries.some(
            (e) => e.dayOrder !== undefined && e.dayOrder !== null
          );

          return (
            <section
              key={ct.classId}
              className="rounded-[26px] border border-black/[0.08] bg-white p-6 dark:border-white/[0.08] dark:bg-[#151619]"
            >
              <div className="mb-4">
                <h2 className="text-xl font-bold">{ct.className}</h2>
                {ct.section && (
                  <p className="mt-0.5 text-xs text-black/45 dark:text-white/45">
                    Section {ct.section}
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {DAY_ORDERS.map((order) => {
                  const dayEntries = entries
                    .filter((e) =>
                      usesExplicit
                        ? Number(e.dayOrder) === order
                        : Number(e.dayOrder ?? e.weekday) === order
                    )
                    .sort((a, b) =>
                      String(a.startTime || "").localeCompare(String(b.startTime || ""))
                    );

                  return (
                    <div
                      key={order}
                      className="rounded-2xl border border-black/[0.06] bg-black/[0.015] p-4 dark:border-white/[0.07] dark:bg-white/[0.02]"
                    >
                      <h3 className="text-xs font-bold uppercase tracking-wider text-black/60 dark:text-white/60">
                        Day Order {order}
                      </h3>
                      {dayEntries.length > 0 ? (
                        <div className="mt-2.5 space-y-2">
                          {dayEntries.map((entry) => {
                            const subjLabel =
                              typeof entry.subject === "object"
                                ? entry.subject?.name || entry.subject?.code
                                : entry.subject;
                            return (
                              <div
                                key={entry._id}
                                className="rounded-xl border border-black/[0.05] bg-white px-3 py-2 text-xs dark:border-white/[0.06] dark:bg-[#1c1e22]"
                              >
                                <p className="font-semibold">
                                  {entry.startTime}–{entry.endTime} · {subjLabel || "Subject"}
                                </p>
                                <p className="mt-0.5 text-[11px] text-black/50 dark:text-white/50">
                                  Period {entry.period} · {entry.classroom || "TBA"}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-black/40 dark:text-white/40">
                          No periods assigned
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      <AcademicCalendar
        editable={false}
        showUpcomingEvents={true}
        compactEvents={true}
        title="Academic Calendar"
      />
    </main>
  );
}

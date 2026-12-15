"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/apiClient";
import { useDayOrder } from "@/hooks/useDayOrder";
import DayOrderCard from "@/components/academic/DayOrderCard";
import TodayTimetable from "@/components/academic/TodayTimetable";
import AcademicCalendar from "@/components/academic/AcademicCalendar";

type Entry = {
  _id: string;
  weekday: number;
  dayOrder?: number | null;
  period: number;
  startTime: string;
  endTime: string;
  subject?: { name: string; code: string };
  staff?: { name: string };
  classroom?: string;
};

type Timetable = { entries: Entry[] } | null;

const DAY_ORDERS = [1, 2, 3, 4, 5, 6];

export default function StudentTimetablePage() {
  const { dayInfo, timetable: todayTimetable, loading: todayLoading, error: todayError } =
    useDayOrder({ includeTimetable: true });
  const [fullTimetable, setFullTimetable] = useState<Timetable>(null);
  const [loadingFull, setLoadingFull] = useState(true);

  useEffect(() => {
    apiClient("/api/academic/timetable")
      .then((res) => setFullTimetable(res.timetable || null))
      .catch(() => setFullTimetable(null))
      .finally(() => setLoadingFull(false));
  }, []);

  const allEntries = fullTimetable?.entries || [];
  const usesExplicitDayOrder = allEntries.some(
    (e) => e.dayOrder !== undefined && e.dayOrder !== null
  );

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-5 py-8 md:px-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700 dark:text-teal-400">
          Your Schedule
        </p>
        <h1 className="mt-1.5 text-3xl font-bold tracking-tight">Timetable & Calendar</h1>
      </div>

      <DayOrderCard
        dayInfo={dayInfo}
        loading={todayLoading}
        error={todayError}
        subtitle={todayTimetable?.classInfo?.name}
      />

      <TodayTimetable
        data={todayTimetable}
        loading={todayLoading}
        error={todayError}
        role="student"
      />

      {/* Six Day-Order Overview */}
      <section className="rounded-[26px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619]">
        <h2 className="text-lg font-bold">Six-Day Rotation Timetable</h2>
        <p className="mt-1 text-xs text-black/50 dark:text-white/50">
          Classes follow Day Orders 1 through 6 according to the active academic calendar.
        </p>

        {loadingFull ? (
          <p className="py-10 text-center text-sm text-black/50 dark:text-white/50">
            Loading class timetable...
          </p>
        ) : !fullTimetable ? (
          <div className="mt-5 rounded-2xl border border-dashed border-black/15 px-6 py-10 text-center dark:border-white/15">
            <p className="text-sm font-medium">Your timetable is not published yet</p>
            <p className="mt-1 text-xs text-black/50 dark:text-white/50">
              Your department schedule will appear here once published.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DAY_ORDERS.map((order) => {
              const entries = allEntries
                .filter((e) =>
                  usesExplicitDayOrder
                    ? Number(e.dayOrder) === order
                    : Number(e.dayOrder ?? e.weekday) === order
                )
                .sort((a, b) => a.period - b.period || a.startTime.localeCompare(b.startTime));

              const isTodayOrder = dayInfo?.isWorkingDay && dayInfo?.dayOrder === order;

              return (
                <section
                  key={order}
                  className={`rounded-2xl border p-4 ${
                    isTodayOrder
                      ? "border-emerald-500/40 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/[0.06]"
                      : "border-black/[0.08] bg-black/[0.015] dark:border-white/[0.08] dark:bg-white/[0.02]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">Day Order {order}</h3>
                    {isTodayOrder && (
                      <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        Today
                      </span>
                    )}
                  </div>
                  {entries.length ? (
                    <div className="mt-3 space-y-2">
                      {entries.map((e) => (
                        <div
                          key={e._id}
                          className="rounded-xl border border-black/[0.05] bg-white px-3 py-2 text-xs dark:border-white/[0.06] dark:bg-[#1c1e22]"
                        >
                          <p className="font-semibold">
                            {e.startTime}–{e.endTime} · {e.subject?.name || "Subject"}
                          </p>
                          <p className="mt-0.5 text-[11px] text-black/55 dark:text-white/55">
                            {e.staff?.name || "Faculty"} · {e.classroom || "TBA"}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-black/40 dark:text-white/40">No periods</p>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </section>

      <AcademicCalendar
        editable={false}
        showUpcomingEvents={true}
        compactEvents={true}
        title="Academic Calendar"
      />
    </main>
  );
}

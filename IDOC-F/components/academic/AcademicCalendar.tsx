"use client";

import { useMemo, useState } from "react";
import { todayIST } from "@/lib/dateUtils";
import { useAcademicCalendar } from "@/hooks/useAcademicCalendar";
import type { MonthCalendarDay } from "@/types/academic";
import CalendarHeader from "./CalendarHeader";
import CalendarLegend from "./CalendarLegend";
import CalendarGrid from "./CalendarGrid";
import CalendarDateDialog from "./CalendarDateDialog";
import UpcomingEvents from "./UpcomingEvents";

interface AcademicCalendarProps {
  editable?: boolean;
  initialAcademicYear?: string;
  showUpcomingEvents?: boolean;
  compactEvents?: boolean;
  title?: string;
}

export default function AcademicCalendar({
  editable = false,
  initialAcademicYear,
  showUpcomingEvents = true,
  compactEvents = true,
  title = "Academic Calendar",
}: AcademicCalendarProps) {
  const {
    year,
    month,
    academicYear,
    setAcademicYear,
    days,
    events,
    loading,
    error,
    refresh,
    goPrevMonth,
    goNextMonth,
    goToday,
  } = useAcademicCalendar(initialAcademicYear);

  const todayKey = todayIST();
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(todayKey);

  const selectedDay = useMemo<MonthCalendarDay | null>(() => {
    if (!days.length) return null;
    if (selectedDateKey) {
      const exact = days.find((d) => d.date === selectedDateKey);
      if (exact) return exact;
    }
    return days.find((d) => d.date === todayKey) || days[0] || null;
  }, [days, selectedDateKey, todayKey]);

  const effectiveSelectedKey = selectedDay?.date || selectedDateKey;

  return (
    <div className="space-y-6">
      <section className="rounded-[26px] border border-black/[0.06] bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.025)] dark:border-white/[0.07] dark:bg-[#151619] sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] pb-4 dark:border-white/[0.07]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/40 dark:text-white/40">
              {editable ? "Centralized Calendar Administration" : "Read-Only Institutional Calendar"}
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-black dark:text-white">
              {title}
            </h2>
          </div>
          <CalendarLegend />
        </div>

        <CalendarHeader
          year={year}
          month={month}
          academicYear={academicYear}
          onPrevMonth={goPrevMonth}
          onNextMonth={goNextMonth}
          onToday={() => {
            goToday();
            setSelectedDateKey(todayKey);
          }}
          onYearChange={(yr) => setAcademicYear(yr)}
          showAcademicYearSelector={editable}
        />

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <div className="mt-5 grid gap-6 lg:grid-cols-[1.65fr_0.95fr]">
          <div>
            {loading ? (
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 35 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-20 animate-pulse rounded-xl bg-black/[0.04] dark:bg-white/[0.05]"
                  />
                ))}
              </div>
            ) : (
              <CalendarGrid
                days={days}
                todayKey={todayKey}
                selectedDate={effectiveSelectedKey}
                onSelectDate={(day) => setSelectedDateKey(day.date)}
              />
            )}
          </div>

          <div>
            <CalendarDateDialog
              key={selectedDay ? `${selectedDay.date}-${selectedDay.entryId || "base"}-${selectedDay.status}` : "none"}
              day={selectedDay}
              academicYear={academicYear || "2026-2027"}
              editable={editable}
              onUpdated={refresh}
            />
          </div>
        </div>
      </section>

      {showUpcomingEvents && (
        <UpcomingEvents
          events={events}
          loading={loading}
          compact={compactEvents}
        />
      )}
    </div>
  );
}

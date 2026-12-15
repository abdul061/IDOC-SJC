"use client";

import { useState } from "react";
import { useDayOrder } from "@/hooks/useDayOrder";
import DayOrderCard from "./DayOrderCard";
import TodayTimetable from "./TodayTimetable";
import AcademicCalendar from "./AcademicCalendar";

export default function HodAcademicOverview() {
  const [selectedClassId, setSelectedClassId] = useState<string | undefined>(undefined);
  const { dayInfo, timetable, loading, error } = useDayOrder({
    includeTimetable: true,
    classId: selectedClassId,
  });

  const classes = timetable?.classes || [];

  return (
    <div className="mt-8 space-y-6">
      <DayOrderCard
        dayInfo={dayInfo}
        loading={loading}
        error={error}
        subtitle="Institution-wide academic calendar"
      />

      {classes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-white px-5 py-3.5 dark:border-white/[0.07] dark:bg-[#151619]">
          <div>
            <p className="text-xs font-semibold text-black dark:text-white">
              Department Class Timetable
            </p>
            <p className="text-[11px] text-black/50 dark:text-white/50">
              Select a class in your assigned department to view today&apos;s schedule.
            </p>
          </div>
          <select
            aria-label="Select department class"
            value={selectedClassId || timetable?.classInfo?._id || ""}
            onChange={(e) => setSelectedClassId(e.target.value || undefined)}
            className="rounded-xl border border-black/[0.1] bg-white px-3.5 py-2 text-xs font-semibold text-black dark:border-white/[0.1] dark:bg-[#1c1e22] dark:text-white"
          >
            {classes.map((cls) => (
              <option key={cls._id} value={cls._id}>
                {cls.name}
                {cls.section ? ` (${cls.section})` : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      <TodayTimetable
        data={timetable}
        loading={loading}
        error={error}
        role="hod"
        fullTimetableHref="/hod/timetable"
      />

      <AcademicCalendar
        editable={false}
        showUpcomingEvents={true}
        compactEvents={true}
        title="Institutional Academic Calendar (Read-Only)"
      />
    </div>
  );
}

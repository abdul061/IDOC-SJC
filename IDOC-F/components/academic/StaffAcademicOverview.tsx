"use client";

import { useDayOrder } from "@/hooks/useDayOrder";
import DayOrderCard from "./DayOrderCard";
import TodayTimetable from "./TodayTimetable";
import AcademicCalendar from "./AcademicCalendar";

export default function StaffAcademicOverview() {
  const { dayInfo, timetable, loading, error } = useDayOrder({
    includeTimetable: true,
  });

  return (
    <div className="mb-10 space-y-6">
      <DayOrderCard
        dayInfo={dayInfo}
        loading={loading}
        error={error}
        subtitle="Faculty schedule"
      />

      <TodayTimetable
        data={timetable}
        loading={loading}
        error={error}
        role="staff"
        fullTimetableHref="/staff/timetable"
      />

      <AcademicCalendar
        editable={false}
        showUpcomingEvents={true}
        compactEvents={true}
        title="Academic Calendar"
      />
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, CalendarOff, GraduationCap, Sparkles } from "lucide-react";
import { useDayOrder } from "@/hooks/useDayOrder";
import { formatISTDate, greetingIST, todayIST } from "@/lib/dateUtils";
import { getCurrentUser } from "@/services/auth.service";
import TodayTimetable from "./TodayTimetable";
import AcademicCalendar from "./AcademicCalendar";

interface StudentAcademicOverviewProps {
  studentYear?: number | null;
  studentSemester?: number | null;
}

export default function StudentAcademicOverview({
  studentYear,
  studentSemester,
}: StudentAcademicOverviewProps) {
  const [studentName, setStudentName] = useState<string>("Student");
  const { timetable, dayInfo, loading, error } = useDayOrder({
    includeTimetable: true,
  });

  useEffect(() => {
    getCurrentUser()
      .then((res) => {
        if (res?.user?.name) setStudentName(res.user.name);
      })
      .catch(() => {});
  }, []);

  const dateKey = dayInfo?.date || todayIST();
  const isWorking = Boolean(dayInfo?.isWorkingDay);
  const isSpecial = dayInfo?.status === "SPECIAL_WORKING";
  const courseName = timetable?.classInfo?.course?.name || "Course";
  const className = timetable?.classInfo?.name || "Class not assigned";
  const academicYear =
    dayInfo?.academicYear || timetable?.classInfo?.academicYear || "—";

  return (
    <div className="mb-8 space-y-6">
      {/* 7.1 Student Welcome + Day Order Banner */}
      <section className="relative overflow-hidden rounded-[30px] border border-black/[0.07] bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#151619] md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3 py-1 text-[11px] font-semibold text-black/70 dark:bg-white/[0.08] dark:text-white/75">
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                {courseName}
              </span>
              <span className="rounded-full bg-black/[0.04] px-3 py-1 text-[11px] font-medium text-black/60 dark:bg-white/[0.06] dark:text-white/60">
                Class: {className}
                {timetable?.section ? ` · Sec ${timetable.section}` : ""}
              </span>
              <span className="rounded-full bg-black/[0.04] px-3 py-1 text-[11px] font-medium text-black/60 dark:bg-white/[0.06] dark:text-white/60">
                AY {academicYear}
                {studentYear ? ` · Year ${studentYear}` : ""}
                {studentSemester ? ` · Sem ${studentSemester}` : ""}
              </span>
            </div>

            <h2 className="mt-4 text-2xl font-bold tracking-tight text-black dark:text-white sm:text-3xl">
              {greetingIST()}, {studentName}!
            </h2>

            <p className="mt-1.5 text-sm text-black/55 dark:text-white/55">
              {formatISTDate(dateKey)}
              {dayInfo?.reason ? ` · ${dayInfo.holidayName || dayInfo.eventName || dayInfo.reason}` : ""}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2 rounded-2xl border border-black/[0.07] bg-[#f7f7f5] px-6 py-4 dark:border-white/[0.08] dark:bg-white/[0.04] lg:items-end">
            {loading ? (
              <div className="h-12 w-40 animate-pulse rounded-lg bg-black/[0.08] dark:bg-white/[0.1]" />
            ) : (
              <>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                    !isWorking
                      ? "bg-red-500/15 text-red-700 dark:text-red-300"
                      : isSpecial
                        ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                        : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  }`}
                >
                  {!isWorking ? (
                    <CalendarOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : isSpecial ? (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {!isWorking
                    ? "Holiday / Closed"
                    : isSpecial
                      ? "Special Working Day"
                      : "Working Day"}
                </span>

                <p className="mt-1 text-2xl font-extrabold tracking-tight text-black dark:text-white sm:text-3xl">
                  {isWorking && dayInfo?.dayOrder
                    ? `DAY ORDER ${dayInfo.dayOrder}`
                    : isWorking
                      ? "NO ACTIVE ROTATION"
                      : "NO REGULAR CLASSES"}
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 7.2 Today's Timetable */}
      <TodayTimetable
        data={timetable}
        loading={loading}
        error={error}
        role="student"
        fullTimetableHref="/student/timetable"
      />

      {/* 7.3 Academic Calendar directly below timetable + 7.4 Upcoming Events */}
      <AcademicCalendar
        editable={false}
        showUpcomingEvents={true}
        compactEvents={true}
        title="Academic Calendar"
      />
    </div>
  );
}

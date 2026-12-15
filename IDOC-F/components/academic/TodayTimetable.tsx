"use client";

import Link from "next/link";
import { CalendarOff, Clock, MapPin, User } from "lucide-react";
import { formatISTDate } from "@/lib/dateUtils";
import type { TodayTimetableResponse } from "@/types/academic";

interface TodayTimetableProps {
  data: TodayTimetableResponse | null;
  loading?: boolean;
  error?: string | null;
  role?: "student" | "staff" | "hod" | "admin";
  fullTimetableHref?: string;
}

export default function TodayTimetable({
  data,
  loading = false,
  error = null,
  role = "student",
  fullTimetableHref,
}: TodayTimetableProps) {
  if (loading) {
    return (
      <section className="rounded-[26px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619]">
        <div className="h-5 w-44 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.08]" />
        <div className="mt-5 space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-black/[0.04] dark:bg-white/[0.05]"
            />
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section
        role="alert"
        className="rounded-[26px] border border-red-200 bg-red-50/70 p-6 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
      >
        {error}
      </section>
    );
  }

  const isWorking = Boolean(data?.isWorkingDay && data?.dayOrder !== null);
  const entries = data?.entries || [];

  return (
    <section className="rounded-[26px] border border-black/[0.06] bg-white p-6 shadow-[0_2px_14px_rgba(0,0,0,0.025)] dark:border-white/[0.07] dark:bg-[#151619]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/40 dark:text-white/40">
            Today&apos;s Schedule · {data?.date ? formatISTDate(data.date, { weekday: "short", month: "short", day: "numeric" }) : ""}
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-black dark:text-white">
            {isWorking && data?.dayOrder
              ? `Day Order ${data.dayOrder} Timetable`
              : "Today's Timetable"}
          </h2>
          {data?.classInfo && (
            <p className="mt-1 text-xs text-black/50 dark:text-white/50">
              {data.classInfo.course?.name ? `${data.classInfo.course.name} · ` : ""}
              Class: {data.classInfo.name}
              {data.classInfo.section ? ` (Section ${data.classInfo.section})` : ""}
            </p>
          )}
        </div>

        {fullTimetableHref && (
          <Link
            href={fullTimetableHref}
            className="rounded-xl border border-black/[0.08] px-3.5 py-2 text-xs font-semibold text-black/70 transition hover:bg-black/[0.04] dark:border-white/[0.08] dark:text-white/70 dark:hover:bg-white/[0.06]"
          >
            Full timetable →
          </Link>
        )}
      </div>

      {data?.profileMissing ? (
        <div className="mt-5 rounded-2xl border border-dashed border-black/15 p-6 text-center dark:border-white/15">
          <p className="text-sm font-medium text-black dark:text-white">
            Complete your academic profile to view your class timetable
          </p>
          <p className="mt-1 text-xs text-black/50 dark:text-white/50">
            Select your class, year, and semester in your profile settings.
          </p>
        </div>
      ) : !isWorking ? (
        <div className="mt-5 flex items-start gap-4 rounded-2xl border border-red-200/80 bg-red-50/60 p-5 dark:border-red-500/20 dark:bg-red-500/10">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-700 dark:text-red-300">
            <CalendarOff className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-red-900 dark:text-red-200">
              No regular classes today.
            </p>
            <p className="mt-1 text-xs text-red-800/80 dark:text-red-300/80">
              {data?.holidayName ? `${data.holidayName} — ` : ""}
              {data?.reason || "Holiday / Non-working day"}
              {data?.description ? ` · ${data.description}` : ""}
            </p>
          </div>
        </div>
      ) : entries.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-black/15 p-8 text-center dark:border-white/15">
          <p className="text-sm font-medium text-black dark:text-white">
            {data?.hasTimetable
              ? `No classes scheduled for Day Order ${data?.dayOrder}`
              : "No published timetable found yet"}
          </p>
          <p className="mt-1 text-xs text-black/50 dark:text-white/50">
            {role === "staff"
              ? "Your assigned periods for this day order will appear here once published."
              : "Your class timetable will appear here once published by your department."}
          </p>
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left">
            <thead>
              <tr className="border-b border-black/[0.06] text-[10px] font-bold uppercase tracking-[0.14em] text-black/40 dark:border-white/[0.08] dark:text-white/40">
                <th className="pb-3 pr-4">Period</th>
                <th className="pb-3 pr-4">Time</th>
                <th className="pb-3 pr-4">Subject</th>
                <th className="pb-3 pr-4">{role === "staff" ? "Class" : "Faculty"}</th>
                <th className="pb-3">Room</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] text-sm dark:divide-white/[0.06]">
              {entries.map((entry) => {
                const subjectName =
                  typeof entry.subject === "object" ? entry.subject?.name : entry.subject;
                const subjectCode =
                  typeof entry.subject === "object" ? entry.subject?.code : "";
                const staffName =
                  typeof entry.staff === "object" ? entry.staff?.name : entry.staff;

                return (
                  <tr key={entry._id} className="transition hover:bg-black/[0.015] dark:hover:bg-white/[0.02]">
                    <td className="py-3.5 pr-4">
                      <span className="inline-flex items-center rounded-lg bg-black/[0.05] px-2.5 py-1 text-xs font-semibold text-black dark:bg-white/[0.08] dark:text-white">
                        P{entry.period}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-xs font-semibold tabular-nums text-black/80 dark:text-white/80">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-black/40 dark:text-white/40" aria-hidden="true" />
                        {entry.startTime}–{entry.endTime}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-black dark:text-white">
                        {subjectName || "Subject"}
                      </p>
                      {subjectCode && (
                        <p className="text-[11px] text-black/45 dark:text-white/45">
                          {subjectCode}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-black/70 dark:text-white/70">
                      {role === "staff" ? (
                        <span>
                          {entry.className || "Class"}
                          {entry.section ? ` (${entry.section})` : ""}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 text-black/40 dark:text-white/40" aria-hidden="true" />
                          {staffName || "Faculty"}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 text-xs text-black/60 dark:text-white/60">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-black/35 dark:text-white/35" aria-hidden="true" />
                        {entry.classroom || "TBA"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

"use client";

import { Calendar, Sparkles, Star, XCircle } from "lucide-react";
import { formatShortISTDate } from "@/lib/dateUtils";
import type { AcademicEventItem } from "@/types/academic";

interface UpcomingEventsProps {
  events: AcademicEventItem[];
  loading?: boolean;
  compact?: boolean;
  title?: string;
}

export default function UpcomingEvents({
  events,
  loading = false,
  compact = false,
  title = "Upcoming Academic Events & Holidays",
}: UpcomingEventsProps) {
  return (
    <section className="rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.07] dark:bg-[#151619] sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-black/40 dark:text-white/40">
            Institutional Schedule
          </p>
          <h3 className="mt-1 text-base font-bold text-black dark:text-white sm:text-lg">
            {title}
          </h3>
        </div>
        <span className="rounded-full bg-black/[0.04] px-2.5 py-1 text-[11px] font-semibold text-black/60 dark:bg-white/[0.08] dark:text-white/60">
          {events.length} upcoming
        </span>
      </div>

      {loading ? (
        <div className="mt-4 space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-black/[0.04] dark:bg-white/[0.05]"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-black/15 p-6 text-center dark:border-white/15">
          <Calendar className="mx-auto h-6 w-6 text-black/30 dark:text-white/30" aria-hidden="true" />
          <p className="mt-2 text-xs font-medium text-black/55 dark:text-white/55">
            No upcoming holidays or academic events scheduled yet.
          </p>
        </div>
      ) : (
        <div className={`mt-4 grid gap-2.5 ${compact ? "md:grid-cols-2" : ""}`}>
          {events.map((ev) => {
            const isHoliday = ev.status === "HOLIDAY";
            const isSpecial = ev.status === "SPECIAL_WORKING";
            const Icon = isHoliday ? XCircle : isSpecial ? Sparkles : Star;
            const pillClass = isHoliday
              ? "bg-red-500/10 text-red-700 dark:text-red-300"
              : isSpecial
                ? "bg-blue-500/10 text-blue-700 dark:text-blue-300"
                : "bg-purple-500/10 text-purple-700 dark:text-purple-300";

            return (
              <article
                key={ev._id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-black/[0.06] bg-black/[0.015] p-3.5 dark:border-white/[0.07] dark:bg-white/[0.02]"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${pillClass}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-black dark:text-white">
                      {ev.holidayName || ev.eventName || ev.title}
                    </p>
                    <p className="mt-0.5 text-xs text-black/55 dark:text-white/55">
                      {formatShortISTDate(ev.date)}
                      {ev.reason ? ` · ${ev.reason}` : ""}
                    </p>
                    {ev.description && !compact && (
                      <p className="mt-1 text-xs text-black/50 dark:text-white/50">
                        {ev.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${pillClass}`}>
                    {isHoliday ? "Holiday" : isSpecial ? "Special" : ev.category || "Event"}
                  </span>
                  {typeof ev.daysRemaining === "number" && (
                    <p className="mt-1 text-[10px] font-medium text-black/45 dark:text-white/45">
                      {ev.daysRemaining === 0
                        ? "Today"
                        : ev.daysRemaining === 1
                          ? "Tomorrow"
                          : `In ${ev.daysRemaining}d`}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

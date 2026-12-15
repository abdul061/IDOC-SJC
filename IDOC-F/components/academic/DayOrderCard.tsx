"use client";

import { CalendarCheck, CalendarOff, Sparkles } from "lucide-react";
import { formatISTDate, todayIST } from "@/lib/dateUtils";
import type { DayInfo } from "@/types/academic";

interface DayOrderCardProps {
  dayInfo: DayInfo | null;
  loading?: boolean;
  error?: string | null;
  subtitle?: string;
}

export default function DayOrderCard({
  dayInfo,
  loading = false,
  error = null,
  subtitle,
}: DayOrderCardProps) {
  if (loading) {
    return (
      <div className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619]">
        <div className="h-4 w-32 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.08]" />
        <div className="mt-4 h-9 w-48 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.08]" />
        <div className="mt-3 h-4 w-64 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.08]" />
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-[24px] border border-red-200 bg-red-50/70 p-6 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300"
      >
        {error}
      </div>
    );
  }

  const dateKey = dayInfo?.date || todayIST();
  const status = dayInfo?.status || "WORKING";
  const isWorking = dayInfo?.isWorkingDay ?? false;
  const isSpecial = status === "SPECIAL_WORKING";

  const statusStyles = !isWorking
    ? {
        badge: "bg-red-500/10 text-red-700 border-red-500/20 dark:text-red-300",
        label: "Holiday / Non-Working",
        Icon: CalendarOff,
      }
    : isSpecial
      ? {
          badge: "bg-blue-500/10 text-blue-700 border-blue-500/20 dark:text-blue-300",
          label: "Special Working Day",
          Icon: Sparkles,
        }
      : {
          badge: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-300",
          label: "Working Day",
          Icon: CalendarCheck,
        };

  const StatusIcon = statusStyles.Icon;

  return (
    <section className="relative overflow-hidden rounded-[26px] border border-black/[0.07] bg-white p-6 shadow-[0_2px_14px_rgba(0,0,0,0.03)] dark:border-white/[0.08] dark:bg-[#151619]">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-black/45 dark:text-white/45">
              Academic Year {dayInfo?.academicYear || "—"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusStyles.badge}`}
            >
              <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {statusStyles.label}
            </span>
          </div>

          <h2 className="mt-2.5 text-xl font-bold tracking-tight text-black dark:text-white sm:text-2xl">
            {formatISTDate(dateKey)}
          </h2>

          <p className="mt-1.5 text-sm text-black/55 dark:text-white/55">
            {subtitle ? `${subtitle} · ` : ""}
            {dayInfo?.holidayName || dayInfo?.eventName || dayInfo?.reason || "Institutional academic calendar"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-black/[0.07] bg-[#f7f7f5] px-5 py-4 dark:border-white/[0.08] dark:bg-white/[0.04]">
          {isWorking && dayInfo?.dayOrder ? (
            <div className="text-center sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-black/45 dark:text-white/45">
                Current Day Order
              </p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight text-emerald-700 dark:text-emerald-400">
                DAY ORDER {dayInfo.dayOrder}
              </p>
            </div>
          ) : (
            <div className="text-center sm:text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-black/45 dark:text-white/45">
                Day Order
              </p>
              <p className="mt-1 text-xl font-bold text-black/60 dark:text-white/60">
                {isWorking ? "Not Configured" : "No Rotation Today"}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

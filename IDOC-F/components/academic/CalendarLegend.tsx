"use client";

import { CheckCircle2, XCircle, Sparkles, Star } from "lucide-react";

export default function CalendarLegend() {
  const items = [
    {
      label: "Working day",
      dotClass: "bg-emerald-500",
      textClass: "text-emerald-700 dark:text-emerald-300",
      Icon: CheckCircle2,
    },
    {
      label: "Holiday / Non-working",
      dotClass: "bg-red-500",
      textClass: "text-red-700 dark:text-red-300",
      Icon: XCircle,
    },
    {
      label: "Special working day",
      dotClass: "bg-blue-500",
      textClass: "text-blue-700 dark:text-blue-300",
      Icon: Sparkles,
    },
    {
      label: "Academic event",
      dotClass: "bg-purple-500",
      textClass: "text-purple-700 dark:text-purple-300",
      Icon: Star,
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-3 text-xs">
      {items.map(({ label, dotClass, textClass, Icon }) => (
        <span
          key={label}
          className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.06] bg-black/[0.02] px-2.5 py-1 dark:border-white/[0.08] dark:bg-white/[0.03]"
        >
          <span className={`h-2 w-2 rounded-full ${dotClass}`} aria-hidden="true" />
          <Icon className={`h-3.5 w-3.5 ${textClass}`} aria-hidden="true" />
          <span className="font-medium text-black/75 dark:text-white/75">{label}</span>
        </span>
      ))}
    </div>
  );
}

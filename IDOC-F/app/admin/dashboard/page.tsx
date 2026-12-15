"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  Megaphone,
  Plus,
  RotateCw,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import AdminShell from "@/components/academic/AdminShell";
import DayOrderCard from "@/components/academic/DayOrderCard";
import UpcomingEvents from "@/components/academic/UpcomingEvents";
import { useToast } from "@/components/toast/ToastContext";
import { currentAcademicYearIST, todayIST } from "@/lib/dateUtils";
import { CALENDAR_INVALIDATE_EVENT } from "@/services/academicCalendar";
import { adminAcademicService } from "@/services/admin";
import type { AdminDashboardStats, CalendarDayStatus, DayInfo } from "@/types/academic";

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [academicYear, setAcademicYear] = useState(currentAcademicYearIST());
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quick modal state for declaring a holiday or adding an academic event
  const [quickModal, setQuickModal] = useState<"HOLIDAY" | "EVENT" | null>(null);
  const [modalDate, setModalDate] = useState(todayIST());
  const [modalTitle, setModalTitle] = useState("");
  const [modalReason, setModalReason] = useState("");
  const [modalDescription, setModalDescription] = useState("");
  const [modalSaving, setModalSaving] = useState(false);

  // Announcements state
  const [announcements, setAnnouncements] = useState<
    Array<{ _id: string; title: string; message?: string }>
  >([]);
  const [announceTitle, setAnnounceTitle] = useState("");
  const [announceMessage, setAnnounceMessage] = useState("");
  const [announceBusy, setAnnounceBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const [statsRes, announceRes] = await Promise.all([
        adminAcademicService.getDashboardStats(academicYear),
        adminAcademicService.listAnnouncements().catch(() => ({ announcements: [] })),
      ]);
      setStats(statsRes);
      setAnnouncements(announceRes?.announcements || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admin dashboard");
    } finally {
      setLoading(false);
    }
  }, [academicYear]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadDashboard();
    }, 0);
    return () => clearTimeout(t);
  }, [loadDashboard]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onInvalidate = () => {
      loadDashboard();
    };
    window.addEventListener(CALENDAR_INVALIDATE_EVENT, onInvalidate);
    return () => window.removeEventListener(CALENDAR_INVALIDATE_EVENT, onInvalidate);
  }, [loadDashboard]);

  const todayDayInfo: DayInfo | null = stats
    ? {
        date: stats.today,
        weekday: new Date(`${stats.today}T12:00:00+05:30`).getDay(),
        status: stats.todayStatus,
        isWorkingDay: stats.isWorkingDay,
        dayOrder: stats.currentDayOrder,
        academicYear: stats.academicYear,
        reason: stats.todayReason,
        eventName: stats.todayEventName,
        holidayName: stats.todayHolidayName,
      }
    : null;

  const openQuickModal = (kind: "HOLIDAY" | "EVENT") => {
    setQuickModal(kind);
    setModalDate(todayIST());
    setModalTitle("");
    setModalReason("");
    setModalDescription("");
  };

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickModal || !modalDate || !modalTitle.trim()) {
      showToast({
        type: "error",
        title: "Missing fields",
        message: "Date and title/name are required.",
      });
      return;
    }

    const status: CalendarDayStatus = quickModal === "HOLIDAY" ? "HOLIDAY" : "WORKING";

    try {
      setModalSaving(true);
      await adminAcademicService.createCalendarEntry({
        date: modalDate,
        status,
        academicYear,
        holidayName: quickModal === "HOLIDAY" ? modalTitle.trim() : "",
        eventName: quickModal === "EVENT" ? modalTitle.trim() : "",
        reason:
          modalReason.trim() ||
          (quickModal === "HOLIDAY" ? "Institution holiday" : "Academic event"),
        description: modalDescription.trim(),
      });
      showToast({
        type: "success",
        title: quickModal === "HOLIDAY" ? "Holiday declared" : "Academic event added",
        message: `${modalTitle.trim()} scheduled for ${modalDate}.`,
      });
      setQuickModal(null);
      await loadDashboard();
    } catch (err) {
      showToast({
        type: "error",
        title: "Action failed",
        message: err instanceof Error ? err.message : "Could not save calendar entry",
      });
    } finally {
      setModalSaving(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announceTitle.trim()) return;
    try {
      setAnnounceBusy(true);
      await adminAcademicService.createAnnouncement({
        title: announceTitle.trim(),
        message: announceMessage.trim(),
      });
      setAnnounceTitle("");
      setAnnounceMessage("");
      showToast({
        type: "success",
        title: "Announcement published",
        message: "Institution-wide announcement has been sent.",
      });
      await loadDashboard();
    } catch (err) {
      showToast({
        type: "error",
        title: "Failed to publish announcement",
        message: err instanceof Error ? err.message : "Could not publish",
      });
    } finally {
      setAnnounceBusy(false);
    }
  };

  return (
    <AdminShell
      academicYear={stats?.academicYear || academicYear}
      pageTitle="IDOC Administration"
      pageSubtitle="Institution Dashboard"
      notificationCount={stats?.upcomingEventsCount || 0}
    >
      <div className="space-y-6">
        {/* Year selector & header bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Academic Overview
            </h2>
            <p className="mt-1 text-sm text-black/55 dark:text-white/55">
              Live working-day calendar metrics and six-day timetable rotation status.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="admin-year-select" className="text-xs font-semibold text-black/60 dark:text-white/60">
              Academic Year:
            </label>
            <select
              id="admin-year-select"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs font-semibold dark:border-white/[0.1] dark:bg-[#151619]"
            >
              {["2025-2026", "2026-2027", "2027-2028"].map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Prominent Current Academic Status Card */}
        <DayOrderCard
          dayInfo={todayDayInfo}
          loading={loading}
          error={error}
          subtitle="Institution-wide status"
        />

        {/* Statistics Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              label: "Total Working Days",
              value: loading ? "—" : String(stats?.totalWorkingDays ?? 0),
              sub: `${stats?.specialWorkingDaysCount ?? 0} special working`,
              Icon: CalendarCheck,
              accent: "text-emerald-600 bg-emerald-500/10",
            },
            {
              label: "Total Holidays",
              value: loading ? "—" : String(stats?.totalHolidays ?? 0),
              sub: `${stats?.explicitHolidaysCount ?? 0} declared holidays`,
              Icon: CalendarOff,
              accent: "text-red-600 bg-red-500/10",
            },
            {
              label: "Upcoming Events",
              value: loading ? "—" : String(stats?.upcomingEventsCount ?? 0),
              sub: "Scheduled entries",
              Icon: Sparkles,
              accent: "text-purple-600 bg-purple-500/10",
            },
            {
              label: "Current Day Order",
              value: loading
                ? "—"
                : stats?.currentDayOrder
                  ? `Day ${stats.currentDayOrder}`
                  : "None",
              sub: stats?.dayOrderSettings
                ? `Start: ${stats.dayOrderSettings.startingDate}`
                : "Not configured",
              Icon: RotateCw,
              accent: "text-blue-600 bg-blue-500/10",
            },
            {
              label: "Today Status",
              value: loading
                ? "—"
                : stats?.isWorkingDay
                  ? stats.todayStatus === "SPECIAL_WORKING"
                    ? "Special"
                    : "Working"
                  : "Holiday",
              sub: stats?.today || todayIST(),
              Icon: CalendarDays,
              accent: "text-teal-600 bg-teal-500/10",
            },
          ].map(({ label, value, sub, Icon, accent }) => (
            <div
              key={label}
              className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] dark:border-white/[0.07] dark:bg-[#151619]"
            >
              <div className="flex items-start justify-between">
                <span className="text-2xl font-bold tracking-tight">{value}</span>
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-xs font-semibold text-black dark:text-white">{label}</p>
              <p className="mt-0.5 text-[11px] text-black/45 dark:text-white/45">{sub}</p>
            </div>
          ))}
        </section>

        {/* Quick Actions */}
        <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619]">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/40 dark:text-white/40">
            Quick Actions
          </p>
          <h3 className="mt-1 text-lg font-bold">Administrative Operations</h3>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Link
              href="/admin/users"
              className="flex items-center gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 text-indigo-950 transition hover:-translate-y-0.5 hover:bg-indigo-600 hover:text-white dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-200"
            >
              <Users className="h-5 w-5 shrink-0" />
              <div>
                <p className="text-xs font-bold">Users & Approvals</p>
                <p className="text-[11px] opacity-75">Enrollments & change requests</p>
              </div>
            </Link>

            <Link
              href="/admin/academic-calendar"
              className="flex items-center gap-3 rounded-2xl border border-black/[0.08] bg-[#f7f7f5] p-4 transition hover:-translate-y-0.5 hover:bg-black hover:text-white dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:bg-white dark:hover:text-black"
            >
              <CalendarDays className="h-5 w-5 shrink-0" />
              <div>
                <p className="text-xs font-bold">Manage Calendar</p>
                <p className="text-[11px] opacity-65">Monthly view & overrides</p>
              </div>
            </Link>

            <Link
              href="/admin/day-order-settings"
              className="flex items-center gap-3 rounded-2xl border border-black/[0.08] bg-[#f7f7f5] p-4 transition hover:-translate-y-0.5 hover:bg-black hover:text-white dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:bg-white dark:hover:text-black"
            >
              <RotateCw className="h-5 w-5 shrink-0" />
              <div>
                <p className="text-xs font-bold">Configure Day Order</p>
                <p className="text-[11px] opacity-65">Starting date & 1–6 order</p>
              </div>
            </Link>

            <button
              type="button"
              onClick={() => openQuickModal("HOLIDAY")}
              className="flex items-center gap-3 rounded-2xl border border-red-200/80 bg-red-50/60 p-4 text-left text-red-900 transition hover:-translate-y-0.5 hover:bg-red-600 hover:text-white dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-200"
            >
              <CalendarOff className="h-5 w-5 shrink-0" />
              <div>
                <p className="text-xs font-bold">Declare Holiday</p>
                <p className="text-[11px] opacity-75">Pause rotation on a date</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => openQuickModal("EVENT")}
              className="flex items-center gap-3 rounded-2xl border border-purple-200/80 bg-purple-50/60 p-4 text-left text-purple-900 transition hover:-translate-y-0.5 hover:bg-purple-600 hover:text-white dark:border-purple-500/20 dark:bg-purple-500/10 dark:text-purple-200"
            >
              <Plus className="h-5 w-5 shrink-0" />
              <div>
                <p className="text-xs font-bold">Add Academic Event</p>
                <p className="text-[11px] opacity-75">Schedule institutional event</p>
              </div>
            </button>
          </div>
        </section>

        {/* Upcoming Events + Announcements */}
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <UpcomingEvents
            events={stats?.upcomingEvents || []}
            loading={loading}
            compact={false}
          />

          <section
            id="announcements"
            className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619]"
          >
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-black/40 dark:text-white/40">
                Institution Broadcast
              </p>
            </div>
            <h3 className="mt-1 text-lg font-bold">Announcements</h3>

            <form onSubmit={handleCreateAnnouncement} className="mt-4 space-y-3">
              <input
                type="text"
                required
                maxLength={200}
                value={announceTitle}
                onChange={(e) => setAnnounceTitle(e.target.value)}
                placeholder="Announcement title"
                className="w-full rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-xs outline-none focus:border-teal-600 dark:border-white/[0.1] dark:bg-[#1c1e22]"
              />
              <textarea
                rows={3}
                maxLength={1000}
                value={announceMessage}
                onChange={(e) => setAnnounceMessage(e.target.value)}
                placeholder="Write an institution-wide announcement..."
                className="w-full rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-xs outline-none focus:border-teal-600 dark:border-white/[0.1] dark:bg-[#1c1e22]"
              />
              <button
                type="submit"
                disabled={announceBusy}
                className="w-full rounded-xl bg-black px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-black/85 disabled:opacity-50 dark:bg-white dark:text-black"
              >
                {announceBusy ? "Publishing..." : "Publish Announcement"}
              </button>
            </form>

            {announcements.length > 0 && (
              <div className="mt-5 space-y-2 border-t border-black/[0.06] pt-4 dark:border-white/[0.08]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-black/40 dark:text-white/40">
                  Recent Announcements
                </p>
                {announcements.slice(0, 4).map((item) => (
                  <div
                    key={item._id}
                    className="rounded-xl border border-black/[0.05] bg-black/[0.015] p-3 dark:border-white/[0.06] dark:bg-white/[0.02]"
                  >
                    <p className="text-xs font-semibold">{item.title}</p>
                    {item.message && (
                      <p className="mt-1 text-[11px] text-black/55 dark:text-white/55">
                        {item.message}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Quick Holiday / Event Modal */}
      {quickModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-black/[0.08] bg-white p-6 shadow-2xl dark:border-white/[0.08] dark:bg-[#151619]">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {quickModal === "HOLIDAY" ? "Declare Institutional Holiday" : "Add Academic Event"}
              </h3>
              <button
                type="button"
                onClick={() => setQuickModal(null)}
                className="rounded-lg p-1 text-black/50 hover:bg-black/[0.05] dark:text-white/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleQuickSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={modalDate}
                  onChange={(e) => setModalDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  {quickModal === "HOLIDAY" ? "Holiday Name" : "Event Name"}
                </label>
                <input
                  type="text"
                  required
                  value={modalTitle}
                  onChange={(e) => setModalTitle(e.target.value)}
                  placeholder={quickModal === "HOLIDAY" ? "e.g. Christmas" : "e.g. Annual Symposium"}
                  className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Reason
                </label>
                <input
                  type="text"
                  value={modalReason}
                  onChange={(e) => setModalReason(e.target.value)}
                  placeholder={
                    quickModal === "HOLIDAY" ? "Institution holiday" : "Academic activity"
                  }
                  className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={modalDescription}
                  onChange={(e) => setModalDescription(e.target.value)}
                  placeholder="Optional details for students and faculty..."
                  className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickModal(null)}
                  className="rounded-xl border border-black/[0.1] px-4 py-2 text-xs font-semibold dark:border-white/[0.1]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-black"
                >
                  {modalSaving ? "Saving..." : "Save Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

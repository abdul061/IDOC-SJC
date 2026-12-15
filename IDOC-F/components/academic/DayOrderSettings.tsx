"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Eye, RefreshCw, Save } from "lucide-react";
import { currentAcademicYearIST, todayIST } from "@/lib/dateUtils";
import { adminAcademicService } from "@/services/admin";
import { useToast } from "@/components/toast/ToastContext";
import type { DayOrderPreviewItem, DayOrderSettingsRecord } from "@/types/academic";
import DayOrderPreview from "./DayOrderPreview";

interface DayOrderSettingsProps {
  initialAcademicYear?: string;
  onSaved?: () => void;
}

const ACADEMIC_YEARS = ["2025-2026", "2026-2027", "2027-2028"];

export default function DayOrderSettings({
  initialAcademicYear,
  onSaved,
}: DayOrderSettingsProps) {
  const { showToast } = useToast();
  const [academicYear, setAcademicYear] = useState(
    initialAcademicYear || currentAcademicYearIST()
  );
  const [startingDate, setStartingDate] = useState(todayIST());
  const [startingDayOrder, setStartingDayOrder] = useState<number>(1);
  const [isActive, setIsActive] = useState(true);
  const [existingActive, setExistingActive] = useState<DayOrderSettingsRecord | null>(null);
  const [allSettings, setAllSettings] = useState<DayOrderSettingsRecord[]>([]);

  const [preview, setPreview] = useState<DayOrderPreviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const loadSettings = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    try {
      const res = await adminAcademicService.getDayOrderSettings(academicYear);
      setAllSettings(res.allSettings);
      const current = res.settings || res.allSettings.find((s) => s.isActive) || null;
      setExistingActive(current);

      if (res.settings) {
        setStartingDate(res.settings.startingDate);
        setStartingDayOrder(res.settings.startingDayOrder);
        setIsActive(res.settings.isActive);
      }
    } catch (err) {
      showToast({
        type: "error",
        title: "Could not load day-order settings",
        message: err instanceof Error ? err.message : "Failed to load",
      });
    } finally {
      setLoading(false);
    }
  }, [academicYear, showToast]);

  const handlePreview = useCallback(async () => {
    await Promise.resolve();
    setPreviewLoading(true);
    setPreviewError(null);
    try {
      const res = await adminAcademicService.getDayOrderPreview({
        academicYear,
        startingDate,
        startingDayOrder,
        totalDayOrders: 6,
        days: 14,
      });
      setPreview(res.preview || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not generate preview";
      setPreviewError(message);
      setPreview([]);
    } finally {
      setPreviewLoading(false);
    }
  }, [academicYear, startingDate, startingDayOrder]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadSettings();
    }, 0);
    return () => clearTimeout(t);
  }, [loadSettings]);

  useEffect(() => {
    if (!loading && startingDate) {
      const t = setTimeout(() => {
        void handlePreview();
      }, 0);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  const executeSave = async () => {
    try {
      setSaving(true);
      await adminAcademicService.saveDayOrderSettings({
        academicYear,
        startingDate,
        startingDayOrder,
        totalDayOrders: 6,
        isActive,
        deactivateOthers: isActive,
      });
      showToast({
        type: "success",
        title: "Day-order rotation saved",
        message: `Academic year ${academicYear} configured starting ${startingDate} with Day Order ${startingDayOrder}.`,
      });
      setShowConfirmModal(false);
      await loadSettings();
      await handlePreview();
      onSaved?.();
    } catch (err) {
      showToast({
        type: "error",
        title: "Save failed",
        message: err instanceof Error ? err.message : "Could not save configuration",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!academicYear.trim() || !startingDate || startingDayOrder < 1 || startingDayOrder > 6) {
      showToast({
        type: "error",
        title: "Invalid configuration",
        message: "Select a valid academic year, starting date, and starting day order (1–6).",
      });
      return;
    }

    const activeConflict = allSettings.find((s) => s.isActive);
    if (activeConflict) {
      setShowConfirmModal(true);
      return;
    }

    executeSave();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      {/* Configuration Form */}
      <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619]">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/40 dark:text-white/40">
          Six-Day Rotation Policy
        </p>
        <h3 className="mt-1 text-xl font-bold text-black dark:text-white">
          Configure Day Order
        </h3>
        <p className="mt-1 text-xs leading-5 text-black/55 dark:text-white/55">
          All student, faculty, and HOD timetables derive their active day order from this starting configuration and the authoritative working-day calendar.
        </p>

        {loading ? (
          <div className="mt-6 space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-black/[0.04] dark:bg-white/[0.05]"
              />
            ))}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="do-academic-year"
                className="block text-xs font-semibold text-black/70 dark:text-white/70"
              >
                Academic Year
              </label>
              <select
                id="do-academic-year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-sm text-black outline-none focus:border-teal-600 dark:border-white/[0.1] dark:bg-[#1c1e22] dark:text-white"
              >
                {ACADEMIC_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="do-start-date"
                className="block text-xs font-semibold text-black/70 dark:text-white/70"
              >
                Starting Date (must be a working day)
              </label>
              <input
                id="do-start-date"
                type="date"
                required
                value={startingDate}
                onChange={(e) => setStartingDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-sm text-black outline-none focus:border-teal-600 dark:border-white/[0.1] dark:bg-[#1c1e22] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-black/70 dark:text-white/70">
                Starting Day Order (1–6)
              </label>
              <div className="mt-1.5 grid grid-cols-6 gap-2">
                {[1, 2, 3, 4, 5, 6].map((order) => (
                  <button
                    key={order}
                    type="button"
                    onClick={() => setStartingDayOrder(order)}
                    className={`rounded-xl border py-2.5 text-sm font-bold transition ${
                      startingDayOrder === order
                        ? "border-black bg-black text-white dark:border-white dark:bg-white dark:text-black"
                        : "border-black/[0.08] bg-black/[0.02] text-black/70 hover:bg-black/[0.05] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/70"
                    }`}
                  >
                    {order}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs font-medium text-black/75 dark:text-white/75">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-black/20"
              />
              Active rotation configuration for {academicYear}
            </label>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                disabled={previewLoading}
                onClick={handlePreview}
                className="inline-flex items-center gap-2 rounded-xl border border-black/[0.1] bg-white px-4 py-2.5 text-xs font-semibold text-black transition hover:bg-black/[0.04] disabled:opacity-50 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-white"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                {previewLoading ? "Calculating..." : "Preview Rotation"}
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-black px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-black/85 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-white/90"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {saving ? "Saving..." : "Save Configuration"}
              </button>
            </div>
          </form>
        )}

        {existingActive && (
          <div className="mt-5 rounded-xl border border-black/[0.06] bg-black/[0.02] p-3.5 text-xs dark:border-white/[0.07] dark:bg-white/[0.03]">
            <p className="font-semibold text-black dark:text-white">
              Current Saved Configuration ({existingActive.academicYear})
            </p>
            <p className="mt-1 text-black/60 dark:text-white/60">
              Start: {existingActive.startingDate} · Day Order {existingActive.startingDayOrder} ·{" "}
              {existingActive.isActive ? "Active" : "Inactive"}
            </p>
          </div>
        )}
      </section>

      {/* Backend Rotation Preview */}
      <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619]">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-black/40 dark:text-white/40">
              Authoritative Backend Preview
            </p>
            <h3 className="mt-1 text-lg font-bold text-black dark:text-white">
              14-Day Rotation Sequence
            </h3>
          </div>
          <button
            type="button"
            onClick={handlePreview}
            disabled={previewLoading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.08] px-3 py-1.5 text-xs font-semibold text-black/70 hover:bg-black/[0.04] dark:border-white/[0.08] dark:text-white/70"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${previewLoading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        <DayOrderPreview
          preview={preview}
          loading={previewLoading}
          error={previewError}
        />
      </section>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-black/[0.08] bg-white p-6 shadow-2xl dark:border-white/[0.08] dark:bg-[#151619]">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h4 className="text-base font-bold text-black dark:text-white">
                  Replace Active Day-Order Configuration?
                </h4>
                <p className="mt-1.5 text-xs leading-5 text-black/60 dark:text-white/60">
                  Saving this configuration will immediately recalculate day orders across all student, faculty, and HOD dashboards starting from{" "}
                  <strong>{startingDate}</strong> at <strong>Day Order {startingDayOrder}</strong>.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowConfirmModal(false)}
                className="rounded-xl border border-black/[0.1] px-4 py-2 text-xs font-semibold text-black/70 hover:bg-black/[0.04] dark:border-white/[0.1] dark:text-white/70"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={executeSave}
                className="rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white hover:bg-black/85 disabled:opacity-50 dark:bg-white dark:text-black"
              >
                {saving ? "Saving..." : "Confirm & Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

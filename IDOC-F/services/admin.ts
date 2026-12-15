import { apiClient } from "@/lib/apiClient";
import { notifyCalendarUpdated } from "@/services/academicCalendar";
import type {
  AdminDashboardStats,
  CalendarDayStatus,
  DayOrderPreviewItem,
  DayOrderSettingsRecord,
} from "@/types/academic";

export interface SaveCalendarEntryInput {
  date: string;
  status: CalendarDayStatus;
  academicYear?: string;
  eventName?: string;
  holidayName?: string;
  reason?: string;
  description?: string;
  category?: string;
  title?: string;
}

export interface SaveDayOrderSettingsInput {
  academicYear: string;
  startingDate: string;
  startingDayOrder: number;
  totalDayOrders?: number;
  isActive?: boolean;
  deactivateOthers?: boolean;
}

export const adminAcademicService = {
  async getDashboardStats(academicYear?: string): Promise<AdminDashboardStats> {
    const qs = academicYear ? `?academicYear=${encodeURIComponent(academicYear)}` : "";
    return apiClient(`/api/academic/admin/stats${qs}`, { method: "GET" });
  },

  async getDayOrderSettings(academicYear?: string): Promise<{
    settings: DayOrderSettingsRecord | null;
    allSettings: DayOrderSettingsRecord[];
  }> {
    const qs = academicYear ? `?academicYear=${encodeURIComponent(academicYear)}` : "";
    const res = await apiClient(`/api/academic/day-order-settings${qs}`, { method: "GET" });
    return {
      settings: res.settings || null,
      allSettings: res.allSettings || [],
    };
  },

  async saveDayOrderSettings(input: SaveDayOrderSettingsInput) {
    const res = await apiClient("/api/academic/day-order-settings", {
      method: "POST",
      body: JSON.stringify(input),
    });
    notifyCalendarUpdated();
    return res;
  },

  async getDayOrderPreview(params: {
    academicYear?: string;
    startingDate?: string;
    startingDayOrder?: number;
    totalDayOrders?: number;
    days?: number;
  }): Promise<{
    academicYear: string;
    preview: DayOrderPreviewItem[];
    settings: DayOrderSettingsRecord | null;
  }> {
    const qs = new URLSearchParams();
    if (params.academicYear) qs.set("academicYear", params.academicYear);
    if (params.startingDate) qs.set("startingDate", params.startingDate);
    if (params.startingDayOrder) qs.set("startingDayOrder", String(params.startingDayOrder));
    if (params.totalDayOrders) qs.set("totalDayOrders", String(params.totalDayOrders));
    if (params.days) qs.set("days", String(params.days));
    return apiClient(`/api/academic/day-order-preview?${qs.toString()}`, {
      method: "GET",
    });
  },

  async createCalendarEntry(input: SaveCalendarEntryInput) {
    const res = await apiClient("/api/academic/calendar/entries", {
      method: "POST",
      body: JSON.stringify(input),
    });
    notifyCalendarUpdated();
    return res;
  },

  async updateCalendarEntry(id: string, input: Partial<SaveCalendarEntryInput>) {
    const res = await apiClient(`/api/academic/calendar/entries/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(input),
    });
    notifyCalendarUpdated();
    return res;
  },

  async deleteCalendarEntry(id: string) {
    const res = await apiClient(`/api/academic/calendar/entries/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    notifyCalendarUpdated();
    return res;
  },

  async saveWorkingWeekdays(input: {
    academicYear: string;
    workingWeekdays: number[];
    semesterStart?: string;
    semesterEnd?: string;
  }) {
    const res = await apiClient("/api/academic/calendar/working-weekdays", {
      method: "PUT",
      body: JSON.stringify(input),
    });
    notifyCalendarUpdated();
    return res;
  },

  async listAnnouncements() {
    return apiClient("/api/academic/announcements", { method: "GET" });
  },

  async createAnnouncement(input: {
    departmentId?: string | null;
    title: string;
    message?: string;
    section?: string | null;
  }) {
    return apiClient("/api/academic/announcements", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
};

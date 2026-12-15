import { apiClient } from "@/lib/apiClient";
import type {
  ClassRef,
  CourseRef,
  ProfileChangeRequestItem,
  SessionUser,
  SubjectRef,
} from "@/types/onboarding";

export const adminUsersService = {
  async getReferenceOptions(): Promise<{
    courses: CourseRef[];
    classes: ClassRef[];
    subjects: SubjectRef[];
  }> {
    return apiClient("/api/admin/reference-options", { method: "GET" });
  },

  async listUsers(params?: {
    role?: string;
    onboardingStatus?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    users: SessionUser[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const qs = new URLSearchParams();
    if (params?.role) qs.set("role", params.role);
    if (params?.onboardingStatus) qs.set("onboardingStatus", params.onboardingStatus);
    if (params?.search) qs.set("search", params.search);
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : "";
    return apiClient(`/api/admin/users${query}`, { method: "GET" });
  },

  async getPendingApprovals(): Promise<{
    pendingStudents: Array<Record<string, unknown>>;
    pendingFaculty: Array<Record<string, unknown>>;
    pendingHods: Array<Record<string, unknown>>;
    pendingChangeRequests: ProfileChangeRequestItem[];
  }> {
    return apiClient("/api/admin/users/pending", { method: "GET" });
  },

  async getUserDetails(userId: string) {
    return apiClient(`/api/admin/users/${encodeURIComponent(userId)}`, { method: "GET" });
  },

  async updateAcademicAssignment(userId: string, payload: Record<string, unknown>) {
    return apiClient(`/api/admin/users/${encodeURIComponent(userId)}/academic-assignment`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  async approveUser(userId: string, payload: Record<string, unknown> = {}) {
    return apiClient(`/api/admin/users/${encodeURIComponent(userId)}/approve`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async rejectUser(userId: string, reason: string) {
    return apiClient(`/api/admin/users/${encodeURIComponent(userId)}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  },

  async toggleUserStatus(userId: string, isActive?: boolean) {
    return apiClient(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
      method: "PATCH",
      body: JSON.stringify(isActive !== undefined ? { isActive } : {}),
    });
  },

  async listChangeRequests(status?: string): Promise<ProfileChangeRequestItem[]> {
    const qs = status ? `?status=${encodeURIComponent(status)}` : "";
    const res = await apiClient(`/api/admin/change-requests${qs}`, { method: "GET" });
    return res.changeRequests || [];
  },

  async approveChangeRequest(requestId: string, reviewNote?: string) {
    return apiClient(`/api/admin/change-requests/${encodeURIComponent(requestId)}/approve`, {
      method: "POST",
      body: JSON.stringify({ reviewNote }),
    });
  },

  async rejectChangeRequest(requestId: string, reviewNote: string) {
    return apiClient(`/api/admin/change-requests/${encodeURIComponent(requestId)}/reject`, {
      method: "POST",
      body: JSON.stringify({ reviewNote }),
    });
  },
};

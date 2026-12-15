import { apiClient } from "@/lib/apiClient";
import type { ProfileChangeRequestItem, SessionUser } from "@/types/onboarding";

const ROLE_BASE: Record<"student" | "staff" | "hod", string> = {
  student: "/api/student/profile",
  staff: "/api/faculty/profile",
  hod: "/api/hod/profile",
};

export const profileService = {
  async getProfile(role: "student" | "staff" | "hod"): Promise<{
    user: SessionUser;
    profile: Record<string, unknown> | null;
    changeRequests: ProfileChangeRequestItem[];
  }> {
    return apiClient(ROLE_BASE[role], { method: "GET" });
  },

  async updatePersonalProfile(
    role: "student" | "staff" | "hod",
    payload: {
      name?: string;
      phone?: string;
      profileImage?: string;
      designation?: string;
    }
  ): Promise<{ success: boolean; message: string; user: SessionUser }> {
    return apiClient(ROLE_BASE[role], {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  async submitChangeRequest(
    role: "student" | "staff" | "hod",
    payload: Record<string, unknown>
  ): Promise<{
    success: boolean;
    message: string;
    changeRequest: ProfileChangeRequestItem;
  }> {
    return apiClient(`${ROLE_BASE[role]}/change-request`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

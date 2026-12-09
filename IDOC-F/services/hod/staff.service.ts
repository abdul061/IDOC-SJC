import { apiClient } from "@/lib/apiClient";

export interface Staff {
  _id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
}

export interface CreateStaffPayload {
  name: string;
  email: string;
  role: string;
  password?: string;
}

export async function getStaff(): Promise<Staff[]> {
  const data = await apiClient("/api/staff", {
    method: "GET",
  });

  if (!data?.success) {
    throw new Error(data?.message || "Failed to fetch staff");
  }

  return data.staff || data.users || [];
}

export async function createStaff(payload: CreateStaffPayload) {
  const data = await apiClient("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      ...payload,
      role: "STAFF",
    }),
  });

  if (!data?.success) {
    throw new Error(data?.message || "Failed to create staff");
  }

  return data;
}

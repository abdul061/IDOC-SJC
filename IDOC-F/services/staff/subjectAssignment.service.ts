import { apiClient } from "@/lib/apiClient";

export interface AssignedSubject {
  _id: string;
  name: string;
  code: string;
  description?: string;

  class?: {
    _id: string;
    name: string;
    year: number;
    semester: number;
    academicYear: string;
  };

  semester: number;
  year: number;
  isActive: boolean;
}

export interface StaffAssignment {
  _id: string;

  subject: AssignedSubject;

  staff: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };

  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function getMyAssignments(): Promise<StaffAssignment[]> {
  const data = await apiClient("/api/subject-assignments/my", {
    method: "GET",
    cache: "no-store",
  });

  if (!data?.success) {
    throw new Error(data?.message || "Failed to fetch assignments");
  }

  return data.assignments || [];
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000";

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
  const token = localStorage.getItem("accessToken");

  const response = await fetch(
    `${API_URL}/api/subject-assignments/my`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to fetch assignments"
    );
  }

  return data.assignments || [];
}
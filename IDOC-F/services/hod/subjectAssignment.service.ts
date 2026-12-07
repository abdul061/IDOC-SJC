export interface SubjectAssignment {
  _id: string;

  subject: {
    _id: string;
    name: string;
    code: string;
    semester: number;
    year: number;
  };

  staff: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };

  isActive: boolean;
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000";

const getAuthHeaders = () => {
  const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export async function getAssignments(): Promise<
  SubjectAssignment[]
> {
  const response = await fetch(
    `${API_URL}/api/subject-assignments`,
    {
      headers: {
        ...getAuthHeaders(),
      },
      credentials: "include",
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

export async function createAssignment(
  subjectId: string,
  staffId: string
) {
  const response = await fetch(
    `${API_URL}/api/subject-assignments`,
    {
      method: "POST",

      headers: {
        ...getAuthHeaders(),
      },

      credentials: "include",

      body: JSON.stringify({
        subjectId,
        staffId,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to create assignment"
    );
  }

  return data;
}

export async function deleteAssignment(
  assignmentId: string
) {
  const response = await fetch(
    `${API_URL}/api/subject-assignments/${assignmentId}`,
    {
      method: "DELETE",

      headers: {
        ...getAuthHeaders(),
      },

      credentials: "include",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to remove assignment"
    );
  }

  return data;
}
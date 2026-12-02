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

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export async function getStaff(): Promise<Staff[]> {
  const response = await fetch(
    `${API_URL}/api/staff/`,
    {
      method: "GET",
      credentials: "include",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to fetch staff"
    );
  }

  return data.staff || data.users || data;
}

export async function createStaff(
  payload: CreateStaffPayload
) {
  const response = await fetch(
    `${API_URL}/api/auth/register`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        ...payload,
        role: "STAFF",
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || "Failed to create staff"
    );
  }

  return data;
}
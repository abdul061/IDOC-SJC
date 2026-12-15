import { apiClient } from "@/lib/apiClient";

/**
 * Decode the JWT access token from localStorage and return the user's role.
 * Returns null if no token or the token is malformed.
 */
export function getUserRole(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const token = localStorage.getItem("accessToken");

  if (!token) {
    return null;
  }

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload.role ?? null;
  } catch {
    return null;
  }
}

/**
 * Decode the JWT access token and return the full payload (id, role, etc.).
 */
export function getUserPayload(): { id?: string; role?: string } | null {
  if (typeof window === "undefined") {
    return null;
  }

  const token = localStorage.getItem("accessToken");

  if (!token) {
    return null;
  }

  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return {
      id: payload.id ?? undefined,
      role: payload.role ?? undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Check if the current user has one of the allowed roles.
 */
export function hasRole(allowedRoles: string[]): boolean {
  const role = getUserRole();
  return role !== null && allowedRoles.includes(role);
}

/**
 * Log the user out: call the logout API, clear the access token, and redirect.
 */
export async function logout(redirectTo?: string): Promise<void> {
  if (typeof window === "undefined") {
    return;
  }

  const currentRole = getUserRole();
  const isAdminPath = window.location.pathname.startsWith("/admin");

  try {
    await apiClient("/api/auth/logout", {
      method: "POST",
    });
  } catch {
    // Ignore logout API errors - always clear local state
  }

  localStorage.removeItem("accessToken");
  window.location.href = redirectTo || (currentRole === "admin" || isAdminPath ? "/admin/login" : "/login");
}

export const ROLE_DASHBOARD: Record<string, string> = {
  student: "/student",
  staff: "/staff",
  hod: "/hod",
  admin: "/admin/dashboard",
};

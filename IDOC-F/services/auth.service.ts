import { apiClient } from "@/lib/apiClient";

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  accessToken: string;
  user: User;
}

export async function loginUser(
  email: string,
  password: string
): Promise<LoginResponse> {
  return apiClient("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
    }),
  });
}

export async function getCurrentUser() {
  return apiClient("/api/auth/me");
}

export async function logoutUser() {
  return apiClient("/api/auth/logout", {
    method: "POST",
  });
}
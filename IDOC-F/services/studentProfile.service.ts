import { apiClient } from "@/lib/apiClient";

export interface StudentClass {
  _id: string;
  name: string;
  code: string;
}

export interface StudentProfile {
  _id: string;
  student: string;
  class: StudentClass;
  year: number;
  semester: number;
  createdAt?: string;
  updatedAt?: string;
}

interface StudentProfileResponse {
  success: boolean;
  profile: StudentProfile;
  message?: string;
}

export async function getStudentProfile(): Promise<StudentProfile> {
  const data: StudentProfileResponse = await apiClient(
    "/api/student/profile"
  );

  return data.profile;
}
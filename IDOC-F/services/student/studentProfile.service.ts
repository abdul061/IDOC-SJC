import { apiClient } from "@/lib/apiClient";

export interface StudentClass {
  _id: string;
  name: string;

  // Keep these optional until we see
  // your actual Class schema.
  course?: string;
}
export interface StudentSubject {
  _id: string;
  name: string;
  code: string;
  class: {
    _id: string;
    name: string;
    code?: string;
  };
  year: number;
  semester: number;
  isActive: boolean;
}
export interface StudentProfile {
  _id: string;
  student: string;
  class:
    | StudentClass
    | string;
  year: number;
  semester: number;
}
export async function getStudentSubjects() {
  const response = await apiClient(
    "/api/student/subjects",
    {
      method: "GET",
    }
  );

  console.log(
    "STUDENT SUBJECT API RESPONSE:",
    response
  );

  return response.subjects;
}
export interface StudentProfileResponse {
  success: boolean;
  profile: StudentProfile | null;
}

export interface StudentClassesResponse {
  success: boolean;
  classes: StudentClass[];
}

export async function getMyStudentProfile() {
  return apiClient(
    "/api/student/profile",
    {
      method: "GET",
    }
  ) as Promise<StudentProfileResponse>;
}

export async function getStudentClasses() {
  return apiClient(
    "/api/classes",
    {
      method: "GET",
    }
  ) as Promise<StudentClassesResponse>;
}

export async function saveStudentProfile(data: {
  classId: string;
  year: number;
  semester: number;
}) {
  return apiClient("/api/student/profile", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      class: data.classId,
      year: data.year,
      semester: data.semester,
    }),
  });
}
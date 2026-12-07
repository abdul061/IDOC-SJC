import { apiClient } from "@/lib/apiClient";

export interface CourseReference {
  _id: string;
  name: string;
  code: string;
}

export interface Subject {
  _id: string;
  name: string;
  code: string;
  course: CourseReference;
  class: {
    _id: string;
    name: string;
    year: number;
    semester: number;
    academicYear: string;
  };
  year: number;
  semester: number;
  credits: number;
}

interface SubjectsResponse {
  success: boolean;
  subjects: Subject[];
  message?: string;
}

export async function getSubjects(): Promise<Subject[]> {
  const data: SubjectsResponse = await apiClient(
    "/api/subjects"
  );

  return data.subjects;
}

export async function createSubject(payload: {
  name: string;
  code: string;
  course: CourseReference | string;
  class: string;
  year: number;
  semester: number;
  credits: number;
}): Promise<Subject> {
  const data = await apiClient("/api/subjects", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return data.subject;
}

export async function deleteSubject(
  id: string
): Promise<void> {
  await apiClient(`/api/subjects/${id}`, {
    method: "DELETE",
  });
}

export async function updateSubject(
  id: string,
  payload: Partial<{ name: string; code: string; year: number; semester: number; credits: number }>
): Promise<Subject> {
  const data = await apiClient(`/api/subjects/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

  return data.subject;
}
import { apiClient } from "@/lib/apiClient";

export interface Subject {
  _id: string;
  name: string;
  code: string;
  class: string;
  year: number;
  semester: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface SubjectResponse {
  success: boolean;
  subjects: Subject[];
  message?: string;
}

export async function getSubjects(): Promise<Subject[]> {
  const data: SubjectResponse = await apiClient("/api/subjects");

  return data.subjects;
}
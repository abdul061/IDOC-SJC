import { apiClient } from "@/lib/apiClient";

export interface CourseReference {
  _id: string;
  name: string;
  code: string;
}

export interface Class {
  _id: string;
  name: string;
  course: CourseReference;
  year: number;
  semester: number;
  section: string;
  academicYear: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}
interface ClassesResponse {
  success: boolean;
  classes: Class[];
  message?: string;
}

export async function getClasses(): Promise<Class[]> {
  const data: ClassesResponse = await apiClient(
    "/api/classes"
  );

  return data.classes;
}


export async function getClassById(
  classId: string
): Promise<Class> {
  const data = await apiClient(
    `/api/classes/${classId}`
  );

  return data.class;
}
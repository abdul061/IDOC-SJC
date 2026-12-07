import { apiClient } from "@/lib/apiClient";

export interface CourseReference {
  _id: string;
  name: string;
  code: string;
}

export interface HodClass {
  _id: string;
  name: string;
  course: CourseReference;
  year: number;
  semester: number;
  academicYear: string;
  section?: string;
  strength?: number;
  mentor?: string;
}

export interface CreateHodClassData {
  name: string;
  course: string;
  year: number;
  semester: number;
  academicYear: string;
  section?: string;
  strength?: number;
  mentor?: string;
}

interface CreateClassResponse {
  success: boolean;
  message?: string;
  class: HodClass;
}

interface GetClassesResponse {
  success: boolean;
  classes: HodClass[];
}

export async function createClass(
  classData: CreateHodClassData
): Promise<HodClass> {
  const data = (await apiClient("/api/classes", {
    method: "POST",
    body: JSON.stringify(classData),
  })) as CreateClassResponse;

  return data.class;
}

export async function getHodClasses(): Promise<HodClass[]> {
  const data = (await apiClient(
    "/api/classes?includeOld=true"
  )) as GetClassesResponse;

  return data.classes;
}

export async function deleteClass(id: string): Promise<void> {
  await apiClient(`/api/classes/${id}`, {
    method: "DELETE",
  });
}

export async function updateClass(
  id: string,
  payload: Partial<HodClass>
): Promise<HodClass> {
  const data = (await apiClient(`/api/classes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  })) as CreateClassResponse;

  return data.class;
}
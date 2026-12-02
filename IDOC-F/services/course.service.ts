import { apiClient } from "@/lib/apiClient";

export interface Course {
  _id: string;
  name: string;
  code?: string;
  description?: string;
}

export async function getCourses(): Promise<Course[]> {
  const data = await apiClient("/api/courses");

  return data.courses;
}

export async function getCourseById(
  courseId: string
): Promise<Course> {
  const data = await apiClient(
    `/api/courses/${courseId}`
  );

  return data.course;
}
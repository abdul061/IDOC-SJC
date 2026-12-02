import { apiClient } from "@/lib/apiClient";

export interface Course {
  _id: string;
  name: string;
  code: string;
  description: string;
  durationYears: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface CoursesResponse {
  success: boolean;
  courses: Course[];
}

interface CourseResponse {
  success: boolean;
  course: Course;
  message?: string;
}

export async function getCourses(): Promise<Course[]> {
  const data: CoursesResponse = await apiClient(
    "/api/courses"
  );

  return data.courses;
}

export async function createCourse(course: {
  name: string;
  code: string;
  description?: string;
  durationYears: number;
}): Promise<Course> {
  const data: CourseResponse = await apiClient(
    "/api/courses",
    {
      method: "POST",
      body: JSON.stringify(course),
    }
  );

  return data.course;
}

export async function getCourseById(
  courseId: string
): Promise<Course> {
  const data: CourseResponse = await apiClient(
    `/api/courses/${courseId}`
  );

  return data.course;
}
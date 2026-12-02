import { apiClient } from "@/lib/apiClient";

export interface DashboardCourse {
  courseId: string;
  name: string;
  description?: string;
  progress: number;
  completedTopics: number;
  totalTopics: number;
  shortTopics: string[];
  next: string;
}

export interface StudentDashboard {
  semester: string;
  overallProgress: number;
  courses: DashboardCourse[];
}

export async function getStudentDashboard(): Promise<StudentDashboard> {
  const data = await apiClient("/api/student/dashboard");

  return data.dashboard;
}
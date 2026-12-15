import { apiClient } from "@/lib/apiClient";
import type {
  ClassRef,
  CourseRef,
  SessionUser,
  SubjectRef,
} from "@/types/onboarding";

export const onboardingService = {
  async getSessionMe(): Promise<SessionUser> {
    const res = await apiClient("/api/auth/me", { method: "GET" });
    return res.user;
  },

  async updatePersonalAccount(payload: {
    name?: string;
    phone?: string;
    profileImage?: string;
  }): Promise<SessionUser> {
    const res = await apiClient("/api/auth/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return res.user;
  },

  async getStudentOptions(): Promise<{
    courses: CourseRef[];
    classes: ClassRef[];
  }> {
    return apiClient("/api/onboarding/student/options", { method: "GET" });
  },

  async completeStudentOnboarding(payload: {
    name?: string;
    phone?: string;
    profileImage?: string;
    rollNumber: string;
    courseId: string;
    academicYear: string;
    classId: string;
  }): Promise<{
    success: boolean;
    enrollmentStatus: string;
    message: string;
    user: SessionUser;
  }> {
    return apiClient("/api/onboarding/student/complete", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async getFacultyOptions(): Promise<{
    departments: CourseRef[];
    classes: ClassRef[];
    subjects: SubjectRef[];
  }> {
    return apiClient("/api/onboarding/faculty/options", { method: "GET" });
  },

  async completeFacultyOnboarding(payload: {
    name?: string;
    phone?: string;
    profileImage?: string;
    employeeId: string;
    departmentId: string;
    designation: string;
    requestedSubjectIds?: string[];
    requestedClassIds?: string[];
  }): Promise<{
    success: boolean;
    facultyStatus: string;
    message: string;
    user: SessionUser;
  }> {
    return apiClient("/api/onboarding/faculty/complete", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async getHodOptions(): Promise<{
    departments: CourseRef[];
  }> {
    return apiClient("/api/onboarding/hod/options", { method: "GET" });
  },

  async completeHodOnboarding(payload: {
    name?: string;
    phone?: string;
    profileImage?: string;
    employeeId: string;
    departmentId: string;
    designation: string;
  }): Promise<{
    success: boolean;
    departmentAssignmentStatus: string;
    message: string;
    user: SessionUser;
  }> {
    return apiClient("/api/onboarding/hod/complete", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};

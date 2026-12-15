export type OnboardingStatus = "INCOMPLETE" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED";

export interface CourseRef {
  _id: string;
  name: string;
  code: string;
  description?: string;
  durationYears?: number;
}

export interface ClassRef {
  _id: string;
  name: string;
  code?: string;
  course: string | CourseRef;
  year: number;
  semester: number;
  section?: string | null;
  academicYear: string;
}

export interface SubjectRef {
  _id: string;
  name: string;
  code: string;
  year?: number;
  semester?: number;
  class?: string | ClassRef;
}

export interface StudentProfileData {
  _id?: string;
  rollNumber?: string | null;
  course?: CourseRef | null;
  department?: CourseRef | null;
  class?: ClassRef | null;
  section?: string | null;
  academicYear?: string;
  admissionYear?: number | null;
  year?: number;
  semester?: number;
  enrollmentStatus?: OnboardingStatus;
  rejectionReason?: string;
  updatedAt?: string;
  createdAt?: string;
}

export interface FacultyProfileData {
  _id?: string;
  employeeId?: string | null;
  department?: CourseRef | null;
  designation?: string;
  facultyStatus?: OnboardingStatus;
  assignedDepartments?: CourseRef[];
  assignedSubjects?: SubjectRef[];
  assignedClasses?: ClassRef[];
  requestedSubjects?: SubjectRef[];
  requestedClasses?: ClassRef[];
  rejectionReason?: string;
  updatedAt?: string;
  createdAt?: string;
}

export interface HodProfileData {
  _id?: string;
  employeeId?: string | null;
  department?: CourseRef | null;
  designation?: string;
  departmentAssignmentStatus?: OnboardingStatus;
  assignedDepartments?: CourseRef[];
  rejectionReason?: string;
  updatedAt?: string;
  createdAt?: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  profileImage?: string;
  role: "student" | "staff" | "hod" | "admin";
  isActive: boolean;
  profileCompleted: boolean;
  onboardingStatus: OnboardingStatus;
  academicAssignmentStatus: OnboardingStatus;
  workflowState?: "INCOMPLETE" | "ACTIVE" | "CHANGE_REQUEST_PENDING" | "PENDING_APPROVAL" | "REJECTED";
  pendingChangeRequestCount?: number;
  rejectionReason?: string;
  dashboardRoute: string;
  redirectTo: string;
  lastLogin?: string | null;
  profile?: StudentProfileData | FacultyProfileData | HodProfileData | null;
}

export interface ProfileChangeRequestItem {
  _id: string;
  user: string | { _id: string; name: string; email: string; role: string };
  role: "student" | "staff" | "hod";
  requestType: string;
  currentSnapshot: Record<string, string | null | undefined>;
  requestedChanges: Record<string, unknown>;
  reason?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNote?: string;
  reviewedAt?: string | null;
  createdAt: string;
}

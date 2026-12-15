"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Edit3,
  Loader2,
  Search,
  ShieldAlert,
  UserCheck,
  UserCog,
  UserX,
  Users,
  X,
  XCircle,
} from "lucide-react";
import AdminShell from "@/components/academic/AdminShell";
import { adminUsersService } from "@/services/adminUsers";
import type {
  ClassRef,
  CourseRef,
  FacultyProfileData,
  HodProfileData,
  OnboardingStatus,
  ProfileChangeRequestItem,
  SessionUser,
  StudentProfileData,
  SubjectRef,
} from "@/types/onboarding";

interface PendingStudentItem {
  _id: string;
  student: { _id: string; name: string; email: string; phone?: string; createdAt?: string };
  rollNumber?: string;
  course?: CourseRef | null;
  class?: ClassRef | null;
  academicYear?: string;
  updatedAt?: string;
}

interface PendingFacultyItem {
  _id: string;
  faculty: { _id: string; name: string; email: string; phone?: string; createdAt?: string };
  employeeId?: string;
  department?: CourseRef | null;
  designation?: string;
  requestedSubjects?: SubjectRef[];
  updatedAt?: string;
}

interface PendingHodItem {
  _id: string;
  hod: { _id: string; name: string; email: string; phone?: string; createdAt?: string };
  employeeId?: string;
  department?: CourseRef | null;
  designation?: string;
  updatedAt?: string;
}

const STATUS_BADGE: Record<OnboardingStatus, string> = {
  APPROVED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  PENDING_APPROVAL: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  INCOMPLETE: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30",
  REJECTED: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
};

function idOf(ref: string | { _id: string } | null | undefined): string {
  if (!ref) return "";
  return typeof ref === "string" ? ref : ref._id || "";
}

export default function AdminUsersPage() {
  const [activeTab, setActiveTab] = useState<"pending" | "directory">("pending");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [courses, setCourses] = useState<CourseRef[]>([]);
  const [classes, setClasses] = useState<ClassRef[]>([]);
  const [subjects, setSubjects] = useState<SubjectRef[]>([]);

  const [pendingStudents, setPendingStudents] = useState<PendingStudentItem[]>([]);
  const [pendingFaculty, setPendingFaculty] = useState<PendingFacultyItem[]>([]);
  const [pendingHods, setPendingHods] = useState<PendingHodItem[]>([]);
  const [pendingChangeRequests, setPendingChangeRequests] = useState<ProfileChangeRequestItem[]>([]);
  const [reviewedRequests, setReviewedRequests] = useState<ProfileChangeRequestItem[]>([]);

  const [users, setUsers] = useState<SessionUser[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  // Assignment / Approve edit modal state
  const [editingUser, setEditingUser] = useState<SessionUser | null>(null);
  const [editMode, setEditMode] = useState<"edit" | "approve">("edit");
  const [formRollNumber, setFormRollNumber] = useState("");
  const [formEmployeeId, setFormEmployeeId] = useState("");
  const [formCourseId, setFormCourseId] = useState("");
  const [formAcademicYear, setFormAcademicYear] = useState("");
  const [formClassId, setFormClassId] = useState("");
  const [formDesignation, setFormDesignation] = useState("");
  const [formSubjectIds, setFormSubjectIds] = useState<string[]>([]);
  const [formStatus, setFormStatus] = useState<OnboardingStatus>("APPROVED");

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState<{
    kind: "user" | "change-request";
    id: string;
    label: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [refRes, pendingRes, usersRes, allReqs] = await Promise.all([
        adminUsersService.getReferenceOptions(),
        adminUsersService.getPendingApprovals(),
        adminUsersService.listUsers({
          role: roleFilter || undefined,
          onboardingStatus: statusFilter || undefined,
          search: searchQuery.trim() || undefined,
          page,
          limit: 20,
        }),
        adminUsersService.listChangeRequests().catch(() => []),
      ]);

      setCourses(refRes.courses || []);
      setClasses(refRes.classes || []);
      setSubjects(refRes.subjects || []);
      setPendingStudents((pendingRes.pendingStudents || []) as unknown as PendingStudentItem[]);
      setPendingFaculty((pendingRes.pendingFaculty || []) as unknown as PendingFacultyItem[]);
      setPendingHods((pendingRes.pendingHods || []) as unknown as PendingHodItem[]);
      setPendingChangeRequests(pendingRes.pendingChangeRequests || []);
      setReviewedRequests((allReqs || []).filter((r) => r.status !== "PENDING").slice(0, 15));
      setUsers(usersRes.users || []);
      setPagination(usersRes.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load user management data",
      });
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, searchQuery, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAll]);

  const filteredClassesForForm = useMemo(() => {
    return classes.filter((c) => {
      if (formCourseId && idOf(c.course) !== formCourseId) return false;
      if (formAcademicYear && c.academicYear !== formAcademicYear) return false;
      return true;
    });
  }, [classes, formAcademicYear, formCourseId]);

  const availableYearsForCourse = useMemo(() => {
    if (!formCourseId) return [];
    return Array.from(
      new Set(
        classes
          .filter((c) => idOf(c.course) === formCourseId)
          .map((c) => c.academicYear)
          .filter(Boolean)
      )
    );
  }, [classes, formCourseId]);

  const filteredSubjectsForDept = useMemo(() => {
    if (!formCourseId) return subjects;
    const deptClassIds = new Set(
      classes.filter((c) => idOf(c.course) === formCourseId).map((c) => c._id)
    );
    return subjects.filter((s) => !s.class || deptClassIds.has(idOf(s.class)));
  }, [classes, formCourseId, subjects]);

  const openAssignmentModal = (user: SessionUser, mode: "edit" | "approve") => {
    setEditingUser(user);
    setEditMode(mode);
    setFormStatus(mode === "approve" ? "APPROVED" : user.onboardingStatus || "APPROVED");

    if (user.role === "student") {
      const p = (user.profile || {}) as StudentProfileData;
      setFormRollNumber(p.rollNumber || "");
      setFormCourseId(idOf(p.course));
      setFormAcademicYear(p.academicYear || p.class?.academicYear || "");
      setFormClassId(idOf(p.class));
      setFormEmployeeId("");
      setFormDesignation("");
      setFormSubjectIds([]);
    } else if (user.role === "staff") {
      const p = (user.profile || {}) as FacultyProfileData;
      setFormEmployeeId(p.employeeId || "");
      setFormCourseId(idOf(p.department));
      setFormDesignation(p.designation || "Faculty");
      const assigned = (p.assignedSubjects || []).map((s) => s._id);
      const requested = (p.requestedSubjects || []).map((s) => s._id);
      setFormSubjectIds(assigned.length ? assigned : requested);
      setFormRollNumber("");
      setFormAcademicYear("");
      setFormClassId("");
    } else if (user.role === "hod") {
      const p = (user.profile || {}) as HodProfileData;
      setFormEmployeeId(p.employeeId || "");
      setFormCourseId(idOf(p.department));
      setFormDesignation(p.designation || "Head of Department");
      setFormRollNumber("");
      setFormAcademicYear("");
      setFormClassId("");
      setFormSubjectIds([]);
    }
  };

  const openModalForPendingId = async (userId: string, mode: "edit" | "approve") => {
    setBusyActionId(userId);
    try {
      const detail = await adminUsersService.getUserDetails(userId);
      if (detail?.user) {
        openAssignmentModal(detail.user as SessionUser, mode);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load user record",
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const handleSaveAssignmentModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setBusyActionId(editingUser.id);
    setFeedback(null);

    try {
      if (editMode === "approve") {
        const payload: Record<string, unknown> = {};
        if (editingUser.role === "student") {
          payload.courseId = formCourseId;
          payload.classId = formClassId;
          payload.academicYear = formAcademicYear;
        } else if (editingUser.role === "staff") {
          payload.departmentId = formCourseId;
          payload.subjectIds = formSubjectIds;
        } else if (editingUser.role === "hod") {
          payload.departmentId = formCourseId;
        }
        await adminUsersService.approveUser(editingUser.id, payload);
        setFeedback({ type: "success", text: `${editingUser.name} has been approved.` });
      } else {
        const payload: Record<string, unknown> = {};
        if (editingUser.role === "student") {
          payload.rollNumber = formRollNumber.trim();
          payload.courseId = formCourseId;
          payload.classId = formClassId;
          payload.academicYear = formAcademicYear;
          payload.enrollmentStatus = formStatus;
        } else if (editingUser.role === "staff") {
          payload.employeeId = formEmployeeId.trim();
          payload.departmentId = formCourseId;
          payload.designation = formDesignation.trim();
          payload.subjectIds = formSubjectIds;
          payload.facultyStatus = formStatus;
        } else if (editingUser.role === "hod") {
          payload.employeeId = formEmployeeId.trim();
          payload.departmentId = formCourseId;
          payload.designation = formDesignation.trim();
          payload.departmentAssignmentStatus = formStatus;
        }
        await adminUsersService.updateAcademicAssignment(editingUser.id, payload);
        setFeedback({ type: "success", text: `Updated academic assignment for ${editingUser.name}.` });
      }
      setEditingUser(null);
      await loadAll();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Operation failed",
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const handleQuickApproveUser = async (userId: string, label: string) => {
    setBusyActionId(userId);
    setFeedback(null);
    try {
      await adminUsersService.approveUser(userId, {});
      setFeedback({ type: "success", text: `Approved ${label}.` });
      await loadAll();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Approval failed",
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const handleApproveChangeRequest = async (requestId: string) => {
    setBusyActionId(requestId);
    setFeedback(null);
    try {
      await adminUsersService.approveChangeRequest(requestId, "Approved by administrator");
      setFeedback({ type: "success", text: "Academic change request approved and applied." });
      await loadAll();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to approve change request",
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    const reason = rejectReason.trim();
    if (!reason) {
      setFeedback({ type: "error", text: "Please enter a rejection reason." });
      return;
    }

    setBusyActionId(rejectTarget.id);
    setFeedback(null);
    try {
      if (rejectTarget.kind === "user") {
        await adminUsersService.rejectUser(rejectTarget.id, reason);
        setFeedback({ type: "success", text: `Rejected onboarding request for ${rejectTarget.label}.` });
      } else {
        await adminUsersService.rejectChangeRequest(rejectTarget.id, reason);
        setFeedback({ type: "success", text: `Rejected change request from ${rejectTarget.label}.` });
      }
      setRejectTarget(null);
      setRejectReason("");
      await loadAll();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to reject request",
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const handleToggleActive = async (user: SessionUser) => {
    setBusyActionId(user.id);
    setFeedback(null);
    try {
      await adminUsersService.toggleUserStatus(user.id, !user.isActive);
      setFeedback({
        type: "success",
        text: `${user.name} has been ${user.isActive ? "disabled" : "reactivated"}.`,
      });
      await loadAll();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to update account status",
      });
    } finally {
      setBusyActionId(null);
    }
  };

  const totalPending =
    pendingStudents.length + pendingFaculty.length + pendingHods.length + pendingChangeRequests.length;

  const formatTargetSummary = (req: ProfileChangeRequestItem) => {
    const c = req.requestedChanges || {};
    const parts: string[] = [];
    if (c.name) parts.push(`Name: ${String(c.name)}`);
    if (c.phone !== undefined) parts.push(`Phone: ${String(c.phone || "—")}`);
    if (c.profileImage !== undefined) parts.push(`Photo URL updated`);
    if (c.rollNumber) parts.push(`Roll: ${String(c.rollNumber)}`);
    if (c.section) parts.push(`Section: ${String(c.section)}`);
    if (c.academicYear) parts.push(`Year: ${String(c.academicYear)}`);
    if (c.courseId) {
      const course = courses.find((cr) => cr._id === String(c.courseId));
      parts.push(`Course: ${course ? course.name : String(c.courseId)}`);
    }
    if (c.classId) {
      const klass = classes.find((cl) => cl._id === String(c.classId));
      parts.push(`Class: ${klass ? klass.name : String(c.classId)}`);
    }
    if (c.departmentId) {
      const dept = courses.find((cr) => cr._id === String(c.departmentId));
      parts.push(`Department: ${dept ? dept.name : String(c.departmentId)}`);
    }
    if (Array.isArray(c.subjectIds)) {
      parts.push(`${c.subjectIds.length} subject(s)`);
    }
    if (c.designation) parts.push(`Designation: ${String(c.designation)}`);
    return parts.join(" · ") || "Requested update";
  };

  const formatCurrentSummary = (req: ProfileChangeRequestItem) => {
    const s = req.currentSnapshot || {};
    const parts: string[] = [];
    if (s.name) parts.push(`Name: ${s.name}`);
    if (s.rollNumber) parts.push(`Roll: ${s.rollNumber}`);
    if (s.courseName) parts.push(`Course: ${s.courseName}`);
    if (s.className) parts.push(`Class: ${s.className}`);
    if (s.academicYear) parts.push(`AY: ${s.academicYear}`);
    if (s.section) parts.push(`Sec: ${s.section}`);
    if (s.departmentName) parts.push(`Dept: ${s.departmentName}`);
    return parts.join(" · ") || "Current profile";
  };

  const renderUserAcademicCell = (u: SessionUser) => {
    if (u.role === "admin") {
      return <span className="text-xs text-zinc-500 dark:text-zinc-400">System Administrator</span>;
    }
    if (u.role === "student") {
      const p = u.profile as StudentProfileData | null | undefined;
      if (!p) return <span className="text-xs text-amber-600 dark:text-amber-400">Profile missing</span>;
      return (
        <div className="text-xs space-y-0.5">
          <div className="font-medium text-zinc-800 dark:text-zinc-200">
            {p.course?.name || "No course"} · {p.class?.name || "No class"}
          </div>
          <div className="text-zinc-500 dark:text-zinc-400">
            Roll: {p.rollNumber || "—"} · AY {p.academicYear || p.class?.academicYear || "—"}
          </div>
        </div>
      );
    }
    if (u.role === "staff") {
      const p = u.profile as FacultyProfileData | null | undefined;
      if (!p) return <span className="text-xs text-amber-600 dark:text-amber-400">Profile missing</span>;
      return (
        <div className="text-xs space-y-0.5">
          <div className="font-medium text-zinc-800 dark:text-zinc-200">
            {p.department?.name || "No department"} ({p.designation || "Faculty"})
          </div>
          <div className="text-zinc-500 dark:text-zinc-400">
            Emp: {p.employeeId || "—"} · {(p.assignedSubjects || []).length} assigned subject(s)
          </div>
        </div>
      );
    }
    const p = u.profile as HodProfileData | null | undefined;
    if (!p) return <span className="text-xs text-amber-600 dark:text-amber-400">Profile missing</span>;
    return (
      <div className="text-xs space-y-0.5">
        <div className="font-medium text-zinc-800 dark:text-zinc-200">
          {p.department?.name || "No department"} ({p.designation || "HOD"})
        </div>
        <div className="text-zinc-500 dark:text-zinc-400">Emp: {p.employeeId || "—"}</div>
      </div>
    );
  };

  return (
    <AdminShell
      pageTitle="Users, Enrollments & Approvals"
      pageSubtitle="Verify student admissions, faculty teaching scopes, HOD departments, and profile change requests."
      notificationCount={totalPending}
    >
      {feedback && (
        <div
          className={`mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-1 hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-sm">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Pending Student Changes</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {pendingChangeRequests.filter((r) => r.role === "student").length + pendingStudents.length}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-sm">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Pending Faculty & HODs</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {pendingFaculty.length + pendingHods.length}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-sm">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">All Change Requests</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {pendingChangeRequests.length}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-sm">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Registered Accounts</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            {pagination.total}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("pending")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "pending"
              ? "bg-indigo-600 text-white"
              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
          }`}
        >
          <ClipboardList className="h-4 w-4" />
          Pending Approvals ({totalPending})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("directory")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === "directory"
              ? "bg-indigo-600 text-white"
              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
          }`}
        >
          <Users className="h-4 w-4" />
          All Users Directory ({pagination.total})
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-zinc-500">
          <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading academic records...
        </div>
      ) : activeTab === "pending" ? (
        <div className="space-y-6">
          {/* Pending Profile & Academic Change Requests (Student / Faculty / HOD) */}
          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm">
            <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-indigo-500" />
              Pending Profile & Academic Change Requests ({pendingChangeRequests.length})
            </h2>
            {pendingChangeRequests.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No pending profile change requests.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingChangeRequests.map((req) => {
                  const reqUser =
                    typeof req.user === "string"
                      ? { name: "User", email: req.user }
                      : req.user;
                  return (
                    <div
                      key={req._id}
                      className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-4"
                    >
                      <div className="space-y-1 text-sm">
                        <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {reqUser.name}{" "}
                          <span className="font-normal text-xs text-zinc-500">({reqUser.email})</span>{" "}
                          <span className="text-xs font-medium uppercase px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                            {req.role}
                          </span>{" "}
                          <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                            {req.requestType}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                          Current: {formatCurrentSummary(req)}
                        </div>
                        <div className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
                          Requested: {formatTargetSummary(req)}
                        </div>
                        {req.reason && (
                          <div className="text-xs text-zinc-500 dark:text-zinc-400">
                            Reason: {req.reason}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={busyActionId === req._id}
                          onClick={() => handleApproveChangeRequest(req._id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve Change
                        </button>
                        <button
                          type="button"
                          disabled={busyActionId === req._id}
                          onClick={() => {
                            setRejectTarget({
                              kind: "change-request",
                              id: req._id,
                              label: reqUser.name,
                            });
                            setRejectReason("");
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Pending Students (shown only if legacy pending student records exist) */}
          {pendingStudents.length > 0 && (
          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm">
            <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-indigo-500" />
              Legacy Pending Student Verifications ({pendingStudents.length})
            </h2>
              <div className="space-y-3">
                {pendingStudents.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-4"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {item.student.name}{" "}
                        <span className="font-normal text-zinc-500">({item.student.email})</span>
                      </div>
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">
                        Roll: <span className="font-mono font-medium">{item.rollNumber || "—"}</span> · Course:{" "}
                        {item.course?.name || "—"} · Class: {item.class?.name || "—"} · AY{" "}
                        {item.academicYear || item.class?.academicYear || "—"}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyActionId === item.student._id}
                        onClick={() => openModalForPendingId(item.student._id, "approve")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Adjust & Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === item.student._id}
                        onClick={() => handleQuickApproveUser(item.student._id, item.student.name)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === item.student._id}
                        onClick={() => {
                          setRejectTarget({
                            kind: "user",
                            id: item.student._id,
                            label: item.student.name,
                          });
                          setRejectReason("");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
          </section>
          )}

          {/* Pending Faculty */}
          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm">
            <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
              <UserCog className="h-5 w-5 text-indigo-500" />
              Pending Faculty Verifications ({pendingFaculty.length})
            </h2>
            {pendingFaculty.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No pending faculty verification requests.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingFaculty.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-4"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {item.faculty.name}{" "}
                        <span className="font-normal text-zinc-500">({item.faculty.email})</span>
                      </div>
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">
                        Employee ID: <span className="font-mono font-medium">{item.employeeId || "—"}</span> ·
                        Department: {item.department?.name || "—"} · Designation:{" "}
                        {item.designation || "Faculty"}
                      </div>
                      {(item.requestedSubjects || []).length > 0 && (
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                          Requested Subjects:{" "}
                          {(item.requestedSubjects || []).map((s) => `${s.name} (${s.code})`).join(", ")}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyActionId === item.faculty._id}
                        onClick={() => openModalForPendingId(item.faculty._id, "approve")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Assign Subjects & Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === item.faculty._id}
                        onClick={() => handleQuickApproveUser(item.faculty._id, item.faculty.name)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === item.faculty._id}
                        onClick={() => {
                          setRejectTarget({
                            kind: "user",
                            id: item.faculty._id,
                            label: item.faculty.name,
                          });
                          setRejectReason("");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Pending HODs */}
          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm">
            <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-indigo-500" />
              Pending HOD Verifications ({pendingHods.length})
            </h2>
            {pendingHods.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No pending HOD department assignments.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingHods.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 p-4"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {item.hod.name}{" "}
                        <span className="font-normal text-zinc-500">({item.hod.email})</span>
                      </div>
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">
                        Employee ID: <span className="font-mono font-medium">{item.employeeId || "—"}</span> ·
                        Department: {item.department?.name || "—"} · Designation:{" "}
                        {item.designation || "Head of Department"}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyActionId === item.hod._id}
                        onClick={() => openModalForPendingId(item.hod._id, "approve")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Review & Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === item.hod._id}
                        onClick={() => handleQuickApproveUser(item.hod._id, item.hod.name)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyActionId === item.hod._id}
                        onClick={() => {
                          setRejectTarget({
                            kind: "user",
                            id: item.hod._id,
                            label: item.hod.name,
                          });
                          setRejectReason("");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Reviewed Change Request History */}
          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm">
            <h2 className="text-base font-semibold mb-4 flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-zinc-500" />
              Reviewed Change Request History ({reviewedRequests.length})
            </h2>
            {reviewedRequests.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                No reviewed profile change requests yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {reviewedRequests.map((req) => {
                  const reqUser =
                    typeof req.user === "string"
                      ? { name: "User", email: req.user }
                      : req.user;
                  return (
                    <div
                      key={req._id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-zinc-200/70 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-3.5 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="font-semibold text-zinc-800 dark:text-zinc-200">
                          {reqUser.name} · {req.requestType}{" "}
                          <span
                            className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              req.status === "APPROVED"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>
                        <div className="text-zinc-500 dark:text-zinc-400">
                          Requested: {formatTargetSummary(req)}
                        </div>
                        {req.reviewNote && (
                          <div className="text-zinc-500 dark:text-zinc-400">
                            Note: {req.reviewNote}
                          </div>
                        )}
                      </div>
                      <span className="text-zinc-400 shrink-0">
                        {req.reviewedAt ? new Date(req.reviewedAt).toLocaleDateString() : new Date(req.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-sm">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-3 mb-5">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, email, roll number, or employee ID..."
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 pl-9 pr-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              <option value="">All Roles</option>
              <option value="student">Students</option>
              <option value="staff">Faculty</option>
              <option value="hod">HODs</option>
              <option value="admin">Admins</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            >
              <option value="">All Onboarding Statuses</option>
              <option value="INCOMPLETE">Incomplete</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          {/* Table */}
          {users.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
              No accounts match your current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs uppercase text-zinc-500 dark:text-zinc-400">
                    <th className="py-3 pr-4">User</th>
                    <th className="py-3 pr-4">Role</th>
                    <th className="py-3 pr-4">Academic Assignment</th>
                    <th className="py-3 pr-4">Onboarding</th>
                    <th className="py-3 pr-4">Account</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70 text-sm">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30">
                      <td className="py-3 pr-4">
                        <div className="font-medium text-zinc-900 dark:text-zinc-100">{u.name}</div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">{u.email}</div>
                      </td>
                      <td className="py-3 pr-4 uppercase text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                        {u.role === "staff" ? "Faculty" : u.role}
                      </td>
                      <td className="py-3 pr-4">{renderUserAcademicCell(u)}</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            STATUS_BADGE[u.onboardingStatus || "INCOMPLETE"]
                          }`}
                        >
                          {u.onboardingStatus}
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`text-xs font-medium ${
                            u.isActive
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {u.isActive ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {u.role !== "admin" && (
                            <button
                              type="button"
                              onClick={() => openAssignmentModal(u, "edit")}
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                              <Edit3 className="h-3.5 w-3.5" /> Assign
                            </button>
                          )}
                          {u.role !== "admin" && (
                            <button
                              type="button"
                              disabled={busyActionId === u.id}
                              onClick={() => handleToggleActive(u)}
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                              {u.isActive ? (
                                <>
                                  <UserX className="h-3.5 w-3.5 text-rose-500" /> Disable
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5 text-emerald-500" /> Activate
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Assignment / Approve Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  {editMode === "approve" ? "Review & Approve" : "Edit Academic Assignment"}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {editingUser.name} ({editingUser.email}) · Role:{" "}
                  {editingUser.role === "staff" ? "Faculty" : editingUser.role.toUpperCase()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAssignmentModal} className="space-y-4">
              {editingUser.role === "student" && (
                <>
                  {editMode === "edit" && (
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                        Roll Number
                      </label>
                      <input
                        type="text"
                        required
                        value={formRollNumber}
                        onChange={(e) => setFormRollNumber(e.target.value)}
                        className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono uppercase"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      Course / Department
                    </label>
                    <select
                      required
                      value={formCourseId}
                      onChange={(e) => {
                        setFormCourseId(e.target.value);
                        setFormAcademicYear("");
                        setFormClassId("");
                      }}
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                    >
                      <option value="">Select course</option>
                      {courses.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      Academic Year
                    </label>
                    <select
                      value={formAcademicYear}
                      onChange={(e) => {
                        setFormAcademicYear(e.target.value);
                        setFormClassId("");
                      }}
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                    >
                      <option value="">All Academic Years</option>
                      {availableYearsForCourse.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      Class
                    </label>
                    <select
                      required
                      value={formClassId}
                      onChange={(e) => {
                        const chosen = classes.find((cl) => cl._id === e.target.value);
                        setFormClassId(e.target.value);
                        if (chosen?.academicYear && !formAcademicYear) {
                          setFormAcademicYear(chosen.academicYear);
                        }
                      }}
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                    >
                      <option value="">Select class</option>
                      {filteredClassesForForm.map((cl) => (
                        <option key={cl._id} value={cl._id}>
                          {cl.name}
                          {cl.section ? ` (${cl.section})` : ""} — {cl.academicYear}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {(editingUser.role === "staff" || editingUser.role === "hod") && (
                <>
                  {editMode === "edit" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                          Employee ID
                        </label>
                        <input
                          type="text"
                          required
                          value={formEmployeeId}
                          onChange={(e) => setFormEmployeeId(e.target.value)}
                          className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm font-mono uppercase"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                          Designation
                        </label>
                        <input
                          type="text"
                          value={formDesignation}
                          onChange={(e) => setFormDesignation(e.target.value)}
                          className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      Assigned Department (Course)
                    </label>
                    <select
                      required
                      value={formCourseId}
                      onChange={(e) => setFormCourseId(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                    >
                      <option value="">Select department</option>
                      {courses.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {editingUser.role === "staff" && (
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                    Assigned Subjects ({formSubjectIds.length} selected)
                  </label>
                  <div className="max-h-40 overflow-y-auto rounded-xl border border-zinc-300 dark:border-zinc-700 p-2 space-y-1">
                    {filteredSubjectsForDept.length === 0 ? (
                      <p className="text-xs text-zinc-500 p-2">No active subjects found for this department.</p>
                    ) : (
                      filteredSubjectsForDept.map((sub) => {
                        const checked = formSubjectIds.includes(sub._id);
                        return (
                          <label
                            key={sub._id}
                            className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setFormSubjectIds((prev) =>
                                  checked ? prev.filter((id) => id !== sub._id) : [...prev, sub._id]
                                )
                              }
                            />
                            <span className="font-medium">{sub.name}</span>
                            <span className="text-zinc-500 font-mono">({sub.code})</span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {editMode === "edit" && (
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Verification Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as OnboardingStatus)}
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                  >
                    <option value="APPROVED">APPROVED</option>
                    <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
                    <option value="INCOMPLETE">INCOMPLETE</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="rounded-xl border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyActionId === editingUser.id}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {editMode === "approve" ? "Approve & Save" : "Save Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
              Reject Request
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Provide a clear reason so {rejectTarget.label} knows what to correct and resubmit.
            </p>
            <form onSubmit={handleConfirmReject} className="space-y-4">
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason for rejection..."
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-rose-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="rounded-xl border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyActionId === rejectTarget.id}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                >
                  Confirm Reject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  GraduationCap,
  Loader2,
  Mail,
  Phone,
  Save,
  Send,
  UserCircle,
  X,
} from "lucide-react";
import { profileService } from "@/services/profile";
import { onboardingService } from "@/services/onboarding";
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

interface UserProfileViewProps {
  role: "student" | "staff" | "hod";
}

const STATUS_STYLE: Record<OnboardingStatus, string> = {
  APPROVED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  PENDING_APPROVAL: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  INCOMPLETE: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300 border-zinc-500/30",
  REJECTED: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
};

const REQ_STATUS_STYLE: Record<string, string> = {
  APPROVED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  PENDING: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  REJECTED: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
};

function idOf(ref: string | { _id: string } | null | undefined): string {
  if (!ref) return "";
  return typeof ref === "string" ? ref : ref._id || "";
}

export default function UserProfileView({ role }: UserProfileViewProps) {
  const [loading, setLoading] = useState(true);
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [editingPersonal, setEditingPersonal] = useState(false);
  const [showChangeForm, setShowChangeForm] = useState(false);

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [changeRequests, setChangeRequests] = useState<ProfileChangeRequestItem[]>([]);

  // Options for academic change request forms
  const [courses, setCourses] = useState<CourseRef[]>([]);
  const [classes, setClasses] = useState<ClassRef[]>([]);
  const [subjects, setSubjects] = useState<SubjectRef[]>([]);

  // Personal form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [designation, setDesignation] = useState("");

  // Change request form state
  const [requestType, setRequestType] = useState<string>(
    role === "student"
      ? "CLASS_CHANGE"
      : role === "staff"
        ? "SUBJECT_ASSIGNMENT_CHANGE"
        : "DEPARTMENT_CHANGE"
  );
  const [reqCourseId, setReqCourseId] = useState("");
  const [reqAcademicYear, setReqAcademicYear] = useState("");
  const [reqClassId, setReqClassId] = useState("");
  const [reqRollNumber, setReqRollNumber] = useState("");
  const [reqSection, setReqSection] = useState("");
  const [reqName, setReqName] = useState("");
  const [reqPhone, setReqPhone] = useState("");
  const [reqProfileImage, setReqProfileImage] = useState("");
  const [reqSubjectIds, setReqSubjectIds] = useState<string[]>([]);
  const [reqReason, setReqReason] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [profileRes, optsRes] = await Promise.all([
        profileService.getProfile(role),
        role === "student"
          ? onboardingService.getStudentOptions()
          : role === "staff"
            ? onboardingService.getFacultyOptions()
            : onboardingService.getHodOptions(),
      ]);

      const u = profileRes.user;
      setUser(u);
      setChangeRequests(profileRes.changeRequests || []);
      setName(u.name || "");
      setPhone(u.phone || "");
      setProfileImage(u.profileImage || "");

      if (role === "student") {
        const sOpts = optsRes as { courses: CourseRef[]; classes: ClassRef[] };
        setCourses(sOpts.courses || []);
        setClasses(sOpts.classes || []);
        const sp = u.profile as StudentProfileData | null | undefined;
        setReqCourseId(idOf(sp?.course));
        setReqAcademicYear(sp?.academicYear || sp?.class?.academicYear || "");
        setReqClassId(idOf(sp?.class));
        setReqRollNumber(sp?.rollNumber || "");
        setReqSection(sp?.section || sp?.class?.section || "");
        setReqName(u.name || "");
        setReqPhone(u.phone || "");
        setReqProfileImage(u.profileImage || "");
      } else if (role === "staff") {
        const fOpts = optsRes as { departments: CourseRef[]; classes: ClassRef[]; subjects: SubjectRef[] };
        setCourses(fOpts.departments || []);
        setClasses(fOpts.classes || []);
        setSubjects(fOpts.subjects || []);
        const fp = u.profile as FacultyProfileData | null | undefined;
        setDesignation(fp?.designation || "Faculty");
        setReqCourseId(idOf(fp?.department));
        setReqSubjectIds((fp?.assignedSubjects || []).map((s) => s._id));
      } else {
        const hOpts = optsRes as { departments: CourseRef[] };
        setCourses(hOpts.departments || []);
        const hp = u.profile as HodProfileData | null | undefined;
        setDesignation(hp?.designation || "Head of Department");
        setReqCourseId(idOf(hp?.department));
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load profile information",
      });
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const hasPendingChange = useMemo(
    () => changeRequests.some((r) => r.status === "PENDING"),
    [changeRequests]
  );

  const availableYearsForCourse = useMemo(() => {
    if (!reqCourseId) return [];
    return Array.from(
      new Set(
        classes
          .filter((c) => idOf(c.course) === reqCourseId)
          .map((c) => c.academicYear)
          .filter(Boolean)
      )
    );
  }, [classes, reqCourseId]);

  const filteredClasses = useMemo(() => {
    return classes.filter((c) => {
      if (reqCourseId && idOf(c.course) !== reqCourseId) return false;
      if (reqAcademicYear && c.academicYear !== reqAcademicYear) return false;
      return true;
    });
  }, [classes, reqAcademicYear, reqCourseId]);

  const filteredSubjects = useMemo(() => {
    if (!reqCourseId) return subjects;
    const deptClassIds = new Set(
      classes.filter((c) => idOf(c.course) === reqCourseId).map((c) => c._id)
    );
    return subjects.filter((s) => !s.class || deptClassIds.has(idOf(s.class)));
  }, [classes, reqCourseId, subjects]);

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPersonal(true);
    setFeedback(null);
    try {
      const payload: {
        name?: string;
        phone?: string;
        profileImage?: string;
        designation?: string;
      } = {
        name: name.trim(),
        phone: phone.trim(),
        profileImage: profileImage.trim(),
      };
      if (role === "staff" || role === "hod") {
        payload.designation = designation.trim();
      }
      const res = await profileService.updatePersonalProfile(role, payload);
      setUser(res.user);
      setEditingPersonal(false);
      setFeedback({ type: "success", text: "Personal profile updated." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save personal details",
      });
    } finally {
      setSavingPersonal(false);
    }
  };

  const handleSubmitChangeRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingRequest(true);
    setFeedback(null);
    try {
      const payload: Record<string, unknown> = {
        requestType,
        reason: reqReason.trim(),
      };
      if (role === "student") {
        if (requestType === "PERSONAL_INFO_CHANGE") {
          payload.name = reqName.trim();
          payload.phone = reqPhone.trim();
          payload.profileImage = reqProfileImage.trim();
        } else if (requestType === "ROLL_NUMBER_CHANGE") {
          payload.rollNumber = reqRollNumber.trim().toUpperCase();
        } else if (requestType === "SECTION_CHANGE") {
          payload.section = reqSection.trim().toUpperCase();
        } else {
          payload.courseId = reqCourseId || undefined;
          payload.classId = reqClassId || undefined;
          payload.academicYear = reqAcademicYear || undefined;
        }
      } else if (role === "staff") {
        payload.departmentId = reqCourseId || undefined;
        payload.subjectIds = reqSubjectIds;
      } else {
        payload.departmentId = reqCourseId;
      }

      const res = await profileService.submitChangeRequest(role, payload);
      setFeedback({
        type: "success",
        text:
          res.message ||
          "Academic change request submitted. Your existing assignment remains active until approved.",
      });
      setShowChangeForm(false);
      setReqReason("");
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to submit change request",
      });
    } finally {
      setSubmittingRequest(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-zinc-500">
        <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto p-6">
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-700 dark:text-rose-300">
          Unable to load your profile. Please refresh or sign in again.
        </div>
      </div>
    );
  }

  const studentProfile = role === "student" ? (user.profile as StudentProfileData | null) : null;
  const facultyProfile = role === "staff" ? (user.profile as FacultyProfileData | null) : null;
  const hodProfile = role === "hod" ? (user.profile as HodProfileData | null) : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header banner */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
          <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
            {user.profileImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.profileImage}
                alt={user.name}
                className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-2xl object-cover border border-zinc-200 dark:border-zinc-700"
              />
            ) : (
              <div className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-600/15 text-indigo-600 dark:text-indigo-400">
                <UserCircle className="h-8 w-8 sm:h-9 sm:w-9" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h1 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100 break-words">{user.name}</h1>
                <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-0.5 text-xs font-semibold uppercase text-zinc-700 dark:text-zinc-300">
                  {role === "staff" ? "Faculty" : role}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    STATUS_STYLE[user.onboardingStatus]
                  }`}
                >
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                  {role === "student" && user.onboardingStatus === "APPROVED"
                    ? hasPendingChange
                      ? "ACTIVE · CHANGE PENDING"
                      : "ACTIVE"
                    : user.onboardingStatus}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1 min-w-0 break-all">
                  <Mail className="h-3.5 w-3.5 shrink-0" /> {user.email}
                </span>
                {user.phone && (
                  <span className="inline-flex items-center gap-1 break-all">
                    <Phone className="h-3.5 w-3.5 shrink-0" /> {user.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          {role === "student" ? (
            <button
              type="button"
              disabled={hasPendingChange}
              onClick={() => {
                setRequestType("PERSONAL_INFO_CHANGE");
                setShowChangeForm(true);
              }}
              className="inline-flex min-h-10 w-full sm:w-auto justify-center items-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-45 shrink-0"
            >
              <Edit3 className="h-4 w-4" />
              Request Personal Info Change
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setEditingPersonal((v) => !v)}
              className="inline-flex min-h-10 w-full sm:w-auto justify-center items-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 shrink-0"
            >
              <Edit3 className="h-4 w-4" />
              {editingPersonal ? "Cancel Edit" : "Edit Personal Info"}
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            {feedback.text}
          </span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Editable Personal Info Form */}
      {editingPersonal && (
        <form
          onSubmit={handleSavePersonal}
          className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Update Personal Information
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Email and institutional role cannot be changed directly. Verified academic fields require an
            approved change request.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 ..."
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                Profile Image URL (optional)
              </label>
              <input
                type="url"
                value={profileImage}
                onChange={(e) => setProfileImage(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
            {(role === "staff" || role === "hod") && (
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  Designation
                </label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingPersonal(false)}
              className="rounded-xl border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPersonal}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {savingPersonal ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Changes
            </button>
          </div>
        </form>
      )}

      {/* Academic Identity Card */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            {role === "student" ? (
              <GraduationCap className="h-5 w-5 text-indigo-500" />
            ) : role === "staff" ? (
              <BookOpen className="h-5 w-5 text-indigo-500" />
            ) : (
              <Building2 className="h-5 w-5 text-indigo-500" />
            )}
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Verified Academic Identity
            </h2>
          </div>

          <button
            type="button"
            disabled={hasPendingChange}
            onClick={() => setShowChangeForm((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 px-4 py-2 text-xs font-semibold text-white dark:text-zinc-900 hover:opacity-90 disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            {hasPendingChange
              ? "Change Request Pending"
              : role === "student"
                ? "Request Class / Course Change"
                : role === "staff"
                  ? "Request Assignment Change"
                  : "Request Department Correction"}
          </button>
        </div>

        {role === "student" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-xs text-zinc-500">Roll Number</div>
              <div className="mt-1 font-mono font-semibold">{studentProfile?.rollNumber || "—"}</div>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-xs text-zinc-500">Course / Department</div>
              <div className="mt-1 font-semibold">
                {studentProfile?.course?.name || studentProfile?.department?.name || "—"}
              </div>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-xs text-zinc-500">Assigned Class</div>
              <div className="mt-1 font-semibold">
                {studentProfile?.class?.name || "—"}
                {studentProfile?.section ? ` (${studentProfile.section})` : ""}
              </div>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-xs text-zinc-500">Academic Year</div>
              <div className="mt-1 font-semibold">
                {studentProfile?.academicYear || studentProfile?.class?.academicYear || "—"}
              </div>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-xs text-zinc-500">Year / Semester</div>
              <div className="mt-1 font-semibold">
                Year {studentProfile?.year || studentProfile?.class?.year || "—"} · Sem{" "}
                {studentProfile?.semester || studentProfile?.class?.semester || "—"}
              </div>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-xs text-zinc-500">Enrollment Status</div>
              <div className="mt-1 font-semibold">
                {studentProfile?.enrollmentStatus === "APPROVED" ? "ACTIVE" : (studentProfile?.enrollmentStatus || user.academicAssignmentStatus)}
              </div>
            </div>
          </div>
        )}

        {role === "staff" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
                <div className="text-xs text-zinc-500">Employee ID</div>
                <div className="mt-1 font-mono font-semibold">{facultyProfile?.employeeId || "—"}</div>
              </div>
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
                <div className="text-xs text-zinc-500">Department</div>
                <div className="mt-1 font-semibold">{facultyProfile?.department?.name || "—"}</div>
              </div>
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
                <div className="text-xs text-zinc-500">Designation</div>
                <div className="mt-1 font-semibold">{facultyProfile?.designation || "Faculty"}</div>
              </div>
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
                <div className="text-xs text-zinc-500">Verification Status</div>
                <div className="mt-1 font-semibold">
                  {facultyProfile?.facultyStatus || user.academicAssignmentStatus}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-4 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-xs font-medium text-zinc-500 mb-2">Assigned Subjects</div>
              {(facultyProfile?.assignedSubjects || []).length === 0 ? (
                <p className="text-xs text-zinc-500">No subjects currently assigned.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(facultyProfile?.assignedSubjects || []).map((s) => (
                    <span
                      key={s._id}
                      className="rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20 px-2.5 py-1 text-xs font-medium"
                    >
                      {s.name} ({s.code})
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {role === "hod" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-xs text-zinc-500">Employee ID</div>
              <div className="mt-1 font-mono font-semibold">{hodProfile?.employeeId || "—"}</div>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-xs text-zinc-500">Assigned Department</div>
              <div className="mt-1 font-semibold">{hodProfile?.department?.name || "—"}</div>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-xs text-zinc-500">Designation</div>
              <div className="mt-1 font-semibold">{hodProfile?.designation || "Head of Department"}</div>
            </div>
            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 p-3.5 border border-zinc-200/70 dark:border-zinc-800">
              <div className="text-xs text-zinc-500">Assignment Status</div>
              <div className="mt-1 font-semibold">
                {hodProfile?.departmentAssignmentStatus || user.academicAssignmentStatus}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Request Academic Change Form */}
      {showChangeForm && !hasPendingChange && (
        <form
          onSubmit={handleSubmitChangeRequest}
          className="rounded-2xl border border-indigo-500/30 bg-white dark:bg-zinc-900 p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Request Academic Assignment Change
            </h2>
            <button
              type="button"
              onClick={() => setShowChangeForm(false)}
              className="rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Your current verified assignment stays active while an administrator reviews your request.
          </p>

          {role === "student" && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  Request Type
                </label>
                <select
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                >
                  <option value="CLASS_CHANGE">Class Change</option>
                  <option value="COURSE_CHANGE">Course Change</option>
                  <option value="ACADEMIC_YEAR_CORRECTION">Academic Year Change</option>
                  <option value="ROLL_NUMBER_CHANGE">Roll Number Change</option>
                  <option value="SECTION_CHANGE">Section Change</option>
                  <option value="PERSONAL_INFO_CHANGE">Personal Information Change</option>
                </select>
              </div>

              {requestType === "PERSONAL_INFO_CHANGE" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      Updated Full Name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={reqName}
                      onChange={(e) => setReqName(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      Updated Phone Number
                    </label>
                    <input
                      type="text"
                      value={reqPhone}
                      onChange={(e) => setReqPhone(e.target.value)}
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      Updated Profile Image URL
                    </label>
                    <input
                      type="url"
                      value={reqProfileImage}
                      onChange={(e) => setReqProfileImage(e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              ) : requestType === "ROLL_NUMBER_CHANGE" ? (
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Requested Roll Number
                  </label>
                  <input
                    type="text"
                    required
                    value={reqRollNumber}
                    onChange={(e) => setReqRollNumber(e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 font-mono text-sm uppercase"
                  />
                </div>
              ) : requestType === "SECTION_CHANGE" ? (
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Requested Section
                  </label>
                  <input
                    type="text"
                    required
                    value={reqSection}
                    onChange={(e) => setReqSection(e.target.value.toUpperCase())}
                    placeholder="A / B"
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm uppercase"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      Target Course
                    </label>
                    <select
                      required
                      value={reqCourseId}
                      onChange={(e) => {
                        setReqCourseId(e.target.value);
                        setReqAcademicYear("");
                        setReqClassId("");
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
                      Target Academic Year
                    </label>
                    <select
                      value={reqAcademicYear}
                      onChange={(e) => {
                        setReqAcademicYear(e.target.value);
                        setReqClassId("");
                      }}
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                    >
                      <option value="">Select academic year</option>
                      {availableYearsForCourse.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                      Target Class
                    </label>
                    <select
                      required
                      value={reqClassId}
                      onChange={(e) => {
                        const chosen = classes.find((cl) => cl._id === e.target.value);
                        setReqClassId(e.target.value);
                        if (chosen?.academicYear && !reqAcademicYear) {
                          setReqAcademicYear(chosen.academicYear);
                        }
                      }}
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                    >
                      <option value="">Select class</option>
                      {filteredClasses.map((cl) => (
                        <option key={cl._id} value={cl._id}>
                          {cl.name}
                          {cl.section ? ` (${cl.section})` : ""} — {cl.academicYear}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          {role === "staff" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Request Type
                  </label>
                  <select
                    value={requestType}
                    onChange={(e) => setRequestType(e.target.value)}
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
                  >
                    <option value="SUBJECT_ASSIGNMENT_CHANGE">Subject Assignment Change</option>
                    <option value="DEPARTMENT_CHANGE">Department Change</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Target Department
                  </label>
                  <select
                    value={reqCourseId}
                    onChange={(e) => setReqCourseId(e.target.value)}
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
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                  Requested Subjects ({reqSubjectIds.length} selected)
                </label>
                <div className="max-h-36 overflow-y-auto rounded-xl border border-zinc-300 dark:border-zinc-700 p-2 space-y-1">
                  {filteredSubjects.map((sub) => {
                    const checked = reqSubjectIds.includes(sub._id);
                    return (
                      <label
                        key={sub._id}
                        className="flex items-center gap-2 rounded px-2 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setReqSubjectIds((prev) =>
                              checked ? prev.filter((id) => id !== sub._id) : [...prev, sub._id]
                            )
                          }
                        />
                        <span>{sub.name}</span>
                        <span className="text-zinc-500 font-mono">({sub.code})</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {role === "hod" && (
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                Requested Department
              </label>
              <select
                required
                value={reqCourseId}
                onChange={(e) => setReqCourseId(e.target.value)}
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
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
              Reason / Justification
            </label>
            <textarea
              rows={2}
              required
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
              placeholder="Explain why this academic update is needed..."
              className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowChangeForm(false)}
              className="rounded-xl border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingRequest}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {submittingRequest && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit Change Request
            </button>
          </div>
        </form>
      )}

      {/* Request History */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
          <Clock className="h-5 w-5 text-indigo-500" />
          Academic Change Request History
        </h2>
        {changeRequests.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No academic change requests submitted yet.
          </p>
        ) : (
          <div className="space-y-3">
            {changeRequests.map((req) => (
              <div
                key={req._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 text-sm"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {req.requestType}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        REQ_STATUS_STYLE[req.status] || "bg-zinc-200 text-zinc-800"
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  {req.reason && (
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">Reason: {req.reason}</p>
                  )}
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {req.requestedChanges?.courseName ? `Target Course: ${String(req.requestedChanges.courseName)} · ` : ""}
                    {req.requestedChanges?.className ? `Target Class: ${String(req.requestedChanges.className)} · ` : ""}
                    {req.requestedChanges?.academicYear ? `AY: ${String(req.requestedChanges.academicYear)} · ` : ""}
                    {req.requestedChanges?.rollNumber ? `Roll: ${String(req.requestedChanges.rollNumber)} · ` : ""}
                    {req.requestedChanges?.section ? `Section: ${String(req.requestedChanges.section)} · ` : ""}
                    {req.requestedChanges?.name ? `Name: ${String(req.requestedChanges.name)} · ` : ""}
                    {req.requestedChanges?.phone !== undefined ? `Phone: ${String(req.requestedChanges.phone || "—")} · ` : ""}
                  </p>
                  {req.reviewNote && (
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {req.status === "REJECTED" ? "Rejection Reason: " : "Admin Note: "}
                      {req.reviewNote}
                    </p>
                  )}
                </div>
                <div className="text-xs text-zinc-400 text-right shrink-0">
                  <div>Submitted {new Date(req.createdAt).toLocaleDateString()}</div>
                  {req.reviewedAt && (
                    <div>
                      {req.status === "APPROVED" ? "Approved" : "Reviewed"}{" "}
                      {new Date(req.reviewedAt).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

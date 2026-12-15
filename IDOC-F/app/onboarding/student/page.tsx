"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, GraduationCap } from "lucide-react";
import { useToast } from "@/components/toast/ToastContext";
import { onboardingService } from "@/services/onboarding";
import type { ClassRef, CourseRef, SessionUser, StudentProfileData } from "@/types/onboarding";

const STEPS = [
  "Personal Details",
  "Roll Number",
  "Course & Year",
  "Class Selection",
  "Review & Submit",
];

export default function StudentOnboardingPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [session, setSession] = useState<SessionUser | null>(null);
  const [courses, setCourses] = useState<CourseRef[]>([]);
  const [classes, setClasses] = useState<ClassRef[]>([]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [courseId, setCourseId] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [classId, setClassId] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [me, options] = await Promise.all([
          onboardingService.getSessionMe(),
          onboardingService.getStudentOptions(),
        ]);
        if (!active) return;

        if (me.role !== "student") {
          router.replace(me.redirectTo || "/login");
          return;
        }
        if (me.profileCompleted && me.onboardingStatus === "APPROVED") {
          router.replace("/student");
          return;
        }
        if (me.onboardingStatus === "PENDING_APPROVAL") {
          router.replace("/onboarding/pending");
          return;
        }

        setSession(me);
        setName(me.name || "");
        setEmail(me.email || "");
        setPhone(me.phone || "");
        setProfileImage(me.profileImage || "");

        const existing = me.profile as StudentProfileData | null;
        if (existing) {
          if (existing.rollNumber) setRollNumber(existing.rollNumber);
          if (existing.course?._id) setCourseId(existing.course._id);
          if (existing.academicYear) setAcademicYear(existing.academicYear);
          if (existing.class?._id) setClassId(existing.class._id);
        }

        setCourses(options.courses || []);
        setClasses(options.classes || []);
      } catch (err) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Failed to load onboarding";
        setError(msg);
        if (typeof window !== "undefined" && !localStorage.getItem("accessToken")) {
          router.replace("/login");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [router]);

  const classesForCourse = useMemo(() => {
    if (!courseId) return [];
    return classes.filter((c) => {
      const cid = typeof c.course === "object" ? c.course._id : c.course;
      return cid === courseId;
    });
  }, [classes, courseId]);

  const availableAcademicYears = useMemo(() => {
    const years = Array.from(
      new Set(classesForCourse.map((c) => c.academicYear).filter(Boolean))
    );
    return years.sort().reverse();
  }, [classesForCourse]);

  const filteredClasses = useMemo(() => {
    if (!academicYear) return classesForCourse;
    return classesForCourse.filter((c) => c.academicYear === academicYear);
  }, [classesForCourse, academicYear]);

  const selectedCourse = courses.find((c) => c._id === courseId) || null;
  const selectedClass = filteredClasses.find((c) => c._id === classId) || null;

  const handleCourseChange = (nextCourseId: string) => {
    setCourseId(nextCourseId);
    setAcademicYear("");
    setClassId("");
  };

  const handleYearChange = (nextYear: string) => {
    setAcademicYear(nextYear);
    setClassId("");
  };

  const validateCurrentStep = (): string | null => {
    if (step === 0) {
      if (name.trim().length < 2) return "Please enter your full name (at least 2 characters).";
    } else if (step === 1) {
      const cleaned = rollNumber.trim().replace(/\s+/g, "").toUpperCase();
      if (!cleaned) return "Institutional roll number is required.";
      if (!/^[A-Z0-9][A-Z0-9/-]{3,24}$/.test(cleaned)) {
        return "Roll number must be 4–25 alphanumeric characters (letters, numbers, - or /).";
      }
    } else if (step === 2) {
      if (!courseId) return "Please select your enrolled course.";
      if (!academicYear) return "Please select your academic year.";
    } else if (step === 3) {
      if (!classId || !selectedClass) return "Please select your class.";
    }
    return null;
  };

  const handleNext = () => {
    const msg = validateCurrentStep();
    if (msg) {
      setError(msg);
      return;
    }
    setError(null);
    if (step === 1) {
      setRollNumber((prev) => prev.trim().replace(/\s+/g, "").toUpperCase());
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleSubmit = async () => {
    setError(null);
    if (!rollNumber.trim() || !courseId || !academicYear || !classId) {
      setError("All academic fields are required before submitting.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await onboardingService.completeStudentOnboarding({
        name: name.trim(),
        phone: phone.trim(),
        profileImage: profileImage.trim(),
        rollNumber: rollNumber.trim().replace(/\s+/g, "").toUpperCase(),
        courseId,
        academicYear,
        classId,
      });

      showToast({
        type: "success",
        title: "Enrollment Activated",
        message: res.message,
      });

      router.replace(res.user?.redirectTo || "/student");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not submit onboarding";
      setError(msg);
      showToast({ type: "error", title: "Submission failed", message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full max-w-full min-w-0 rounded-2xl border border-black/[0.06] bg-white p-6 text-center dark:border-white/[0.08] dark:bg-[#151619] sm:rounded-[28px] sm:p-10">
        <p className="text-sm text-black/55 dark:text-white/55">Loading student onboarding…</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full min-w-0 space-y-4 sm:space-y-6">
      {/* Header & Progress */}
      <div className="box-border w-full max-w-full min-w-0 rounded-2xl border border-black/[0.06] bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#151619] sm:rounded-[28px] sm:p-8">
        <div className="flex min-w-0 items-start gap-3 sm:items-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-400">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-black/45 dark:text-white/45 sm:tracking-[0.18em]">
              Student First-Login Onboarding
            </p>
            <h1 className="break-words text-xl font-bold leading-tight tracking-tight sm:text-2xl">
              Complete Your Academic Profile
            </h1>
          </div>
        </div>

        {session?.onboardingStatus === "REJECTED" && session.rejectionReason && (
          <div
            role="alert"
            className="mt-4 break-words rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-200 sm:px-4"
          >
            <strong>Previous submission returned:</strong> {session.rejectionReason}
          </div>
        )}

        {/* Compact Mobile Step Indicator (< 640px) */}
        <div className="mt-4 flex items-center justify-between gap-2 sm:hidden">
          <span className="inline-flex shrink-0 items-center rounded-full bg-black/[0.06] px-2.5 py-1 text-[11px] font-bold text-black dark:bg-white/10 dark:text-white">
            Step {step + 1} of {STEPS.length}
          </span>
          <span className="min-w-0 truncate text-xs font-semibold text-black/70 dark:text-white/70">
            {STEPS[step]}
          </span>
        </div>

        {/* Progress Track + Desktop Step Labels */}
        <div className="mt-2.5 grid grid-cols-5 gap-1.5 sm:mt-6 sm:gap-2">
          {STEPS.map((label, idx) => {
            const done = idx < step;
            const current = idx === step;
            return (
              <div key={label} className="min-w-0 space-y-1.5">
                <div
                  className={`h-1.5 rounded-full transition ${
                    done
                      ? "bg-emerald-600"
                      : current
                        ? "bg-black dark:bg-white"
                        : "bg-black/[0.08] dark:bg-white/[0.1]"
                  }`}
                />
                <p
                  className={`hidden truncate text-[10px] font-semibold sm:block ${
                    current
                      ? "text-black dark:text-white"
                      : done
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-black/40 dark:text-white/40"
                  }`}
                >
                  {idx + 1}. {label}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step Card */}
      <section className="box-border w-full max-w-full min-w-0 rounded-2xl border border-black/[0.06] bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#151619] sm:rounded-[28px] sm:p-8">
        {error && (
          <div
            role="alert"
            className="mb-4 break-words rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300 sm:mb-5 sm:px-4"
          >
            {error}
          </div>
        )}

        {step === 0 && (
          <div className="min-w-0 space-y-4">
            <h2 className="text-base font-bold sm:text-lg">Step 1 · Personal Information</h2>
            <p className="text-xs text-black/55 dark:text-white/55">
              Verify your personal identity. Your institutional email address cannot be modified here.
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <label htmlFor="ob-name" className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Full Name
                </label>
                <input
                  id="ob-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="ob-email" className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Institution Email (Read-only)
                </label>
                <input
                  id="ob-email"
                  type="email"
                  value={email}
                  readOnly
                  className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 rounded-xl border border-black/[0.08] bg-black/[0.04] px-3.5 py-2.5 text-sm text-black/60 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/60"
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="ob-phone" className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Phone Number
                </label>
                <input
                  id="ob-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>

              <div className="min-w-0">
                <label htmlFor="ob-photo" className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Profile Picture URL (optional)
                </label>
                <input
                  id="ob-photo"
                  type="url"
                  value={profileImage}
                  onChange={(e) => setProfileImage(e.target.value)}
                  placeholder="https://..."
                  className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
                />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="min-w-0 space-y-4">
            <h2 className="text-base font-bold sm:text-lg">Step 2 · Student Roll Number</h2>
            <p className="text-xs text-black/55 dark:text-white/55">
              Enter your unique institutional roll number (e.g., <span className="font-mono font-semibold">MSIT2026001</span>). Duplicate roll numbers are automatically rejected.
            </p>

            <div className="min-w-0">
              <label htmlFor="ob-roll" className="block text-xs font-semibold text-black/70 dark:text-white/70">
                Institutional Roll Number *
              </label>
              <input
                id="ob-roll"
                type="text"
                required
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                placeholder="MSIT2026001"
                className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 rounded-xl border border-black/[0.1] bg-white px-3.5 py-3 font-mono text-sm uppercase tracking-wider dark:border-white/[0.1] dark:bg-[#1c1e22] sm:px-4"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="min-w-0 space-y-5">
            <div>
              <h2 className="text-base font-bold sm:text-lg">Step 3 · Course & Academic Year</h2>
              <p className="text-xs text-black/55 dark:text-white/55">
                Select your enrolled degree/program and academic year from active institutional records.
              </p>
            </div>

            {courses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-black/15 p-6 text-center text-xs text-black/55 dark:border-white/15 dark:text-white/55">
                No active courses are available yet. Please contact an administrator.
              </div>
            ) : (
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Select Course *
                </label>
                <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {courses.map((course) => (
                    <button
                      key={course._id}
                      type="button"
                      onClick={() => handleCourseChange(course._id)}
                      className={`box-border min-h-[56px] w-full max-w-full min-w-0 rounded-2xl border p-3.5 text-left transition sm:p-4 ${
                        courseId === course._id
                          ? "border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200"
                          : "border-black/[0.08] bg-black/[0.015] hover:bg-black/[0.04] dark:border-white/[0.08] dark:bg-white/[0.02]"
                      }`}
                    >
                      <p className="break-words text-sm font-bold">{course.name}</p>
                      <p className="mt-0.5 break-words text-[11px] opacity-65">Code: {course.code}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {courseId && (
              <div className="min-w-0">
                <label htmlFor="ob-year" className="block text-xs font-semibold text-black/70 dark:text-white/70">
                  Select Academic Year *
                </label>
                {availableAcademicYears.length === 0 ? (
                  <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                    No active classes found for this course yet.
                  </p>
                ) : (
                  <select
                    id="ob-year"
                    value={academicYear}
                    onChange={(e) => handleYearChange(e.target.value)}
                    className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 truncate rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
                  >
                    <option value="">Choose academic year</option>
                    {availableAcademicYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="min-w-0 space-y-4">
            <h2 className="text-base font-bold sm:text-lg">Step 4 · Class Selection</h2>
            <p className="break-words text-xs text-black/55 dark:text-white/55">
              Showing classes belonging strictly to <strong>{selectedCourse?.name}</strong> ({academicYear}).
            </p>

            {filteredClasses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-black/15 p-6 text-center text-xs text-black/55 dark:border-white/15 dark:text-white/55">
                No classes available for this course and academic year.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {filteredClasses.map((cls) => (
                  <button
                    key={cls._id}
                    type="button"
                    onClick={() => setClassId(cls._id)}
                    className={`box-border min-h-[56px] w-full max-w-full min-w-0 rounded-2xl border p-3.5 text-left transition sm:p-4 ${
                      classId === cls._id
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200"
                        : "border-black/[0.08] bg-black/[0.015] hover:bg-black/[0.04] dark:border-white/[0.08] dark:bg-white/[0.02]"
                    }`}
                  >
                    <p className="break-words text-sm font-bold">{cls.name}</p>
                    <p className="mt-0.5 break-words text-[11px] opacity-65">
                      AY {cls.academicYear} · Year {cls.year} · Sem {cls.semester}
                      {cls.section ? ` · Sec ${cls.section}` : ""}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="min-w-0 space-y-4">
            <h2 className="text-base font-bold sm:text-lg">Step 5 · Review & Submit</h2>
            <p className="text-xs text-black/55 dark:text-white/55">
              Confirm your academic details before submitting. Your enrollment and class timetable activate immediately upon validation; future changes will require administrator approval.
            </p>

            <dl className="grid grid-cols-1 gap-3 rounded-2xl border border-black/[0.06] bg-black/[0.015] p-4 text-sm dark:border-white/[0.08] dark:bg-white/[0.02] sm:grid-cols-2 sm:p-5">
              <div className="min-w-0">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">Name</dt>
                <dd className="mt-0.5 break-words font-semibold">{name}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">Email</dt>
                <dd className="mt-0.5 break-all font-semibold">{email}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">Roll Number</dt>
                <dd className="mt-0.5 break-all font-mono font-bold">{rollNumber}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">Course / Department</dt>
                <dd className="mt-0.5 break-words font-semibold">{selectedCourse?.name} ({selectedCourse?.code})</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">Academic Year</dt>
                <dd className="mt-0.5 break-words font-semibold">{academicYear}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">Class</dt>
                <dd className="mt-0.5 break-words font-semibold">
                  {selectedClass?.name}
                  {selectedClass?.section ? ` (Sec ${selectedClass.section})` : ""}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-black/[0.06] pt-5 dark:border-white/[0.08] sm:mt-7 sm:flex-row sm:items-center sm:justify-between">
          {step > 0 ? (
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setError(null);
                setStep((s) => s - 1);
              }}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-black/[0.1] px-4 py-2.5 text-xs font-semibold hover:bg-black/[0.04] dark:border-white/[0.1] sm:w-auto"
            >
              <ChevronLeft className="h-4 w-4 shrink-0" />
              Back
            </button>
          ) : (
            <span className="hidden sm:inline" />
          )}

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white hover:bg-black/85 dark:bg-white dark:text-black sm:w-auto"
            >
              Continue
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>
          ) : (
            <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setStep(0)}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-black/[0.1] px-4 py-2.5 text-xs font-semibold dark:border-white/[0.1] sm:w-auto"
              >
                Edit
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 sm:w-auto"
              >
                <Check className="h-4 w-4 shrink-0" />
                {submitting ? "Submitting..." : "Submit Profile"}
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

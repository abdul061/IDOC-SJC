"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, Check } from "lucide-react";
import { useToast } from "@/components/toast/ToastContext";
import { onboardingService } from "@/services/onboarding";
import type { ClassRef, CourseRef, FacultyProfileData, SessionUser, SubjectRef } from "@/types/onboarding";

export default function FacultyOnboardingPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [session, setSession] = useState<SessionUser | null>(null);
  const [departments, setDepartments] = useState<CourseRef[]>([]);
  const [classes, setClasses] = useState<ClassRef[]>([]);
  const [subjects, setSubjects] = useState<SubjectRef[]>([]);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [designation, setDesignation] = useState("Assistant Professor");
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [me, options] = await Promise.all([
          onboardingService.getSessionMe(),
          onboardingService.getFacultyOptions(),
        ]);
        if (!active) return;

        if (me.role !== "staff") {
          router.replace(me.redirectTo || "/login");
          return;
        }
        if (me.profileCompleted && me.onboardingStatus === "APPROVED") {
          router.replace("/staff");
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

        const existing = me.profile as FacultyProfileData | null;
        if (existing) {
          if (existing.employeeId) setEmployeeId(existing.employeeId);
          if (existing.department?._id) setDepartmentId(existing.department._id);
          if (existing.designation) setDesignation(existing.designation);
        }

        setDepartments(options.departments || []);
        setClasses(options.classes || []);
        setSubjects(options.subjects || []);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load faculty onboarding");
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

  const deptClasses = useMemo(() => {
    if (!departmentId) return [];
    return classes.filter((c) => {
      const cid = typeof c.course === "object" ? c.course._id : c.course;
      return cid === departmentId;
    });
  }, [classes, departmentId]);

  const deptSubjects = useMemo(() => {
    if (!departmentId) return [];
    const deptClassIds = new Set(deptClasses.map((c) => c._id));
    return subjects.filter((s) => {
      const cid = typeof s.class === "object" ? s.class?._id : s.class;
      return cid ? deptClassIds.has(cid) : false;
    });
  }, [subjects, deptClasses, departmentId]);

  const toggleItem = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2 || !employeeId.trim() || !departmentId || !designation.trim()) {
      setError("Full name, Employee ID, department, and designation are required.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await onboardingService.completeFacultyOnboarding({
        name: name.trim(),
        phone: phone.trim(),
        employeeId: employeeId.trim().replace(/\s+/g, "").toUpperCase(),
        departmentId,
        designation: designation.trim(),
        requestedClassIds: selectedClassIds,
        requestedSubjectIds: selectedSubjectIds,
      });

      showToast({
        type: "success",
        title: "Faculty Onboarding Submitted",
        message: res.message,
      });
      router.replace(res.user?.redirectTo || "/onboarding/pending");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not submit faculty onboarding";
      setError(msg);
      showToast({ type: "error", title: "Submission failed", message: msg });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full max-w-full min-w-0 rounded-2xl border border-black/[0.06] bg-white p-6 text-center dark:border-white/[0.08] dark:bg-[#151619] sm:rounded-[28px] sm:p-10">
        <p className="text-sm text-black/55 dark:text-white/55">Loading faculty onboarding…</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="box-border w-full max-w-full min-w-0 space-y-5 rounded-2xl border border-black/[0.06] bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#151619] sm:space-y-6 sm:rounded-[28px] sm:p-8"
    >
      <div className="flex min-w-0 items-start gap-3 sm:items-center">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/15 text-blue-700 dark:text-blue-400">
          <Briefcase className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-black/45 dark:text-white/45 sm:tracking-[0.18em]">
            Faculty First-Login Onboarding
          </p>
          <h1 className="break-words text-xl font-bold leading-tight tracking-tight sm:text-2xl">
            Complete Your Faculty Profile
          </h1>
        </div>
      </div>

      {session?.onboardingStatus === "REJECTED" && session.rejectionReason && (
        <div
          role="alert"
          className="break-words rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-200 sm:px-4"
        >
          <strong>Previous submission returned:</strong> {session.rejectionReason}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="break-words rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300 sm:px-4"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="fac-name" className="block text-xs font-semibold text-black/70 dark:text-white/70">
            Full Name *
          </label>
          <input
            id="fac-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
          />
        </div>

        <div className="min-w-0">
          <label htmlFor="fac-email" className="block text-xs font-semibold text-black/70 dark:text-white/70">
            Institution Email (Read-only)
          </label>
          <input
            id="fac-email"
            type="email"
            value={email}
            readOnly
            className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 rounded-xl border border-black/[0.08] bg-black/[0.04] px-3.5 py-2.5 text-sm text-black/60 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-white/60"
          />
        </div>

        <div className="min-w-0">
          <label htmlFor="fac-empid" className="block text-xs font-semibold text-black/70 dark:text-white/70">
            Employee ID *
          </label>
          <input
            id="fac-empid"
            type="text"
            required
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value.toUpperCase())}
            placeholder="FAC202601"
            className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 font-mono text-sm uppercase dark:border-white/[0.1] dark:bg-[#1c1e22]"
          />
        </div>

        <div className="min-w-0">
          <label htmlFor="fac-phone" className="block text-xs font-semibold text-black/70 dark:text-white/70">
            Phone Number
          </label>
          <input
            id="fac-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
          />
        </div>

        <div className="min-w-0">
          <label htmlFor="fac-dept" className="block text-xs font-semibold text-black/70 dark:text-white/70">
            Department / Course *
          </label>
          <select
            id="fac-dept"
            required
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value);
              setSelectedClassIds([]);
              setSelectedSubjectIds([]);
            }}
            className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 truncate rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
          >
            <option value="">Select department</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.name} ({d.code})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <label htmlFor="fac-desig" className="block text-xs font-semibold text-black/70 dark:text-white/70">
            Designation *
          </label>
          <input
            id="fac-desig"
            type="text"
            required
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
            placeholder="Assistant Professor"
            className="mt-1.5 box-border min-h-11 w-full max-w-full min-w-0 scroll-mt-24 rounded-xl border border-black/[0.1] bg-white px-3.5 py-2.5 text-sm dark:border-white/[0.1] dark:bg-[#1c1e22]"
          />
        </div>
      </div>

      {departmentId && deptClasses.length > 0 && (
        <div className="min-w-0">
          <p className="text-xs font-semibold text-black/70 dark:text-white/70">
            Requested Classes (for administrator verification)
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {deptClasses.map((cls) => {
              const active = selectedClassIds.includes(cls._id);
              return (
                <button
                  key={cls._id}
                  type="button"
                  onClick={() => toggleItem(selectedClassIds, setSelectedClassIds, cls._id)}
                  className={`max-w-full min-h-10 break-words whitespace-normal rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    active
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-black/[0.08] bg-black/[0.02] text-black/70 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/70"
                  }`}
                >
                  {cls.name} {cls.section ? `(${cls.section})` : ""}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {departmentId && deptSubjects.length > 0 && (
        <div className="min-w-0">
          <p className="text-xs font-semibold text-black/70 dark:text-white/70">
            Requested Subjects (for administrator verification)
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {deptSubjects.map((subj) => {
              const active = selectedSubjectIds.includes(subj._id);
              return (
                <button
                  key={subj._id}
                  type="button"
                  onClick={() => toggleItem(selectedSubjectIds, setSelectedSubjectIds, subj._id)}
                  className={`max-w-full min-h-10 break-words whitespace-normal rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-black/[0.08] bg-black/[0.02] text-black/70 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-white/70"
                  }`}
                >
                  {subj.code} · {subj.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-end border-t border-black/[0.06] pt-5 dark:border-white/[0.08]">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white hover:bg-black/85 disabled:opacity-50 dark:bg-white dark:text-black sm:w-auto"
        >
          <Check className="h-4 w-4 shrink-0" />
          {submitting ? "Submitting..." : "Submit for Verification"}
        </button>
      </div>
    </form>
  );
}

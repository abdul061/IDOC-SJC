"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Clock, RefreshCw } from "lucide-react";
import { onboardingService } from "@/services/onboarding";
import { ROLE_ONBOARDING } from "@/services/onboardingHelpers";
import type {
  FacultyProfileData,
  HodProfileData,
  SessionUser,
  StudentProfileData,
} from "@/types/onboarding";

export default function PendingApprovalPage() {
  const router = useRouter();
  const [session, setSession] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  const loadSession = useCallback(async () => {
    setChecking(true);
    try {
      const me = await onboardingService.getSessionMe();
      setSession(me);

      if (me.profileCompleted && me.onboardingStatus === "APPROVED") {
        router.replace(me.dashboardRoute);
        return;
      }
      if (me.onboardingStatus === "INCOMPLETE") {
        router.replace(ROLE_ONBOARDING[me.role] || "/login");
        return;
      }
    } catch {
      if (typeof window !== "undefined" && !localStorage.getItem("accessToken")) {
        router.replace("/login");
      }
    } finally {
      setLoading(false);
      setChecking(false);
    }
  }, [router]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadSession();
    }, 0);
    return () => clearTimeout(t);
  }, [loadSession]);

  if (loading) {
    return (
      <div className="w-full max-w-full min-w-0 rounded-2xl border border-black/[0.06] bg-white p-6 text-center dark:border-white/[0.08] dark:bg-[#151619] sm:rounded-[28px] sm:p-10">
        <p className="text-sm text-black/55 dark:text-white/55">Checking verification status…</p>
      </div>
    );
  }

  const isRejected = session?.onboardingStatus === "REJECTED";
  const studentProf = session?.role === "student" ? (session.profile as StudentProfileData | null) : null;
  const facultyProf = session?.role === "staff" ? (session.profile as FacultyProfileData | null) : null;
  const hodProf = session?.role === "hod" ? (session.profile as HodProfileData | null) : null;

  const submittedAt =
    studentProf?.updatedAt ||
    facultyProf?.updatedAt ||
    hodProf?.updatedAt ||
    null;

  return (
    <section className="box-border w-full max-w-full min-w-0 rounded-2xl border border-black/[0.06] bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#151619] sm:rounded-[28px] sm:p-8">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl sm:h-12 sm:w-12 ${
            isRejected
              ? "bg-red-500/15 text-red-700 dark:text-red-300"
              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
          }`}
        >
          {isRejected ? <AlertCircle className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
        </div>
        <div className="min-w-0 flex-1">
          <span
            className={`inline-block max-w-full break-words whitespace-normal rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              isRejected
                ? "bg-red-500/15 text-red-700 dark:text-red-300"
                : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
            }`}
          >
            {isRejected ? "Verification Returned" : "Pending Institutional Verification"}
          </span>
          <h1 className="mt-2 break-words text-xl font-bold leading-tight tracking-tight sm:text-2xl">
            {isRejected
              ? "Your academic profile needs corrections."
              : "Your academic profile has been submitted successfully."}
          </h1>
          <p className="mt-1.5 break-words text-sm text-black/60 dark:text-white/60">
            {isRejected
              ? "Review the administrator feedback below and resubmit your onboarding information."
              : "Your enrollment information is awaiting institutional verification. Your dashboard and timetable will unlock automatically once approved."}
          </p>
        </div>
      </div>

      {isRejected && session?.rejectionReason && (
        <div
          role="alert"
          className="mt-5 break-words rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 dark:border-red-500/25 dark:bg-red-500/10 dark:text-red-200"
        >
          <p className="font-bold">Rejection Reason</p>
          <p className="mt-1">{session.rejectionReason}</p>
        </div>
      )}

      <dl className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-black/[0.06] bg-black/[0.015] p-4 text-sm dark:border-white/[0.08] dark:bg-white/[0.02] sm:grid-cols-2 sm:p-5">
        <div className="min-w-0">
          <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">
            Account
          </dt>
          <dd className="mt-0.5 break-words font-semibold">
            {session?.name}{" "}
            <span className="break-all font-normal text-black/75 dark:text-white/75">
              ({session?.email})
            </span>
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">
            Current Status
          </dt>
          <dd className="mt-0.5 break-words font-semibold">{session?.onboardingStatus}</dd>
        </div>

        {studentProf && (
          <>
            <div className="min-w-0">
              <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">
                Submitted Roll Number
              </dt>
              <dd className="mt-0.5 break-all font-mono font-bold">{studentProf.rollNumber || "—"}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">
                Requested Course & Class
              </dt>
              <dd className="mt-0.5 break-words font-semibold">
                {studentProf.course?.name || "—"} · {studentProf.class?.name || "—"} ({studentProf.academicYear || "—"})
              </dd>
            </div>
          </>
        )}

        {facultyProf && (
          <>
            <div className="min-w-0">
              <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">
                Employee ID
              </dt>
              <dd className="mt-0.5 break-all font-mono font-bold">{facultyProf.employeeId || "—"}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">
                Requested Department
              </dt>
              <dd className="mt-0.5 break-words font-semibold">{facultyProf.department?.name || "—"}</dd>
            </div>
          </>
        )}

        {hodProf && (
          <>
            <div className="min-w-0">
              <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">
                Employee ID
              </dt>
              <dd className="mt-0.5 break-all font-mono font-bold">{hodProf.employeeId || "—"}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">
                Requested Department
              </dt>
              <dd className="mt-0.5 break-words font-semibold">{hodProf.department?.name || "—"}</dd>
            </div>
          </>
        )}

        {submittedAt && (
          <div className="min-w-0">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-black/45 dark:text-white/45">
              Submission Date
            </dt>
            <dd className="mt-0.5 break-words font-semibold">
              {new Date(submittedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-xs text-black/50 dark:text-white/50">
          Need assistance? Contact your institution administrator.
        </p>

        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap">
          {isRejected && session?.role && (
            <button
              type="button"
              onClick={() => router.push(ROLE_ONBOARDING[session.role] || "/login")}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-black px-4 py-2.5 text-xs font-semibold text-white dark:bg-white dark:text-black sm:w-auto"
            >
              Correct & Resubmit Profile
            </button>
          )}
          <button
            type="button"
            disabled={checking}
            onClick={() => void loadSession()}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-black/[0.1] px-4 py-2.5 text-xs font-semibold hover:bg-black/[0.04] disabled:opacity-50 dark:border-white/[0.1] sm:w-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${checking ? "animate-spin" : ""}`} />
            {checking ? "Checking..." : "Refresh Approval Status"}
          </button>
        </div>
      </div>
    </section>
  );
}

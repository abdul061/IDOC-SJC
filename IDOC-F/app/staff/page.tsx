"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  getMyAssignments,
  StaffAssignment,
} from "@/services/staff/subjectAssignment.service";
import StaffAcademicOverview from "@/components/academic/StaffAcademicOverview";


export default function StaffPage() {
  const [assignments, setAssignments] = useState<StaffAssignment[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const loadAssignments = async () => {
      try {
        setLoading(true);
        setError(null);

        const data = await getMyAssignments();

        setAssignments(data);
      } catch (error) {
        console.error(
          "Failed to load staff assignments:",
          error
        );

        setError(
          error instanceof Error
            ? error.message
            : "Failed to load assignments"
        );
      } finally {
        setLoading(false);
      }
    };

    loadAssignments();
  }, []);
  const subjects = useMemo(() => {
    return assignments
      .filter(
        (assignment) =>
          assignment.isActive &&
          assignment.subject
      )
      .map((assignment) => assignment.subject);
  }, [assignments]);

  const [activeTab, setActiveTab] = useState("Overview");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#f4f5f7] text-[#17181c]">
      <div className="flex min-h-screen w-full">


        {/* MAIN */}
        <section className="min-w-0 flex-1">

          {/* CONTENT */}
          <div className="mx-auto w-full max-w-[1400px] min-w-0 p-5 md:p-10">

            {/* HERO */}
            <div className="mb-8">

              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white px-3 py-1.5 text-[11px] font-medium shadow-sm">

                <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />

                Teaching workspace

              </div>

              <h2 className="text-3xl font-bold tracking-[-0.045em] md:text-4xl">
                Your teaching space
              </h2>

              <p className="mt-2 max-w-xl text-sm leading-6 text-black/45">
                Manage your subjects, create teaching plans and use AI to
                discover better ways to teach each topic.
              </p>

            </div>
            {error && (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-600">
                {error}
              </div>
            )}

            <StaffAcademicOverview />

            {/* STATS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

              {[
                [
                  assignments.length,
                  "Assigned subjects",
                ],
                [
                  "—",
                  "Total topics",
                ],
                [
                  "—",
                  "Plans created",
                ],
                [
                  "—",
                  "Need attention",
                ],
              ].map(([value, label], index) => (

                <div
                  key={label}
                  className="rounded-2xl border border-black/[0.06] bg-white p-5"
                >

                  <div className="flex items-start justify-between">

                    <span className="text-3xl font-bold tracking-[-0.04em]">
                      {value}
                    </span>

                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs ${index === 3
                        ? "bg-orange-50 text-orange-600"
                        : "bg-black/[0.04] text-black/40"
                        }`}
                    >
                      {index === 3 ? "!" : "↗"}
                    </span>

                  </div>

                  <p className="mt-3 text-xs text-black/40">
                    {label}
                  </p>

                </div>

              ))}

            </div>

            {/* SUBJECTS */}
            <section className="mt-10">

              <div className="mb-5 flex items-end justify-between">

                <div>
                  <h2 className="text-lg font-semibold tracking-tight">
                    My subjects
                  </h2>

                  <p className="mt-1 text-xs text-black/40">
                    Subjects currently assigned to you.
                  </p>
                </div>

                <button className="text-xs font-medium text-black/40 hover:text-black">
                  View all →
                </button>

              </div>

              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

                {loading ? (
                  <div className="col-span-full rounded-3xl border border-black/[0.06] bg-white p-8 text-center text-xs text-black/35">
                    Loading your subjects...
                  </div>
                ) : subjects.length === 0 ? (
                  <div className="col-span-full rounded-3xl border border-black/[0.06] bg-white p-8 text-center">
                    <p className="text-sm font-semibold">
                      No subjects assigned yet
                    </p>

                    <p className="mt-2 text-xs text-black/35">
                      Subjects assigned by the HOD will appear here.
                    </p>
                  </div>
                ) : (
                  subjects.map((subject) => {
                    // These will be connected to real syllabus data later.
                    const completed = 0;
                    const topics = 0;
                    const progress = 0;

                    return (
                      <div
                        key={subject._id}
                        className="group relative overflow-hidden rounded-3xl border border-black/[0.06] bg-white p-6 shadow-[0_2px_15px_rgba(0,0,0,0.025)] transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                      >

                        {/* HEADER */}

                        <div className="flex items-start justify-between">

                          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-black text-[10px] font-bold text-white">
                            {subject.code}
                          </div>

                          <button
                            type="button"
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/[0.035] transition group-hover:bg-black group-hover:text-white"
                          >
                            →
                          </button>

                        </div>

                        {/* SUBJECT INFO */}

                        <div className="mt-6">

                          <h3 className="text-xl font-semibold tracking-[-0.025em]">
                            {subject.name}
                          </h3>

                          <p className="mt-1 text-xs text-black/40">
                            Semester {subject.semester} · Year {subject.year}
                          </p>

                        </div>

                        {/* TEACHING CONTENT */}

                        <div className="mt-7">

                          <div className="mb-2 flex justify-between text-[10px]">

                            <span className="text-black/35">
                              Teaching content
                            </span>

                            <span className="font-semibold">
                              {completed}/{topics}
                            </span>

                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-black/[0.06]">

                            <div
                              className="h-full rounded-full bg-black transition-all"
                              style={{
                                width: `${progress}%`,
                              }}
                            />

                          </div>

                        </div>

                        {/* ACTION */}

                        <button
                          type="button"
                          className="mt-6 w-full rounded-xl border border-black/[0.07] py-2.5 text-xs font-semibold transition hover:bg-black hover:text-white"
                        >
                          Open teaching studio →
                        </button>

                      </div>
                    );
                  })
                )}
              </div>

            </section>

            {/* ATTENTION + AI */}
            <div className="mt-10 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">

              {/* ATTENTION */}
              <section className="rounded-3xl border border-black/[0.06] bg-white p-6 md:p-7">

                <div className="flex items-center justify-between">

                  <div>
                    <h2 className="font-semibold">
                      Topics needing attention
                    </h2>

                    <p className="mt-1 text-xs text-black/40">
                      Continue building your teaching content.
                    </p>
                  </div>

                  <span className="rounded-full bg-orange-50 px-3 py-1.5 text-[10px] font-semibold text-orange-600">
                    3 items
                  </span>

                </div>

                <div className="mt-6">

                  {assignments.length === 0 ? (
                    <div className="rounded-2xl border border-black/[0.06] bg-white p-5">
                      <p className="text-xs font-semibold">
                        No subjects assigned
                      </p>

                      <p className="mt-1 text-[10px] text-black/35">
                        Topics needing attention will appear here once
                        subjects and syllabus content are available.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-black/[0.06] bg-white p-5">
                      <p className="text-xs font-semibold">
                        Attention tracking
                      </p>

                      <p className="mt-1 text-[10px] text-black/35">
                        Your assigned subjects are loaded. Topic-level
                        attention will be calculated from syllabus and
                        teaching-plan data.
                      </p>

                      <div className="mt-4 space-y-2">
                        {subjects.slice(0, 3).map((subject) => (
                          <div
                            key={subject._id}
                            className="flex items-center justify-between rounded-xl bg-black/[0.03] px-3 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[10px] font-semibold">
                                {subject.name}
                              </p>

                              <p className="mt-1 text-[9px] text-black/30">
                                Semester {subject.semester}
                              </p>
                            </div>

                            <span className="rounded-full bg-black/[0.05] px-2 py-1 text-[8px] font-semibold text-black/40">
                              No data yet
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>

              </section>

              {/* AI CARD */}
              <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 to-indigo-700 p-7 text-white">

                <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

                <div className="relative">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-sm">
                    ✦
                  </div>

                  <p className="mt-7 text-[10px] font-medium uppercase tracking-[0.16em] text-white/45">
                    AI Teaching Studio
                  </p>

                  <h3 className="mt-3 text-2xl font-bold tracking-[-0.035em]">
                    Teach differently.
                  </h3>

                  <p className="mt-3 text-xs leading-5 text-white/45">
                    Let AI analyze a topic and suggest a classroom strategy,
                    activities and time plan.
                  </p>

                  <button className="mt-7 rounded-xl bg-white px-4 py-3 text-xs font-semibold text-black transition hover:-translate-y-0.5">
                    Open Teaching Studio →
                  </button>

                </div>

              </section>

            </div>

            {/* RECENT PLANS */}
            <section className="mt-10 rounded-3xl border border-black/[0.06] bg-white p-6 md:p-7">

              <div className="flex items-center justify-between">

                <div>
                  <h2 className="font-semibold">
                    Recently created teaching plans
                  </h2>

                  <p className="mt-1 text-xs text-black/40">
                    Your latest AI-assisted teaching strategies.
                  </p>
                </div>

                <button className="text-xs font-medium text-black/40 hover:text-black">
                  View all →
                </button>

              </div>

              <div className="mt-6 grid gap-3 md:grid-cols-3">

                {[
                  ["Arrays", "Data Structures", "50 min"],
                  ["SQL Joins", "Database Systems", "45 min"],
                  ["OSI Model", "Computer Networks", "60 min"],
                ].map(([topic, subject, duration]) => (

                  <button
                    key={topic}
                    className="group rounded-2xl border border-black/[0.05] p-4 text-left transition hover:border-black/10 hover:bg-black/[0.02]"
                  >

                    <div className="flex items-center justify-between">

                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-xs text-violet-600">
                        ✦
                      </span>

                      <span className="text-[10px] text-black/25">
                        {duration}
                      </span>

                    </div>

                    <p className="mt-4 text-sm font-semibold">
                      {topic}
                    </p>

                    <p className="mt-1 text-[10px] text-black/35">
                      {subject}
                    </p>

                    <p className="mt-4 text-[10px] font-medium text-black/35 transition group-hover:text-black">
                      Open plan →
                    </p>

                  </button>

                ))}

              </div>

            </section>

          </div>
        </section>
      </div>
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden">

          {/* BACKDROP */}
          <button
            aria-label="Close navigation"
            onClick={() => setMobileSidebarOpen(false)}
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          />


        </div>
      )}
    </main>

  );
}
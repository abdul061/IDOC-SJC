"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getStudentSubjectDetails } from "@/services/studentSubject.service";

interface SyllabusTopic {
  _id?: string;
  id?: string;
  title?: string;
  name?: string;
  topic?: string;
  description?: string;
  content?: string;
}

interface SyllabusUnit {
  _id?: string;
  number: number;
  title?: string;
  description?: string;
  completed?: number;
  total?: number;
  subtopics?: (SyllabusTopic | string)[];
  topics?: (SyllabusTopic | string)[];
  contents?: (SyllabusTopic | string)[];
}

interface SubjectDetail {
  _id?: string;
  name?: string;
  code?: string;
  semester?: string | number;
  year?: string | number;
  description?: string;
}

interface SyllabusDetail {
  units?: SyllabusUnit[];
}

export default function StudentSubjectPage() {
  const params = useParams();
  const router = useRouter();
  const rawSubjectId = params?.subjectId;
  const subjectId = Array.isArray(rawSubjectId) ? rawSubjectId[0] : rawSubjectId || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFoundState, setNotFoundState] = useState(false);
  const [subject, setSubject] = useState<SubjectDetail | null>(null);
  const [syllabus, setSyllabus] = useState<SyllabusDetail | null>(null);
  const [activeUnit, setActiveUnit] = useState<number>(1);
  const [currentTopicIndex, setCurrentTopicIndex] = useState<number>(0);

  const loadSubject = useCallback(async () => {
    if (!subjectId) {
      setError("Invalid subject ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setNotFoundState(false);

      const data = await getStudentSubjectDetails(subjectId);

      if (!data?.success || !data?.subject) {
        setNotFoundState(true);
        setSubject(null);
        setSyllabus(null);
        return;
      }

      setSubject(data.subject);
      setSyllabus(data.syllabus ?? null);

      const loadedUnits: SyllabusUnit[] = data.syllabus?.units || [];
      if (loadedUnits.length > 0) {
        setActiveUnit(loadedUnits[0].number ?? 1);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load subject details.";
      if (message.toLowerCase().includes("not found")) {
        setNotFoundState(true);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, [subjectId]);

  useEffect(() => {
    loadSubject();
  }, [loadSubject]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f5f7] text-[#17181c] dark:bg-[#0c0d0f] dark:text-white">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-black/20 border-t-black dark:border-white/20 dark:border-t-white" />
          <p className="mt-4 text-xs font-medium text-black/50 dark:text-white/50">
            Loading subject details...
          </p>
        </div>
      </main>
    );
  }

  if (notFoundState || (!error && !subject)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f5f7] px-6 text-[#17181c] dark:bg-[#0c0d0f] dark:text-white">
        <div className="w-full max-w-md rounded-3xl border border-black/[0.07] bg-white p-8 text-center shadow-sm dark:border-white/[0.08] dark:bg-[#151619]">
          <h1 className="text-lg font-bold">Subject not found</h1>
          <p className="mt-2 text-xs leading-5 text-black/45 dark:text-white/45">
            This subject may not exist, may not be assigned to your current semester, or you may not have access to it.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/student/subjects"
              className="rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black/85 dark:bg-white dark:text-black"
            >
              Back to subjects
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f5f7] px-6 text-[#17181c] dark:bg-[#0c0d0f] dark:text-white">
        <div className="w-full max-w-md rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm dark:border-red-900/40 dark:bg-[#151619]">
          <h1 className="text-lg font-bold">Unable to load subject</h1>
          <p className="mt-2 text-xs leading-5 text-red-500">{error}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={loadSubject}
              className="rounded-xl bg-black px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-black/85 dark:bg-white dark:text-black"
            >
              Try again
            </button>
            <Link
              href="/student/subjects"
              className="rounded-xl border border-black/[0.1] px-5 py-2.5 text-xs font-semibold transition hover:bg-black/[0.04] dark:border-white/[0.1]"
            >
              Back to subjects
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const units = syllabus?.units || [];
  const currentUnit =
    units.find((u) => Number(u.number) === Number(activeUnit)) || units[0] || null;
  const topics =
    currentUnit?.subtopics || currentUnit?.topics || currentUnit?.contents || [];
  const currentTopic = topics[currentTopicIndex] ?? null;

  const totalTopicsCount = units.reduce((acc, unit) => {
    const unitTopics = unit?.subtopics || unit?.topics || unit?.contents || [];
    return acc + unitTopics.length;
  }, 0);

  const unitCompleted = currentUnit?.completed ?? 0;
  const unitTotal = currentUnit?.total ?? topics.length;
  const unitPercent =
    unitTotal > 0 ? Math.round((unitCompleted / unitTotal) * 100) : 0;

  const currentTopicLabel =
    typeof currentTopic === "string"
      ? currentTopic
      : currentTopic?.title || currentTopic?.name || currentTopic?.topic || "Start learning";

  return (
    <main className="min-h-screen bg-[#f4f5f7] text-[#17181c] dark:bg-[#0c0d0f] dark:text-white">
      <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f4f5f7]/90 px-6 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0c0d0f]/90 md:px-10">
        <div className="flex items-center gap-4">
          <Link
            href="/student/subjects"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.07] bg-white text-sm transition hover:bg-black hover:text-white dark:border-white/[0.08] dark:bg-white/[0.04] dark:hover:bg-white dark:hover:text-black"
          >
            ←
          </Link>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-black/35 dark:text-white/40">
              {subject?.semester ? `Semester ${subject.semester}` : "Subject"}
            </p>
            <p className="text-sm font-semibold">{subject?.name || "Untitled Subject"}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href={`/student/subjects/${subjectId}/topics`}
            className="rounded-xl bg-black px-4 py-2 text-xs font-semibold text-white transition hover:bg-black/85 dark:bg-white dark:text-black"
          >
            Open Topics Workspace →
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1250px] px-6 py-10 md:px-10">
        <section className="relative overflow-hidden rounded-[28px] bg-[#17181c] p-7 text-white md:p-10">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />
          <div className="relative">
            <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
              <div>
                <div className="mb-5 flex items-center gap-2">
                  {subject?.code && (
                    <span className="rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-medium">
                      {subject.code}
                    </span>
                  )}
                  <span className="rounded-full bg-emerald-400/10 px-3 py-1.5 text-[10px] text-emerald-300">
                    Current
                  </span>
                </div>
                <h1 className="text-4xl font-bold tracking-[-0.05em] md:text-5xl">
                  {subject?.name || "Untitled Subject"}
                </h1>
                <p className="mt-3 max-w-lg text-sm leading-6 text-white/45">
                  {subject?.description ||
                    "Explore units, syllabus topics, and AI-assisted study resources for this subject."}
                </p>
              </div>
              <div className="flex items-center gap-5">
                <div>
                  <p className="text-xs text-white/45">Syllabus</p>
                  <p className="mt-1 text-sm font-medium">
                    {units.length} {units.length === 1 ? "unit" : "units"} · {totalTopicsCount}{" "}
                    {totalTopicsCount === 1 ? "topic" : "topics"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {units.length === 0 ? (
          <section className="mt-6 rounded-[24px] border border-dashed border-black/[0.12] bg-white p-12 text-center dark:border-white/[0.12] dark:bg-[#151619]">
            <h2 className="text-base font-semibold">No approved syllabus yet</h2>
            <p className="mt-2 text-xs text-black/45 dark:text-white/45">
              Your instructor has not published an approved syllabus for this subject yet.
            </p>
          </section>
        ) : (
          <>
            <section className="mt-6 rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619] md:p-7">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Your learning path</h2>
                  <p className="mt-1 text-xs text-black/35 dark:text-white/40">
                    Follow the recommended sequence.
                  </p>
                </div>
                <span className="hidden text-[10px] text-black/30 dark:text-white/30 sm:block">
                  {units.length} {units.length === 1 ? "unit" : "units"}
                </span>
              </div>

              <div className="mt-8 overflow-x-auto pb-2">
                <div className="flex min-w-[650px] gap-2">
                  {units.map((unit, idx) => {
                    const unitNum = unit?.number ?? idx + 1;
                    const isActive = Number(currentUnit?.number ?? 1) === Number(unitNum);
                    return (
                      <button
                        key={unit?._id || unitNum}
                        type="button"
                        onClick={() => {
                          setActiveUnit(unitNum);
                          setCurrentTopicIndex(0);
                        }}
                        className={`relative rounded-xl px-5 py-2.5 text-xs font-semibold transition-all duration-200 ${
                          isActive
                            ? "bg-black text-white shadow-sm dark:bg-white dark:text-black"
                            : "border border-black/[0.06] bg-black/[0.025] text-black/50 hover:border-black/[0.12] hover:bg-black/[0.06] hover:text-black dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-white/50 dark:hover:border-white/[0.12] dark:hover:bg-white/[0.06] dark:hover:text-white"
                        }`}
                      >
                        <span className="mr-1.5 opacity-50">
                          {String(unitNum).padStart(2, "0")}
                        </span>
                        Unit {unitNum}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_330px]">
              <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619] md:p-7">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-black/25 dark:text-white/30">
                        UNIT {currentUnit?.number ?? 1}
                      </span>
                      <span className="h-1 w-1 rounded-full bg-black/20 dark:bg-white/20" />
                      <span className="text-[10px] text-black/30 dark:text-white/40">
                        {unitCompleted}/{unitTotal} complete
                      </span>
                    </div>
                    <h2 className="mt-2 text-2xl font-bold tracking-[-0.035em]">
                      {currentUnit?.title || `Unit ${currentUnit?.number ?? 1}`}
                    </h2>
                    {currentUnit?.description && (
                      <p className="mt-1 text-xs text-black/40 dark:text-white/45">
                        {currentUnit.description}
                      </p>
                    )}
                  </div>
                  <div className="hidden h-10 w-10 items-center justify-center rounded-xl bg-black/[0.04] text-xs font-bold dark:bg-white/[0.06] sm:flex">
                    {unitPercent}%
                  </div>
                </div>

                <div className="mt-8">
                  <div className="mb-4 flex items-end justify-between">
                    <div>
                      <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/30 dark:text-white/30">
                        Unit {currentUnit?.number ?? 1}
                      </p>
                      <h3 className="mt-1 text-lg font-semibold tracking-tight">
                        Topics to learn
                      </h3>
                    </div>
                    <div className="rounded-full bg-black/[0.04] px-3 py-1.5 text-[9px] font-semibold dark:bg-white/[0.06]">
                      {topics.length} {topics.length === 1 ? "topic" : "topics"}
                    </div>
                  </div>

                  {topics.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-black/[0.1] p-8 text-center text-xs text-black/40 dark:border-white/[0.1] dark:text-white/40">
                      No topics listed in this unit yet.
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {topics.map((topic, index) => {
                        const topicName =
                          typeof topic === "string"
                            ? topic
                            : topic?.title || topic?.name || topic?.topic || `Topic ${index + 1}`;
                        const topicDescription =
                          typeof topic === "string"
                            ? ""
                            : topic?.description || topic?.content || "";
                        const topicKey =
                          typeof topic === "string"
                            ? `${currentUnit?.number ?? 1}-${index}`
                            : topic?._id || topic?.id || `${currentUnit?.number ?? 1}-${index}`;

                        return (
                          <button
                            key={topicKey}
                            type="button"
                            onClick={() => {
                              setCurrentTopicIndex(index);
                              router.push(`/student/subjects/${subjectId}/topics`);
                            }}
                            className="group relative overflow-hidden rounded-2xl border border-black/[0.07] bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-black/[0.14] hover:shadow-lg hover:shadow-black/[0.04] dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/[0.15]"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black text-xs font-bold text-white transition-transform duration-200 group-hover:scale-105 dark:bg-white dark:text-black">
                                {String(index + 1).padStart(2, "0")}
                              </div>
                              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.04] text-sm text-black/40 transition-all group-hover:bg-black group-hover:text-white dark:bg-white/[0.06] dark:text-white/40 dark:group-hover:bg-white dark:group-hover:text-black">
                                →
                              </span>
                            </div>
                            <div className="mt-5">
                              <p className="text-sm font-semibold leading-5 tracking-tight">
                                {topicName}
                              </p>
                              {topicDescription && (
                                <p className="mt-2 line-clamp-2 text-[11px] leading-5 text-black/40 dark:text-white/40">
                                  {topicDescription}
                                </p>
                              )}
                            </div>
                            <div className="mt-5 flex items-center justify-between border-t border-black/[0.05] pt-3 dark:border-white/[0.06]">
                              <span className="text-[9px] font-medium uppercase tracking-wider text-black/25 dark:text-white/25">
                                Topic {index + 1}
                              </span>
                              <span className="text-[9px] font-semibold text-black/40 transition-colors group-hover:text-black dark:text-white/40 dark:group-hover:text-white">
                                Start learning
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              <aside className="space-y-6">
                <div className="rounded-[24px] bg-gradient-to-br from-violet-600 to-indigo-700 p-6 text-white shadow-xl shadow-violet-500/10">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                    →
                  </div>
                  <p className="mt-7 text-[10px] font-medium uppercase tracking-[0.15em] text-white/45">
                    Continue with
                  </p>
                  <h3 className="mt-2 text-xl font-semibold tracking-tight">
                    {currentTopicLabel}
                  </h3>
                  <p className="mt-2 text-xs leading-5 text-white/60">
                    Open the interactive learning workspace for AI explanations, notes, and recall checks.
                  </p>
                  <button
                    type="button"
                    onClick={() => router.push(`/student/subjects/${subjectId}/topics`)}
                    className="mt-6 w-full rounded-xl bg-white py-3 text-xs font-semibold text-black transition hover:scale-[1.01]"
                  >
                    Continue →
                  </button>
                </div>

                <div className="rounded-[24px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619]">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                    Subject information
                  </p>
                  <div className="mt-5 space-y-4">
                    <div className="flex justify-between">
                      <span className="text-xs text-black/40 dark:text-white/40">Subject code</span>
                      <span className="text-xs font-medium">{subject?.code || "—"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-xs text-black/40 dark:text-white/40">Semester</span>
                      <span className="text-xs font-medium">{subject?.semester ?? "—"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-xs text-black/40 dark:text-white/40">Units</span>
                      <span className="text-xs font-medium">
                        {String(units.length).padStart(2, "0")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-xs text-black/40 dark:text-white/40">Topics</span>
                      <span className="text-xs font-medium">
                        {String(totalTopicsCount).padStart(2, "0")}
                      </span>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

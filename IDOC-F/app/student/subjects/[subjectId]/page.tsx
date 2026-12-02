"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getStudentSubjectDetails } from "@/services/studentSubject.service";
import { useRouter } from "next/navigation";
export default function StudentSubjectPage() {
  const { subjectId } = useParams();
const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState<any>(null);
  const [syllabus, setSyllabus] = useState<any>(null);
  const [activeUnit, setActiveUnit] = useState(1);
const [currentTopicIndex, setCurrentTopicIndex] =  useState(0);

  useEffect(() => {
    const load = async () => {
      const data =
        await getStudentSubjectDetails(
          subjectId as string
        );

      setSubject(data.subject);
      setSyllabus(data.syllabus);
      setLoading(false);
    };

    load();
  }, [subjectId]);

  if (loading) {
    return (
      <div className="p-10">
        Loading...
      </div>
    );
  }

  const units = syllabus?.units || [];

  const currentUnit =
    units.find(
      (u: any) => u.number === activeUnit
    ) || units[0];
 
    const topics =
  currentUnit?.subtopics ||
  currentUnit?.topics ||
  currentUnit?.contents ||
  [];

const currentTopic =  topics[currentTopicIndex];
  return (
    <main className="min-h-screen bg-[#f4f5f7] text-[#17181c]">

      {/* TOP NAVIGATION */}
      <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f4f5f7]/90 px-6 backdrop-blur-xl md:px-10">

        <div className="flex items-center gap-4">

          <button
            onClick={() => window.history.back()}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.07] bg-white text-sm transition hover:bg-black hover:text-white"
          >
            ←
          </button>

          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-black/35">
              {subject.semester}
            </p>

            <p className="text-sm font-semibold">
              {subject.name}
            </p>
          </div>

        </div>

        <div className="flex items-center gap-3">

          <button className="hidden rounded-xl border border-black/[0.07] bg-white px-4 py-2 text-xs font-medium sm:block">
            Search ⌘K
          </button>

          <button className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.07] bg-white">
            ♧
          </button>

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-xs font-semibold text-white">
            A
          </div>

        </div>
      </header>

      <div className="mx-auto max-w-[1250px] px-6 py-10 md:px-10">

        {/* SUBJECT HEADER */}
        <section className="relative overflow-hidden rounded-[28px] bg-[#17181c] p-7 text-white md:p-10">

          {/* Decorative circles */}
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />

          <div className="absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

          <div className="relative">

            <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">

              <div>

                <div className="mb-5 flex items-center gap-2">

                  <span className="rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-medium">
                    {subject.code}
                  </span>

                  <span className="rounded-full bg-emerald-400/10 px-3 py-1.5 text-[10px] text-emerald-300">
                    Current
                  </span>

                </div>

                <h1 className="text-4xl font-bold tracking-[-0.05em] md:text-5xl">
                  Data Structures
                </h1>

                <p className="mt-3 max-w-lg text-sm leading-6 text-white/45">
                  Algorithms, data organization and problem-solving
                  techniques.
                </p>

              </div>

              {/* Progress */}
              <div className="flex items-center gap-5">

                <div className="relative h-20 w-20">

                  <svg
                    className="h-20 w-20 -rotate-90"
                    viewBox="0 0 100 100"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="7"
                      className="text-white/10"
                    />

                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray="264"
                      strokeDashoffset="74"
                      className="text-white"
                    />
                  </svg>

                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-bold">
                      72%
                    </span>
                  </div>

                </div>

                <div>
                  <p className="text-xs text-white/35">
                    Course progress
                  </p>

                  <p className="mt-1 text-sm font-medium">
                    23 of 32 topics
                  </p>
                </div>

              </div>

            </div>

          </div>
        </section>

        {/* LEARNING PATH */}
        <section className="mt-6 rounded-[24px] border border-black/[0.06] bg-white p-6 md:p-7">

          <div className="flex items-center justify-between">

            <div>
              <h2 className="text-sm font-semibold">
                Your learning path
              </h2>

              <p className="mt-1 text-xs text-black/35">
                Follow the recommended sequence.
              </p>
            </div>

            <span className="hidden text-[10px] text-black/30 sm:block">
              4 units
            </span>

          </div>

 <div className="mt-8 overflow-x-auto pb-2">
  <div className="flex min-w-[650px] gap-2">

    {units.map((unit: any) => {
      const isActive =
        activeUnit === unit.number;

      return (
        <button
          key={unit.number}
          type="button"
          onClick={() =>
            setActiveUnit(unit.number)
          }
          className={`
            relative rounded-xl px-5 py-2.5
            text-xs font-semibold
            transition-all duration-200
            ${
              isActive
                ? `
                  bg-black
                  text-white
                  shadow-sm
                  dark:bg-white
                  dark:text-black
                `
                : `
                  border
                  border-black/[0.06]
                  bg-black/[0.025]
                  text-black/50
                  hover:border-black/[0.12]
                  hover:bg-black/[0.06]
                  hover:text-black
                  dark:border-white/[0.07]
                  dark:bg-white/[0.03]
                  dark:text-white/50
                  dark:hover:border-white/[0.12]
                  dark:hover:bg-white/[0.06]
                  dark:hover:text-white
                `
            }
          `}
        >
          {/* ACTIVE INDICATOR */}
          {isActive && (
            <span
              className="
                absolute
                bottom-0
                left-1/2
                h-[2px]
                w-5
                -translate-x-1/2
                rounded-full
                bg-white/60
                dark:bg-black/40
              "
            />
          )}

          <span className="mr-1.5 opacity-50">
            {String(unit.number).padStart(2, "0")}
          </span>

          Unit {unit.number}
        </button>
      );
    })}

  </div>
</div>

        </section>

        {/* CONTENT AREA */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_330px]">

          {/* UNITS / TOPICS */}
          <section className="rounded-[24px] border border-black/[0.06] bg-white p-6 md:p-7">

            <div className="flex items-start justify-between">

              <div>

                <div className="flex items-center gap-2">

                  <span className="text-[10px] font-bold text-black/25">
                    UNIT {currentUnit.number}
                  </span>

                  <span className="h-1 w-1 rounded-full bg-black/20" />

                  <span className="text-[10px] text-black/30">
                    {currentUnit.completed}/{currentUnit.total} complete
                  </span>

                </div>

                <h2 className="mt-2 text-2xl font-bold tracking-[-0.035em]">
                  {currentUnit.title}
                </h2>

                <p className="mt-1 text-xs text-black/40">
                  {currentUnit.description}
                </p>

              </div>

              <div className="hidden h-10 w-10 items-center justify-center rounded-xl bg-black/[0.04] text-xs font-bold sm:flex">
                {Math.round(
                  (currentUnit.completed / currentUnit.total) * 100
                )}
                %
              </div>

            </div>

            {/* TOPICS */}
            {/* TOPICS */}
            <div className="mt-8">

              <div className="mb-4 flex items-end justify-between">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/30 dark:text-white/30">
                    Unit {currentUnit.number}
                  </p>

                  <h3 className="mt-1 text-lg font-semibold tracking-tight">
                    Topics to learn
                  </h3>

                  <p className="mt-1 text-xs text-black/40 dark:text-white/40">
                    Explore the concepts covered in this unit.
                  </p>
                </div>

                <div className="rounded-full bg-black/[0.04] px-3 py-1.5 text-[9px] font-semibold dark:bg-white/[0.06]">
                  {
                    (
                      currentUnit.subtopics ||
                      currentUnit.topics ||
                      currentUnit.contents ||
                      []
                    ).length
                  } topics
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {(
                  currentUnit.subtopics ||
                  currentUnit.topics ||
                  currentUnit.contents ||
                  []
                ).map((topic: any, index: number) => {

                  const topicName =
                    typeof topic === "string"
                      ? topic
                      : topic.title ||
                      topic.name ||
                      topic.topic ||
                      `Topic ${index + 1}`;

                  const topicDescription =
                    typeof topic === "string"
                      ? ""
                      : topic.description ||
                      topic.content ||
                      "";

                  return (
                    <button
                      key={
                        topic._id ||
                        topic.id ||
                        `${currentUnit.number}-${index}`
                      }
                      type="button"
                      className="group relative overflow-hidden rounded-2xl border border-black/[0.07] bg-white p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-black/[0.14] hover:shadow-lg hover:shadow-black/[0.04] dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-white/[0.15]"
                    >

                      {/* TOP ROW */}
                      <div className="flex items-start justify-between">

                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-black text-xs font-bold text-white transition-transform duration-200 group-hover:scale-105 dark:bg-white dark:text-black">
                          {String(index + 1).padStart(2, "0")}
                        </div>

                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.04] text-sm text-black/40 transition-all group-hover:bg-black group-hover:text-white dark:bg-white/[0.06] dark:text-white/40 dark:group-hover:bg-white dark:group-hover:text-black">
                          →
                        </span>

                      </div>

                      {/* TITLE */}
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

                      {/* FOOTER */}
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

            </div>

          </section>

          {/* RIGHT SIDE */}
          <aside className="space-y-6">

            {/* CONTINUE */}
            <div className="rounded-[24px] bg-gradient-to-br from-violet-600 to-indigo-700 p-6 text-white shadow-xl shadow-violet-500/10">

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                →
              </div>

              <p className="mt-7 text-[10px] font-medium uppercase tracking-[0.15em] text-white/45">
                Continue with
              </p>

              <h3 className="mt-2 text-xl font-semibold tracking-tight">
                   {currentTopic?.title ||
        currentTopic?.name ||
        `Topic ${currentTopicIndex + 1}`}
              </h3>

              <p className="mt-2 text-xs leading-5 text-white/45">
                You're currently learning this topic.
              </p>

              <button
              onClick={() => {
  router.push(
    `/student/subjects/${subjectId}/topics`
  );
}}
              className="mt-6 w-full rounded-xl bg-white py-3 text-xs font-semibold text-black transition hover:scale-[1.01]">
                Continue →
              </button>

            </div>

            {/* AI INSIGHT */}
            <div className="rounded-[24px] border border-violet-500/10 bg-gradient-to-br from-violet-50 to-white p-6">

              <div className="flex items-center gap-2">

                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-sm text-white">
                  ✦
                </div>

                <div>
                  <p className="text-xs font-semibold">
                    AI Insight
                  </p>

                  <p className="text-[10px] text-black/30">
                    Learning recommendation
                  </p>
                </div>

              </div>

              <p className="mt-6 text-sm font-medium leading-6">
                Before moving to Trees, make sure you're comfortable with
                linked structures and recursion.
              </p>

              <button className="mt-5 text-xs font-semibold text-violet-600">
                View learning guide →
              </button>

            </div>

            {/* SUBJECT INFO */}
            <div className="rounded-[24px] border border-black/[0.06] bg-white p-6">

              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                Subject information
              </p>

              <div className="mt-5 space-y-4">

                <div className="flex justify-between">
                  <span className="text-xs text-black/40">
                    Subject code
                  </span>

                  <span className="text-xs font-medium">
                    CS204
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-xs text-black/40">
                    Semester
                  </span>

                  <span className="text-xs font-medium">
                    02
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-xs text-black/40">
                    Units
                  </span>

                  <span className="text-xs font-medium">
                    04
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-xs text-black/40">
                    Topics
                  </span>

                  <span className="text-xs font-medium">
                    32
                  </span>
                </div>

              </div>

            </div>

          </aside>

        </div>

      </div>

    </main>
  );
}
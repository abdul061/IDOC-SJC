"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

type Tab = "course" | "topics" | "notes" | "ai" | "question-papers";

export default function SubjectWorkspacePage() {
  const params = useParams();
  const subjectId = params.subjectId as string;

  const [activeTab, setActiveTab] = useState<Tab>("course");

  const [courseGenerated, setCourseGenerated] = useState(false);
  const [notesGenerated, setNotesGenerated] = useState(false);

  const topics = [
    {
      id: 1,
      number: "01",
      title: "Introduction to Web Technology",
      subtopics: 4,
      completed: true,
    },
    {
      id: 2,
      number: "02",
      title: "HTML and Web Structure",
      subtopics: 6,
      completed: true,
    },
    {
      id: 3,
      number: "03",
      title: "CSS and Responsive Design",
      subtopics: 5,
      completed: false,
    },
    {
      id: 4,
      number: "04",
      title: "JavaScript Fundamentals",
      subtopics: 8,
      completed: false,
    },
  ];

  return (
    <main className="min-h-screen bg-[#f7f7f5] text-[#111216] dark:bg-[#0c0d0f] dark:text-white">

      {/* HEADER */}

      <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f7f7f5]/90 px-5 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0c0d0f]/90 md:px-10">

        <div className="flex items-center gap-4">

          <Link
            href="/staff/subjects"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/[0.07] bg-white text-sm transition hover:bg-black hover:text-white dark:border-white/[0.07] dark:bg-white/[0.04] dark:hover:bg-white dark:hover:text-black"
          >
            ←
          </Link>

          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/30 dark:text-white/30">
              Subject workspace
            </p>

            <h1 className="mt-1 text-sm font-semibold">
              Web Technology
            </h1>
          </div>

        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-xs font-bold text-white dark:bg-white dark:text-black">
          P
        </div>

      </header>

      <div className="mx-auto max-w-[1400px] px-5 py-8 md:px-10">

        {/* SUBJECT HEADER */}

        <section className="rounded-[30px] bg-[#171717] p-7 text-white dark:bg-[#18191c] md:p-9">

          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">

            <div>

              <div className="inline-flex rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55">
                BCA-B · 3rd Year · Semester 5
              </div>

              <h2 className="mt-5 text-3xl font-bold tracking-[-0.05em] md:text-5xl">
                Web Technology
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-6 text-white/40">
                Create and manage course content, topics,
                AI-generated notes and PDF material for this
                subject.
              </p>

            </div>

            <div className="text-left lg:text-right">

              <p className="text-[9px] uppercase tracking-[0.15em] text-white/30">
                Subject ID
              </p>

              <p className="mt-1 font-mono text-xs text-white/60">
                {subjectId}
              </p>

            </div>

          </div>

        </section>

        {/* NAVIGATION */}

        <div className="mt-7 overflow-x-auto">

          <div className="flex min-w-max gap-2">

            <TabButton
              active={activeTab === "course"}
              onClick={() => setActiveTab("course")}
            >
              Course
            </TabButton>

            <TabButton
              active={activeTab === "topics"}
              onClick={() => setActiveTab("topics")}
            >
              Topics
            </TabButton>

            <TabButton
              active={activeTab === "notes"}
              onClick={() => setActiveTab("notes")}
            >
              Notes
            </TabButton>

            <TabButton
              active={activeTab === "ai"}
              onClick={() => setActiveTab("ai")}
            >
              ✦ AI Assistant
 </TabButton>
            <TabButton
              active={activeTab === "question-papers"}
              onClick={() => setActiveTab("question-papers")}
            >Question Papers
            </TabButton>

          </div>

        </div>

        {/* COURSE */}

        {activeTab === "course" && (

          <section className="mt-6">

            <div className="grid gap-5 lg:grid-cols-[1fr_330px]">

              {/* COURSE CONTENT */}

              <div className="rounded-[26px] border border-black/[0.07] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619] md:p-7">

                <div className="flex items-start justify-between gap-4">

                  <div>

                    <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-black/25 dark:text-white/25">
                      Course
                    </p>

                    <h2 className="mt-2 text-xl font-bold">
                      Web Technology
                    </h2>

                    <p className="mt-2 text-xs leading-5 text-black/35 dark:text-white/35">
                      Complete course structure for BCA-B,
                      3rd Year, Semester 5.
                    </p>

                  </div>

                  <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[9px] font-semibold text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                    Active
                  </span>

                </div>

                <div className="mt-7 space-y-2">

                  {topics.map((topic) => (

                    <div
                      key={topic.id}
                      className="flex items-center gap-4 rounded-2xl border border-black/[0.05] p-4 dark:border-white/[0.05]"
                    >

                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.05] font-mono text-[9px] font-semibold dark:bg-white/[0.06]">
                        {topic.number}
                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="text-xs font-semibold">
                          {topic.title}
                        </p>

                        <p className="mt-1 text-[9px] text-black/30 dark:text-white/30">
                          {topic.subtopics} subtopics
                        </p>

                      </div>

                      <span className="text-[9px] font-semibold">
                        {topic.completed ? "Done" : "Pending"}
                      </span>

                    </div>

                  ))}

                </div>

              </div>

              {/* AI COURSE CARD */}

              <div className="rounded-[26px] bg-[#171717] p-6 text-white dark:bg-[#18191c]">

                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-black">
                  ✦
                </div>

                <p className="mt-6 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/30">
                  AI Course Builder
                </p>

                <h3 className="mt-2 text-lg font-bold">
                  Build the course with AI
                </h3>

                <p className="mt-2 text-xs leading-5 text-white/35">
                  Generate a course structure from the
                  subject syllabus and refine it before
                  publishing.
                </p>

                <button
                  onClick={() => setCourseGenerated(true)}
                  className="mt-6 w-full rounded-xl bg-white px-4 py-3 text-[10px] font-semibold text-black transition hover:bg-white/90"
                >
                  {courseGenerated
                    ? "Course Generated ✓"
                    : "Generate Course with AI"}
                </button>

                <button className="mt-2 w-full rounded-xl border border-white/10 px-4 py-3 text-[10px] font-semibold text-white/60 transition hover:bg-white/5 hover:text-white">
                  Edit Course
                </button>

                <button className="mt-2 w-full rounded-xl border border-white/10 px-4 py-3 text-[10px] font-semibold text-white/60 transition hover:bg-white/5 hover:text-white">
                  Export Course PDF
                </button>

              </div>

            </div>

          </section>

        )}

        {/* TOPICS */}

        {activeTab === "topics" && (

          <section className="mt-6 rounded-[26px] border border-black/[0.07] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619] md:p-7">

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

              <div>

                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-black/25 dark:text-white/25">
                  Subject topics
                </p>

                <h2 className="mt-2 text-xl font-bold">
                  Course topics
                </h2>

              </div>

              <div className="flex gap-2">

                <button className="rounded-xl border border-black/[0.07] px-4 py-2.5 text-[9px] font-semibold dark:border-white/[0.07]">
                  + Add Topic
                </button>

                <button className="rounded-xl bg-black px-4 py-2.5 text-[9px] font-semibold text-white dark:bg-white dark:text-black">
                  ✦ Generate with AI
                </button>

              </div>

            </div>

            <div className="mt-7 space-y-3">

              {topics.map((topic) => (

                <div
                  key={topic.id}
                  className="group flex items-center gap-4 rounded-2xl border border-black/[0.05] p-5 dark:border-white/[0.05]"
                >

                  <span className="font-mono text-[10px] text-black/25 dark:text-white/25">
                    {topic.number}
                  </span>

                  <div className="min-w-0 flex-1">

                    <h3 className="text-sm font-semibold">
                      {topic.title}
                    </h3>

                    <p className="mt-1 text-[9px] text-black/30 dark:text-white/30">
                      {topic.subtopics} subtopics
                    </p>

                  </div>

                  <button className="rounded-xl bg-black/[0.05] px-3 py-2 text-[9px] font-semibold hover:bg-black hover:text-white dark:bg-white/[0.06] dark:hover:bg-white dark:hover:text-black">
                    Edit
                  </button>

                </div>

              ))}

            </div>

          </section>

        )}

        {/* NOTES */}

        {activeTab === "notes" && (

          <section className="mt-6">

            <div className="rounded-[26px] border border-black/[0.07] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619] md:p-7">

              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

                <div>

                  <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-black/25 dark:text-white/25">
                    Subject notes
                  </p>

                  <h2 className="mt-2 text-xl font-bold">
                    AI generated notes
                  </h2>

                  <p className="mt-2 text-xs text-black/35 dark:text-white/35">
                    Generate notes for individual topics,
                    edit them and export them as PDFs.
                  </p>

                </div>

                <button
                  onClick={() => setNotesGenerated(true)}
                  className="rounded-xl bg-black px-5 py-3 text-[9px] font-semibold text-white dark:bg-white dark:text-black"
                >
                  {notesGenerated
                    ? "Notes Generated ✓"
                    : "✦ Generate Notes"}
                </button>

              </div>

              <div className="mt-7 space-y-3">

                {topics.map((topic) => (

                  <div
                    key={topic.id}
                    className="flex flex-col gap-4 rounded-2xl border border-black/[0.05] p-5 sm:flex-row sm:items-center dark:border-white/[0.05]"
                  >

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-black text-[9px] font-bold text-white dark:bg-white dark:text-black">
                      PDF
                    </div>

                    <div className="min-w-0 flex-1">

                      <h3 className="text-xs font-semibold">
                        {topic.title}
                      </h3>

                      <p className="mt-1 text-[9px] text-black/30 dark:text-white/30">
                        AI-generated study material
                      </p>

                    </div>

                    <div className="flex gap-2">

                      <button className="rounded-xl bg-black/[0.05] px-3 py-2 text-[9px] font-semibold dark:bg-white/[0.06]">
                        Edit
                      </button>

                      <button className="rounded-xl bg-black px-3 py-2 text-[9px] font-semibold text-white dark:bg-white dark:text-black">
                        Download PDF
                      </button>

                    </div>

                  </div>

                ))}

              </div>

            </div>

          </section>

        )}

        {/* AI ASSISTANT */}

        {activeTab === "ai" && (

          <section className="mt-6">

            <div className="rounded-[30px] bg-[#171717] p-7 text-white dark:bg-[#18191c] md:p-9">

              <div className="max-w-2xl">

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-black">
                  ✦
                </div>

                <p className="mt-7 text-[9px] font-semibold uppercase tracking-[0.18em] text-white/30">
                  Acadia AI
                </p>

                <h2 className="mt-2 text-3xl font-bold tracking-tight">
                  What do you want to create?
                </h2>

                <p className="mt-3 text-sm leading-6 text-white/35">
                  Ask AI to create course structures, topics,
                  notes or teaching material for this subject.
                </p>

              </div>

              <div className="mt-8 grid gap-3 md:grid-cols-2">

                <AIOption
                  title="Create a course"
                  description="Generate a complete course structure."
                />

                <AIOption
                  title="Create topics"
                  description="Generate topics and subtopics."
                />

                <AIOption
                  title="Create notes"
                  description="Generate detailed study notes."
                />

                <AIOption
                  title="Create PDF"
                  description="Turn material into a downloadable PDF."
                />

              </div>

              <div className="mt-6">

                <textarea
                  placeholder="Tell Acadia AI what you want to create..."
                  className="min-h-[130px] w-full resize-none rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-xs text-white outline-none placeholder:text-white/20 focus:border-white/20"
                />

                <button className="mt-3 rounded-xl bg-white px-5 py-3 text-[10px] font-semibold text-black">
                  Generate with AI →
                </button>

              </div>

            </div>

          </section>

        )}

      </div>

    </main>
  );
}


/* TAB BUTTON */

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        rounded-xl
        px-4 py-2.5
        text-[10px]
        font-semibold
        transition

        ${
          active
            ? "bg-black text-white dark:bg-white dark:text-black"
            : "bg-white text-black/40 hover:text-black dark:bg-white/[0.05] dark:text-white/40 dark:hover:text-white"
        }
      `}
    >
      {children}
    </button>
  );
}


/* AI OPTION */

function AIOption({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <button className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left transition hover:bg-white/[0.08]">

      <div className="flex items-center justify-between">

        <h3 className="text-xs font-semibold">
          {title}
        </h3>

        <span className="text-white/30">
          →
        </span>

      </div>

      <p className="mt-2 text-[9px] leading-5 text-white/30">
        {description}
      </p>

    </button>
  );
}
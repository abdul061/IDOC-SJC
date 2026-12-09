"use client";

import { useMemo, useState, useEffect } from "react";
import { apiClient } from "@/lib/apiClient";
import { useRouter } from "next/navigation";

interface TeachingPlansResponse {
  success: boolean;
  teachingPlans: TeachingPlan[];
  message?: string;
}

export async function getMyTeachingPlans(): Promise<
  TeachingPlan[]
> {
  const data = (await apiClient(
    "/api/teaching-plans/my",
    {
      method: "GET",
    }
  )) as TeachingPlansResponse;

  if (!data.success) {
    throw new Error(
      data.message ||
      "Failed to fetch teaching plans"
    );
  }

  return data.teachingPlans;
}

type TeachingPlan = {
  _id: string;

  subject: {
    _id: string;
    name: string;
    code?: string;
  };

  subjectName: string;
  unit: string;
  topic: string;
  subtopic: string;
  duration: number;
  level: string;

  plan: {
    methodology: {
      title: string;
      description: string;
    };

    minutePlan: {
      time: string;
      title: string;
      description: string;
    }[];

    activity: {
      title: string;
      description: string;
      whyItWorks: string;
    };

    focus: {
      label: string;
      value: string;
    }[];

    difficulties: string[];
    assessment: string[];
    explanation: string;
    examples: string[];
  };

  createdAt: string;
  updatedAt: string;
};


export default function SavedPlansPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<TeachingPlan[]>([]);
  const aiCount = plans.length;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");

  const [subjectFilter, setSubjectFilter] = useState("All");

  const [selectedPlan, setSelectedPlan] = useState<TeachingPlan | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState("");

  const [subject, setSubject] = useState("Web Technology");

  const [topic, setTopic] = useState("");

  const [duration, setDuration] = useState("2 Hours");

  const subjects = [
    "Web Technology",
    "Database Management System",
    "Java Programming",
  ];
  useEffect(() => {
    async function loadPlans() {
      try {
        setLoading(true);
        setError(null);

        const data = await getMyTeachingPlans();

        setPlans(data);
      } catch (error) {
        console.error(
          "Failed to load teaching plans:",
          error
        );
        setError(
          error instanceof Error ? error.message : "Failed to load teaching plans"
        );
      } finally {
        setLoading(false);
      }
    }

    loadPlans();
  }, []);

  const filteredPlans = useMemo(() => {
    return plans.filter((plan: TeachingPlan) => {
      const query = search.toLowerCase();

      const subjectName =
        plan.subject?.name ||
        plan.subjectName ||
        "";

      return (
        subjectName.toLowerCase().includes(query) ||
        (plan.topic || "").toLowerCase().includes(query) ||
        (plan.subtopic || "").toLowerCase().includes(query)
      );
    });
  }, [plans, search]);

  function deletePlan(id: number) {
    setPlans((prev) =>
      prev.filter((plan) => plan._id !== selectedPlanId),
    );

    setSelectedPlan(null);
  }

  return (
    <main className="min-h-screen bg-[#f7f7f5] text-[#111216] dark:bg-[#0c0d0f] dark:text-white">

      {/* HEADER */}

      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#f7f7f5]/90 px-5 py-5 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0c0d0f]/90 md:px-10">

        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">

          <div>

            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/30 dark:text-white/30">
              Teaching workspace
            </p>

            <h1 className="mt-1 text-xl font-bold tracking-tight">
              Saved plans
            </h1>

            <p className="mt-1 text-xs text-black/35 dark:text-white/35">
              Reuse and manage your teaching plans.
            </p>

          </div>

          <div className="flex gap-2">

            <button
              onClick={() => setShowCreate(true)}
              className="rounded-xl bg-black px-4 py-2.5 text-[10px] font-semibold text-white transition hover:-translate-y-0.5 dark:bg-white dark:text-black"
            >
              + New plan
            </button>

          </div>

        </div>

      </header>
      {error && (
        <div className="mx-auto max-w-[1400px] px-5 pt-6 md:px-10">
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-600 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400">
            {error}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1400px] px-5 py-8 md:px-10">

        {/* SUMMARY */}

        <section className="grid gap-3 sm:grid-cols-3">

          <StatCard
            label="Saved plans"
            value={String(plans.length)}
            description="All teaching plans"
          />

          <StatCard
            label="AI generated"
            value={String(aiCount)}
            description="Generated teaching plans"
          />

        </section>

        {/* AI BANNER */}

        <section className="mt-6 overflow-hidden rounded-[28px] bg-[#171717] p-6 text-white dark:bg-[#18191c] md:p-7">

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

            <div className="flex gap-4">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-black">
                ✦
              </div>

              <div>

                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/30">
                  Acadia AI
                </p>

                <h2 className="mt-1 text-lg font-bold">
                  Build a teaching plan faster
                </h2>

                <p className="mt-1 max-w-xl text-xs leading-5 text-white/35">
                  Generate objectives, lesson flow,
                  activities and assessment ideas from
                  your subject and topic.
                </p>

              </div>

            </div>

            <button className="shrink-0 rounded-xl bg-white px-5 py-3 text-[9px] font-semibold text-black">
              Generate with AI →
            </button>

          </div>

        </section>

        {/* PLAN LIBRARY */}

        <section className="mt-6 rounded-[28px] border border-black/[0.07] bg-white p-6 dark:border-white/[0.07] dark:bg-[#151619] md:p-7">

          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">

            <div>

              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-black/25 dark:text-white/25">
                Library
              </p>

              <h2 className="mt-2 text-xl font-bold">
                Your teaching plans
              </h2>

            </div>

            {/* FILTERS */}

            <div className="flex flex-col gap-2 sm:flex-row">

              <input
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Search plans..."
                className="rounded-xl border border-black/[0.07] bg-[#fafafa] px-4 py-2.5 text-[10px] outline-none dark:border-white/[0.07] dark:bg-white/[0.04]"
              />

              <select
                value={subjectFilter}
                onChange={(e) =>
                  setSubjectFilter(e.target.value)
                }
                className="rounded-xl border border-black/[0.07] bg-white px-4 py-2.5 text-[10px] outline-none dark:border-white/[0.07] dark:bg-white/[0.04]"
              >

                <option value="All">
                  All subjects
                </option>

                {subjects.map((item) => (
                  <option
                    key={item}
                    value={item}
                  >
                    {item}
                  </option>
                ))}

              </select>

              {/* <select
                value={filter}
                onChange={(e) =>
                  setFilter(
                    e.target.value as
                    | "All"
                    | PlanStatus,
                  )
                }
                className="rounded-xl border border-black/[0.07] bg-white px-4 py-2.5 text-[10px] outline-none dark:border-white/[0.07] dark:bg-white/[0.04]"
              >

                <option value="All">
                  All status
                </option>

                <option value="Ready">
                  Ready
                </option>

                <option value="Draft">
                  Draft
                </option>

              </select> */}

            </div>

          </div>

          {/* PLAN LIST */}

          <div className="mt-7 space-y-3">

            {filteredPlans.length === 0 ? (

              <div className="rounded-2xl border border-dashed border-black/[0.08] py-16 text-center dark:border-white/[0.08]">

                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-black/[0.04] dark:bg-white/[0.05]">
                  ◌
                </div>

                <p className="mt-4 text-xs font-semibold">
                  No plans found
                </p>

                <p className="mt-1 text-[10px] text-black/30 dark:text-white/30">
                  Try another search or create a new
                  teaching plan.
                </p>

              </div>

            ) : (

              filteredPlans.map((plan) => (

                <div
                  key={plan._id}
                  className="rounded-2xl border border-black/[0.05] p-5 transition hover:border-black/[0.12] hover:shadow-sm dark:border-white/[0.05] dark:hover:border-white/[0.12]"
                >

                  <div className="flex flex-col gap-5 xl:flex-row xl:items-center">

                    {/* PLAN ICON */}

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black text-[10px] font-bold text-white dark:bg-white dark:text-black">

                      <span>✦</span>  "AI Generated"

                    </div>

                    {/* DETAILS */}

                    <div className="min-w-0 flex-1">

                      <div className="flex flex-wrap items-center gap-2">

                        <h3 className="text-sm font-semibold">
                          {plan.topic}
                        </h3>

                        <span
                          className={`rounded-full px-2.5 py-1 text-[8px] font-semibold ${true
                            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
                            : "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
                            }`}
                        >
                          Saved
                        </span>

                      </div>

                      <p className="mt-1 text-[10px] text-black/30 dark:text-white/30">
                        {plan.subjectName}
                        {plan.subtopic
                          ? ` · ${plan.subtopic}`
                          : ""}
                      </p>

                    </div>

                    {/* TOPIC */}

                    <div className="min-w-[160px]">

                      <p className="text-[8px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Topic
                      </p>

                      <p className="mt-1 text-[10px] font-semibold">
                        {plan.topic}
                      </p>

                    </div>

                    {/* DURATION */}

                    <div className="min-w-[90px]">

                      <p className="text-[8px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Duration
                      </p>

                      <p className="mt-1 text-[10px] font-semibold">
                        {plan.duration} min
                      </p>

                    </div>

                    {/* TYPE */}

                    <div className="min-w-[90px]">

                      <p className="text-[8px] uppercase tracking-wider text-black/25 dark:text-white/25">
                        Created by
                      </p>

                      <p className="mt-1 text-[10px] font-semibold">

                        "AI Generated"
                      </p>

                    </div>

                    {/* ACTIONS */}

                    <div className="flex flex-wrap gap-2">

                      <button
                        onClick={() =>
                          setSelectedPlan(plan)
                        }
                        className="rounded-xl bg-black/[0.05] px-3 py-2 text-[9px] font-semibold transition hover:bg-black hover:text-white dark:bg-white/[0.06] dark:hover:bg-white dark:hover:text-black"
                      >
                        Open
                      </button>

                      <button
                        className="rounded-xl border border-black/[0.07] px-3 py-2 text-[9px] font-semibold dark:border-white/[0.07]"
                      >
                        Duplicate
                      </button>

                    </div>

                  </div>

                </div>

              ))

            )}

          </div>

        </section>

      </div>

      {/* OPEN PLAN MODAL */}

      {selectedPlan && (

        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-5 backdrop-blur-md">

          <div className="max-h-[90vh] w-full max-w-[650px] overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl dark:bg-[#151619] md:p-7">

            <div className="flex items-start justify-between">

              <div>

                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-black/25 dark:text-white/25">
                  Teaching plan
                </p>

                <h2 className="mt-2 text-xl font-bold">
                  {selectedPlan.topic}
                </h2>

                <p className="mt-1 text-[10px] text-black/30 dark:text-white/30">
                  {selectedPlan.subjectName}
                  {selectedPlan.subtopic
                    ? ` · ${selectedPlan.subtopic}`
                    : ""}
                </p>

              </div>

              <button
                onClick={() =>
                  setSelectedPlan(null)
                }
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.05] dark:bg-white/[0.06]"
              >
                ×
              </button>

            </div>

            {/* PLAN INFO */}

            <div className="mt-7 grid gap-3 sm:grid-cols-3">

              <InfoBox
                label="Topic"
                value={selectedPlan.topic}
              />

              <InfoBox
                label="Duration"
                value={`${selectedPlan.duration} min`}
              />

              <InfoBox
                label="Created by"
                value="AI Generated"
              />

            </div>

            {/* OBJECTIVES */}

            <div className="mt-7">

              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-black/25 dark:text-white/25">
                Learning objectives
              </p>

              <div className="mt-3 space-y-2">

                {[
                  "Understand the key concepts covered in the topic.",
                  "Explain the concepts using practical examples.",
                  "Apply the knowledge to relevant problems.",
                  "Evaluate student understanding through activities.",
                ].map((objective) => (

                  <div
                    key={objective}
                    className="flex gap-3 rounded-xl bg-black/[0.03] p-3 text-[10px] leading-5 dark:bg-white/[0.04]"
                  >
                    <span>✓</span>
                    {objective}
                  </div>

                ))}

              </div>

            </div>

            {/* LESSON FLOW */}

            <div className="mt-7">
              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-black/25 dark:text-white/25">
                Lesson flow
              </p>

              <div className="mt-3 space-y-2">
                {selectedPlan.plan.minutePlan.map(
                  (step, index) => (
                    <div
                      key={`${step.time}-${index}`}
                      className="rounded-xl border border-black/[0.05] p-3 dark:border-white/[0.05]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-[9px] font-bold">
                          {step.time}
                        </span>

                        <span className="text-[10px] font-semibold">
                          {step.title}
                        </span>
                      </div>

                      <p className="mt-2 text-[10px] leading-5 text-black/45 dark:text-white/45">
                        {step.description}
                      </p>
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="mt-7">
              <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-black/25 dark:text-white/25">
                Methodology
              </p>

              <h3 className="mt-3 text-sm font-semibold">
                {selectedPlan.plan.methodology.title}
              </h3>

              <p className="mt-2 text-[10px] leading-5 text-black/45 dark:text-white/45">
                {selectedPlan.plan.methodology.description}
              </p>
            </div>
            {/* ACTIONS */}

            <div className="mt-7 grid gap-2 sm:grid-cols-3">

              <button className="rounded-xl border border-black/[0.07] py-3 text-[9px] font-semibold dark:border-white/[0.07]">
                Edit plan
              </button>

              <button className="rounded-xl bg-black py-3 text-[9px] font-semibold text-white dark:bg-white dark:text-black">
                Use for Content
              </button>

              <button
                disabled
                className="rounded-xl border border-red-200 py-3 text-[9px] font-semibold text-red-500 dark:border-red-500/20"
              >
                Delete
              </button>

            </div>

          </div>

        </div>

      )}

      {/* CREATE PLAN MODAL */}

      {showCreate && (

        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-5 backdrop-blur-md">

          <div className="w-full max-w-[500px] rounded-[28px] bg-white p-6 shadow-2xl dark:bg-[#151619] md:p-7">

            <div className="flex items-center justify-between">

              <h2 className="text-lg font-bold">
                New teaching plan
              </h2>

              <button
                onClick={() =>
                  setShowCreate(false)
                }
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/[0.05] dark:bg-white/[0.06]"
              >
                ×
              </button>

            </div>

            <div className="mt-6 space-y-4">

              <Input
                label="Plan title"
                value={title}
                onChange={setTitle}
                placeholder="Example: HTML Fundamentals"
              />

              <div>

                <label className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                  Subject
                </label>

                <select
                  value={subject}
                  onChange={(e) =>
                    setSubject(e.target.value)
                  }
                  className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-xs outline-none dark:border-white/[0.08] dark:bg-white/[0.04]"
                >

                  {subjects.map((item) => (
                    <option
                      key={item}
                      value={item}
                    >
                      {item}
                    </option>
                  ))}

                </select>

              </div>

              <Input
                label="Topic"
                value={topic}
                onChange={setTopic}
                placeholder="Example: HTML Forms"
              />

              <div>

                <label className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
                  Duration
                </label>

                <select
                  value={duration}
                  onChange={(e) =>
                    setDuration(e.target.value)
                  }
                  className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-xs outline-none dark:border-white/[0.08] dark:bg-white/[0.04]"
                >

                  <option>1 Hour</option>
                  <option>2 Hours</option>
                  <option>3 Hours</option>
                  <option>4 Hours</option>

                </select>

              </div>

              <button
                onClick={() =>
                  router.push("/staff/teaching-studio")
                }
                className="w-full rounded-xl bg-black py-3 text-[10px] font-semibold text-white dark:bg-white dark:text-black"
              >
                Save teaching plan
              </button>

            </div>

          </div>

        </div>

      )}

    </main>
  );
}


/* STAT */

function StatCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div className="rounded-[22px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.06] dark:bg-[#151619]">

      <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-black/25 dark:text-white/25">
        {label}
      </p>

      <p className="mt-3 text-2xl font-bold">
        {value}
      </p>

      <p className="mt-1 text-[9px] text-black/30 dark:text-white/30">
        {description}
      </p>

    </div>
  );
}


/* INFO */

function InfoBox({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-black/[0.03] p-4 dark:bg-white/[0.04]">

      <p className="text-[8px] uppercase tracking-wider text-black/25 dark:text-white/25">
        {label}
      </p>

      <p className="mt-1 text-[10px] font-semibold">
        {value}
      </p>

    </div>
  );
}


/* INPUT */

function Input({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div>

      <label className="mb-2 block text-[9px] font-semibold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
        {label}
      </label>

      <input
        value={value}
        onChange={(e) =>
          onChange(e.target.value)
        }
        placeholder={placeholder}
        className="w-full rounded-xl border border-black/[0.08] bg-white px-4 py-3 text-xs outline-none placeholder:text-black/25 dark:border-white/[0.08] dark:bg-white/[0.04] dark:placeholder:text-white/20"
      />

    </div>
  );
}
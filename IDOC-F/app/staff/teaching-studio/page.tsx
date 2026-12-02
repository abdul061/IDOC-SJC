"use client";

import {
  generateTeachingPlan,
  type TeachingPlan,
} from "@/services/ai/teachingPlan.service";
import { useState, useEffect } from "react";

import {
  getMyAssignments,
  type AssignedSubject,
} from "@/services/staff/subjectAssignment.service";
import {
  getSyllabusBySubject,
  type Syllabus,
  type SyllabusUnit,
  type SyllabusTopic,
  type SyllabusSubtopic
} from '@/services/ai/syllabus.service'
import { saveTeachingPlan } from "@/services/ai/teachingPlan.service";


export default function TeachingStudio() {
  const [subject, setSubject] = useState("Data Structures");
  const [topic, setTopic] = useState("");
  const [topics, setTopics] = useState<SyllabusTopic[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [duration, setDuration] = useState("50");
  const [level, setLevel] = useState("Intermediate");
  const [analyzing, setAnalyzing] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [plan, setPlan] = useState<TeachingPlan | null>(null);
  const [context, setContext] = useState("");
  const [error, setError] = useState("");
  const [assignedSubjects, setAssignedSubjects] = useState<AssignedSubject[]>([]);
  const [syllabus, setSyllabus] = useState<Syllabus | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<SyllabusUnit | null>(null);
  const [subtopics, setSubtopics] = useState<SyllabusSubtopic[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [subtopic, setSubtopic] = useState("");

  const handleSubjectChange = async (
    value: string
  ) => {
    setSubject(value);

    setSyllabus(null);
    setSelectedUnit(null);
    setTopics([]);
    setTopic("");
    setShowResult(false);

    const selectedSubject = assignedSubjects.find(
      (item) => item.name === value
    );

    if (!selectedSubject?._id) {
      return;
    }

    try {
      setLoadingTopics(true);

      const syllabusData =
        await getSyllabusBySubject(
          selectedSubject._id
        );

      setSyllabus(syllabusData);

      const firstUnit =
        syllabusData.units?.[0];

      if (!firstUnit) {
        return;
      }

      setSelectedUnit(firstUnit);
      setTopics(firstUnit.topics || []);

      if (firstUnit.topics?.length) {
        setTopic(
          firstUnit.topics[0].title
        );
      }
    } catch (error) {
      console.error(
        "Failed to load syllabus:",
        error
      );
    } finally {
      setLoadingTopics(false);
    }
  };

  const handleTopicChange = (value: string) => {
    setTopic(value);
    setSubtopic("");
    setSubtopics([]);
    setShowResult(false);

    const selectedTopic = topics.find(
      (item) => item.title === value
    );

    if (!selectedTopic) {
      return;
    }

    setSubtopics(
      selectedTopic.subtopics || []
    );

    if (selectedTopic.subtopics?.length > 0) {
      setSubtopic(
        selectedTopic.subtopics[0].title
      );
    }
  };

  const handleSaveTeachingPlan = async () => {
    if (!plan) {
      return;
    }

    const selectedSubject =
      assignedSubjects.find(
        (item) => item.name === subject
      );

    if (!selectedSubject?._id) {
      setError("Subject information is missing.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await saveTeachingPlan({
        subjectId: selectedSubject._id,
        subjectName: subject,
        unit: selectedUnit?.title || "",
        topic,
        subtopic,
        duration,
        level,
        plan,
      });

      setSaved(true);
    } catch (error) {
      console.error(
        "Save teaching plan failed:",
        error
      );

      setError(
        error instanceof Error
          ? error.message
          : "Failed to save teaching plan"
      );
    } finally {
      setSaving(false);
    }
  };
  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const assignments = await getMyAssignments();

        setAssignedSubjects(
          assignments
            .filter(
              (assignment) =>
                assignment.isActive &&
                assignment.subject
            )
            .map(
              (assignment) =>
                assignment.subject
            )
        );
      } catch (error) {
        console.error(
          "Failed to load assigned subjects:",
          error
        );
      }
    };

    loadSubjects();
  }, []);

  const analyzeTopic = async () => {
    try {
      setAnalyzing(true);
      setShowResult(false);
      setError("");
      setPlan(null);

      const generatedPlan =
        await generateTeachingPlan({
          subject,
          topic,
          duration,
          level,
          context,
        });

      setPlan(generatedPlan);
      setShowResult(true);
    } catch (error) {
      console.error(
        "Teaching plan generation failed:",
        error
      );

      setError(
        error instanceof Error
          ? error.message
          : "Failed to generate teaching plan"
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#f4f5f7] text-[#17181c]">

      {/* TOP BAR */}
      <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-black/[0.06] bg-[#f4f5f7]/90 px-5 backdrop-blur-xl md:px-10">

        <div className="flex min-w-0 items-center gap-3">

          <button
            onClick={() => window.history.back()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/[0.07] bg-white text-sm transition hover:bg-black hover:text-white"
          >
            ←
          </button>

          <div className="min-w-0">

            <p className="text-[10px] font-medium uppercase tracking-[0.15em] text-black/30">
              Staff workspace
            </p>

            <p className="truncate text-sm font-semibold">
              Teaching Studio
            </p>

          </div>

        </div>

        <div className="flex shrink-0 items-center gap-2">

          <button className="hidden rounded-xl border border-black/[0.07] bg-white px-4 py-2 text-xs font-medium sm:block">
            Saved plans
          </button>

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-xs font-semibold text-white">
            P
          </div>

        </div>

      </header>

      <div className="mx-auto w-full max-w-[1250px] px-5 py-10 md:px-10 md:py-14">

        {/* HEADER */}
        <section className="max-w-3xl">

          <div className="inline-flex items-center gap-2 rounded-full border border-black/[0.06] bg-white px-3 py-1.5 text-[10px] font-medium shadow-sm">

            <span className="flex h-4 w-4 items-center justify-center rounded-md bg-violet-600 text-[8px] text-white">
              ✦
            </span>

            AI Teaching Studio

          </div>

          <h1 className="mt-6 text-4xl font-bold tracking-[-0.05em] md:text-5xl">
            Teach the topic,
            <br />
            <span className="text-black/30">
              not just the content.
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-black/45">
            Select a topic and let the AI recommend how it can be taught
            effectively in a classroom — including activities, examples,
            timing and assessment.
          </p>

        </section>

        {/* INPUT PANEL */}
        <section className="mt-10 rounded-[28px] border border-black/[0.06] bg-white p-6 shadow-[0_10px_40px_rgba(0,0,0,0.025)] md:p-8">

          <div className="flex items-center justify-between">

            <div>

              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-black/30">
                Step 01
              </p>

              <h2 className="mt-2 text-xl font-semibold tracking-tight">
                Tell us what you're teaching
              </h2>

            </div>

            <div className="hidden h-9 w-9 items-center justify-center rounded-xl bg-black/[0.04] text-xs font-bold sm:flex">
              01
            </div>

          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">

            {/* SUBJECT */}
            <div>

              <label className="mb-2 block text-xs font-semibold">
                Subject
              </label>

              <select
                value={subject}
                onChange={(e) => handleSubjectChange(e.target.value)}
                className="w-full appearance-none rounded-xl border border-black/[0.08] bg-[#fafafa] px-4 py-3 text-sm outline-none transition focus:border-black/30"
              >
                {assignedSubjects.map((item) => (
                  <option key={item._id} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>

            </div>
            {/* UNIT */}
            <div>

              <label className="mb-2 block text-xs font-semibold">
                UNIT
              </label>

              <select
                value={selectedUnit?.number ?? ""}
                onChange={(e) => {
                  const unit = syllabus?.units.find(
                    (item) =>
                      item.number === Number(e.target.value)
                  );

                  if (!unit) {
                    return;
                  }

                  setSelectedUnit(unit);
                  setTopics(unit.topics || []);

                  setTopic(
                    unit.topics?.[0]?.title || ""
                  );

                  setShowResult(false);
                }}
                disabled={!syllabus}
                className="w-full rounded-xl border border-black/[0.08] bg-[#fafafa] px-4 py-3 text-sm outline-none transition focus:border-black/30 disabled:opacity-50"
              >
                <option value="">
                  {syllabus
                    ? "Select unit"
                    : "Select subject first"}
                </option>

                {syllabus?.units.map((unit) => (
                  <option
                    key={unit.number}
                    value={unit.number}
                  >
                    {unit.title}
                  </option>
                ))}
              </select>

            </div>
            {/* TOPIC */}
            <div>

              <label className="mb-2 block text-xs font-semibold">
                Topic
              </label>

              <select
                value={topic}
                onChange={(e) => {
                  handleTopicChange(e.target.value)
                }}
                disabled={!selectedUnit || loadingTopics}
                className="w-full rounded-xl border border-black/[0.08] bg-[#fafafa] px-4 py-3 text-sm outline-none transition focus:border-black/30 disabled:opacity-50"
              >
                <option value="">
                  {loadingTopics
                    ? "Loading topics..."
                    : !selectedUnit
                      ? "Select a unit first"
                      : topics.length === 0
                        ? "No topics available"
                        : "Select topic"}
                </option>

                {topics.map((item) => (
                  <option
                    key={item.title}
                    value={item.title}
                  >
                    {item.title}
                  </option>
                ))}
              </select>

            </div>

            {/* SUBTOPIC */}

            <div>

              <label className="mb-2 block text-xs font-semibold">
                Sub-Topic
              </label>

              <select
                value={subtopic}
                onChange={(e) => {
                  setSubtopic(e.target.value);
                  setShowResult(false);
                }}
                disabled={!topic || subtopics.length === 0}
                className="w-full rounded-xl border border-black/[0.08] bg-[#fafafa] px-4 py-3 text-sm outline-none transition focus:border-black/30 disabled:opacity-50"
              >
                <option value="">
                  {!topic
                    ? "Select a topic first"
                    : subtopics.length === 0
                      ? "No subtopics available"
                      : "Select subtopic"}
                </option>

                {subtopics.map((item) => (
                  <option
                    key={item.title}
                    value={item.title}
                  >
                    {item.title}
                  </option>
                ))}
              </select>

            </div>

            {/* DURATION */}
            <div>

              <label className="mb-2 block text-xs font-semibold">
                Available class time
              </label>

              <div className="grid grid-cols-4 gap-2">

                {["30", "45", "50", "60"].map((time) => (

                  <button
                    key={time}
                    onClick={() => setDuration(time)}
                    className={`rounded-xl border py-3 text-xs font-medium transition ${duration === time
                      ? "border-black bg-black text-white"
                      : "border-black/[0.08] bg-[#fafafa] text-black/45 hover:border-black/20"
                      }`}
                  >
                    {time} min
                  </button>

                ))}

              </div>

            </div>

            {/* LEVEL */}
            <div>

              <label className="mb-2 block text-xs font-semibold">
                Student level
              </label>

              <div className="grid grid-cols-3 gap-2">

                {["Beginner", "Intermediate", "Advanced"].map(
                  (item) => (

                    <button
                      key={item}
                      onClick={() => setLevel(item)}
                      className={`rounded-xl border py-3 text-xs font-medium transition ${level === item
                        ? "border-black bg-black text-white"
                        : "border-black/[0.08] bg-[#fafafa] text-black/45 hover:border-black/20"
                        }`}
                    >
                      {item}
                    </button>

                  ),
                )}

              </div>

            </div>

          </div>

          {/* OPTIONAL CONTEXT */}
          <div className="mt-6">

            <label className="mb-2 block text-xs font-semibold">
              Additional context
              <span className="ml-2 font-normal text-black/25">
                Optional
              </span>
            </label>

            <textarea
              value={context}
              onChange={(e) =>
                setContext(e.target.value)
              }
              placeholder="For example: Students already know arrays but struggle with pointers..."
              className="min-h-[110px] w-full resize-none rounded-xl border border-black/[0.08] bg-[#fafafa] px-4 py-3 text-sm leading-6 outline-none transition placeholder:text-black/20 focus:border-black/30"
            />

          </div>

          {/* ANALYZE BUTTON */}
          <div className="mt-7 flex flex-col items-start justify-between gap-4 border-t border-black/[0.06] pt-6 sm:flex-row sm:items-center">

            <div className="flex items-center gap-2 text-[10px] text-black/30">

              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                ✦
              </span>

              Powered by your local AI

            </div>

            <button
              onClick={analyzeTopic}
              disabled={analyzing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-black px-6 py-3.5 text-xs font-semibold text-white transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
            >

              {analyzing ? (
                <>
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Analyzing topic...
                </>
              ) : (
                <>
                  <span>✦</span>
                  Analyze teaching approach
                  <span>→</span>
                </>
              )}

            </button>

          </div>

        </section>

        {/* RESULT */}
        {showResult && (

          <section className="mt-8 animate-[fadeIn_0.4s_ease-out]">
            {error && (
              <div className="mt-6 rounded-2xl border border-red-500/10 bg-red-50 p-4 text-sm text-red-700">
                {error}
              </div>
            )}
            {/* RESULT HEADER */}
            <div className="rounded-[28px] bg-[#111216] p-7 text-white md:p-9">

              <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">

                <div>

                  <div className="flex flex-wrap items-center gap-2">

                    <span className="rounded-full bg-white/10 px-3 py-1.5 text-[10px]">
                      AI ANALYSIS
                    </span>

                    <span className="rounded-full bg-emerald-400/10 px-3 py-1.5 text-[10px] text-emerald-300">
                      Recommended
                    </span>

                  </div>

                  <h2 className="mt-5 text-3xl font-bold tracking-[-0.04em]">
                    {topic}
                  </h2>

                  <p className="mt-2 text-sm text-white/40">
                    {subject} · {duration} minutes · {level} students
                  </p>

                </div>
                <button
                  onClick={handleSaveTeachingPlan}
                  disabled={!plan || saving}
                  className="rounded-xl bg-white px-5 py-3 text-xs font-semibold text-black disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : saved
                      ? "Saved ✓"
                      : "Save teaching plan"}
                </button>

              </div>

            </div>

            {/* RECOMMENDATION */}
            <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">

              <div className="space-y-5">

                {/* METHODOLOGY */}
                <div className="rounded-[24px] border border-black/[0.06] bg-white p-6 md:p-7">

                  <div className="flex items-start gap-4">

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                      ✦
                    </div>

                    <div>

                      <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                        Recommended methodology
                      </p>

                      <h3 className="mt-2 text-xl font-bold tracking-tight">
                        {plan?.methodology.title}
                      </h3>

                      <p className="mt-3 text-sm leading-6 text-black/45">
                        {plan?.methodology.description}
                      </p>

                    </div>

                  </div>

                </div>

                {/* MINUTE PLAN */}
                <div className="rounded-[24px] border border-black/[0.06] bg-white p-6 md:p-7">

                  <div className="flex items-center justify-between">

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                        Minute-by-minute plan
                      </p>

                      <h3 className="mt-2 text-lg font-semibold">
                        {duration}-minute class
                      </h3>
                    </div>

                    <span className="rounded-full bg-black/[0.04] px-3 py-1.5 text-[10px] font-medium">
                      {duration} min
                    </span>

                  </div>

                  <div className="mt-7 space-y-2">

                    {plan?.minutePlan.map((item) => (
                      <div
                        key={`${item.time}-${item.title}`}
                        className="group flex gap-4 rounded-2xl border border-black/[0.05] p-4 transition hover:bg-black/[0.02]"
                      >
                        <span className="w-12 shrink-0 pt-0.5 text-[10px] font-bold text-violet-600">
                          {item.time}
                        </span>

                        <div>
                          <p className="text-xs font-semibold">
                            {item.title}
                          </p>

                          <p className="mt-1 text-[11px] leading-5 text-black/40">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    ))}

                  </div>

                </div>

                {/* ACTIVITY */}
                <div className="rounded-[24px] border border-black/[0.06] bg-white p-6 md:p-7">

                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                    Best classroom activity
                  </p>

                  <h3 className="mt-3 text-xl font-bold">
                    {plan?.activity.title}
                  </h3>

                  <p className="mt-3 text-sm leading-6 text-black/45">
                    {plan?.activity.description}
                  </p>

                  <div className="mt-6 rounded-2xl bg-violet-50 p-5">

                    <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-violet-600">
                      {plan?.activity.whyItWorks}
                    </p>

                    <p className="mt-2 text-xs leading-5 text-violet-950/60">
                      {plan?.activity.whyItWorks}
                    </p>

                  </div>

                </div>

              </div>

              {/* RIGHT COLUMN */}
              <aside className="space-y-5">

                {/* QUICK SUMMARY */}
                <div className="rounded-[24px] border border-black/[0.06] bg-white p-6">

                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                    Teaching focus
                  </p>

                  <div className="mt-5 space-y-4">

                    {[
                      ["Method", "Visual + active learning"],
                      ["Difficulty", "Medium"],
                      ["Interaction", "High"],
                      ["Theory", "Low"],
                    ].map(([label, value]) => (

                      <div
                        key={label}
                        className="flex items-center justify-between gap-3"
                      >

                        <span className="text-xs text-black/35">
                          {label}
                        </span>

                        <span className="text-right text-xs font-medium">
                          {value}
                        </span>

                      </div>

                    ))}

                  </div>

                </div>

                {/* COMMON DIFFICULTIES */}
                <div className="rounded-[24px] border border-orange-500/10 bg-orange-50 p-6">

                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-orange-600">
                    Watch for
                  </p>

                  <h3 className="mt-3 text-sm font-semibold text-orange-950">
                    Common student difficulties
                  </h3>

                  <ul className="mt-4 space-y-3">

                    {plan?.difficulties.map((item) => (
                      <li
                        key={item}
                        className="flex gap-2 text-xs leading-5 text-orange-950/60"
                      >
                        <span>•</span>
                        {item}
                      </li>
                    ))}

                  </ul>

                </div>

                {/* ASSESSMENT */}
                <div className="rounded-[24px] border border-black/[0.06] bg-white p-6">

                  <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-black/30">
                    Quick assessment
                  </p>

                  <p className="mt-3 text-sm font-semibold">
                    Ask students:
                  </p>

                  {plan?.assessment.slice(0, 3).map((question) => (
                    <p
                      key={question}
                      className="mt-3 text-xs leading-5 text-black/45"
                    >
                      {question}
                    </p>
                  ))}

                  <button className="mt-5 text-xs font-semibold text-violet-600">
                    Generate more questions →
                  </button>

                </div>

              </aside>

            </div>

          </section>

        )}

      </div>

    </main>
  );
}
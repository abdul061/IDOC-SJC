"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useParams,
  useRouter,
} from "next/navigation";

import {
  getStudentSubjectDetails,
  generateTopicExplanation,
} from "@/services/studentSubject.service";

import {
  progressService,
  type RecallQuestion,
  type RecallResult,
} from "@/services/progress.service";


type Subtopic = {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  content?: string;
};

type MainTopic = {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  content?: string;
  subtopics?: Subtopic[];
};

type Unit = {
  _id?: string;
  number: number;
  title: string;
  description?: string;
  content?: string;
  topics?: MainTopic[];
  subtopics?: MainTopic[];
};


export default function StudentSubjectPage() {
  const params = useParams();
  const router = useRouter();

  const subjectId =
    params.subjectId as string;
  const getTopicId = (
    unitNumber: number,
    topicIndex: number
  ) => {
    return `${subjectId}-${unitNumber}-${topicIndex}`;
  };


  const getSubtopicId = (
    unitNumber: number,
    topicIndex: number,
    subtopicIndex: number
  ) => {
    return `${subjectId}-${unitNumber}-${topicIndex}-${subtopicIndex}`;
  };

  /* =====================================================
     SUBJECT
  ===================================================== */

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [subject, setSubject] =
    useState<any>(null);

  const [syllabus, setSyllabus] =
    useState<any>(null);

  const [teachingNotes, setTeachingNotes] =
    useState<any[]>([]);


  /* =====================================================
     NAVIGATION
  ===================================================== */

  const [activeUnit, setActiveUnit] =
    useState(1);

  const [activeTopicIndex, setActiveTopicIndex] =
    useState(0);

  const [activeSubtopicIndex, setActiveSubtopicIndex] =
    useState(0);
  const [expandedTopics, setExpandedTopics] =
    useState<Record<string, boolean>>({});

  /* =====================================================
     LEARNING
  ===================================================== */

  const [learningMode, setLearningMode] =
    useState<"teacher" | "ai">("teacher");

  const [aiExplanation, setAiExplanation] =
    useState<any>(null);

  const [aiLoading, setAiLoading] =
    useState(false);

  const [aiError, setAiError] =
    useState("");


  /* =====================================================
     COMPLETION
  ===================================================== */

  const [
    completedTopics,
    setCompletedTopics,
  ] = useState<
    Record<string, boolean>
  >({});
  const [
    completedSubtopics,
    setCompletedSubtopics,
  ] = useState<
    Record<string, boolean>
  >({});

  /* =====================================================
     RECALL
  ===================================================== */

  const [recallOpen, setRecallOpen] =
    useState(false);

  const [recallLoading, setRecallLoading] =
    useState(false);

  const [recallQuestion, setRecallQuestion] =
    useState<RecallQuestion | null>(null);

  const [selectedAnswer, setSelectedAnswer] =
    useState<number | null>(null);

  const [recallResult, setRecallResult] =
    useState<RecallResult | null>(null);

  const [recallError, setRecallError] =
    useState("");


  /* =====================================================
     LOAD SUBJECT
  ===================================================== */

  useEffect(() => {
    const loadSubject = async () => {
      try {
        setLoading(true);
        setError("");

        /*
         * Load subject and saved progress together.
         */
        const [
          subjectResponse,
          savedProgress,
        ] = await Promise.all([
          getStudentSubjectDetails(subjectId),
          progressService.getSubjectProgress(
            subjectId
          ),
        ]);

        console.log(
          "========== SUBJECT LOAD =========="
        );

        console.log(
          "SUBJECT RESPONSE:",
          subjectResponse
        );

        console.log(
          "========== SAVED PROGRESS =========="
        );

        console.log(
          "SAVED PROGRESS:",
          savedProgress
        );


        /* =====================================================
           SUBJECT
        ===================================================== */

        if (!subjectResponse?.success) {
          throw new Error(
            subjectResponse?.message ||
            "Failed to load subject"
          );
        }

        setSubject(
          subjectResponse.subject
        );


        if (subjectResponse.syllabus) {
          setSyllabus(
            subjectResponse.syllabus
          );
        } else if (
          subjectResponse.subject?.syllabus
        ) {
          setSyllabus(
            subjectResponse.subject.syllabus
          );
        }


        setTeachingNotes(
          subjectResponse.teachingNotes || []
        );


        /* =====================================================
           RESTORE SAVED PROGRESS
        ===================================================== */

        const topicProgressMap:
          Record<string, boolean> = {};

        const subtopicProgressMap:
          Record<string, boolean> = {};


        if (Array.isArray(savedProgress)) {

          savedProgress.forEach(
            (item) => {

              if (!item.completed) {
                return;
              }


              /*
               * SUBTOPIC PROGRESS
               */

              if (item.subtopicId) {

                subtopicProgressMap[
                  item.subtopicId
                ] = true;

              }


              /*
               * TOPIC-LEVEL PROGRESS
               */

              if (
                !item.subtopicId &&
                item.topicId
              ) {

                topicProgressMap[
                  item.topicId
                ] = true;

              }

            }
          );

        }


        console.log(
          "RESTORED TOPIC PROGRESS:",
          topicProgressMap
        );

        console.log(
          "RESTORED SUBTOPIC PROGRESS:",
          subtopicProgressMap
        );


        setCompletedTopics(
          topicProgressMap
        );

        setCompletedSubtopics(
          subtopicProgressMap
        );


      } catch (err) {

        console.error(
          "LOAD SUBJECT ERROR:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load subject"
        );

      } finally {

        setLoading(false);

      }
    };


    if (subjectId) {
      loadSubject();
    }

  }, [subjectId]);
  /* =====================================================
     UNITS
  ===================================================== */

  const units: Unit[] =
    syllabus?.units || [];

  const currentUnit =
    units.find(
      (unit) =>
        Number(unit.number) ===
        Number(activeUnit)
    ) || units[0];


  const mainTopics: MainTopic[] =
    currentUnit?.topics ||
    currentUnit?.subtopics ||
    [];


  const currentMainTopic =
    mainTopics[activeTopicIndex];


  const subtopics: Subtopic[] =
    currentMainTopic?.subtopics ||
    [];


  const currentSubtopic =
    subtopics[activeSubtopicIndex];


  const topicTitle =
    currentMainTopic?.title ||
    "";


  const subtopicTitle =
    currentSubtopic?.title ||
    "";


  /* =====================================================
     IDS
  ===================================================== */

  const topicId =
    getTopicId(
      activeUnit,
      activeTopicIndex
    );


  const subtopicId =
    getSubtopicId(
      activeUnit,
      activeTopicIndex,
      activeSubtopicIndex
    );


  const topicKey =
    `${subjectId}-${topicId}`;

  const currentSubtopicKey =
    subtopicId;

  const subtopicCompleted =
    completedSubtopics[
    currentSubtopicKey
    ] === true;

  const topicCompleted =
    completedTopics[
    topicId
    ] === true;

  const completed =
    subtopicCompleted ||
    topicCompleted;


  /* =====================================================
     LOAD AI EXPLANATION
  ===================================================== */

  const loadAIExplanation = async () => {
    try {
      setAiLoading(true);
      setAiError("");

      const subtopicContent =
        currentSubtopic?.description ||
        currentSubtopic?.content ||
        currentMainTopic?.description ||
        currentMainTopic?.content ||
        "";

      const response =
        await generateTopicExplanation({
          subjectId,

          unitTitle:
            currentUnit?.title || "",

          mainTopicTitle:
            currentMainTopic?.title || "",

          subtopicTitle:
            currentSubtopic?.title || "",

          subtopicContent,

          teacherContent: "",
        });

      if (!response?.success) {
        throw new Error(
          response?.message ||
          "Failed to generate explanation"
        );
      }

      setAiExplanation(
        response.explanation
      );
    } catch (err) {
      console.error(err);

      setAiError(
        err instanceof Error
          ? err.message
          : "Failed to generate AI explanation"
      );
    } finally {
      setAiLoading(false);
    }
  };


  /* =====================================================
     CHANGE UNIT
  ===================================================== */

  const changeUnit = (
    unitNumber: number
  ) => {
    setActiveUnit(unitNumber);
    setActiveTopicIndex(0);
    setActiveSubtopicIndex(0);

    setLearningMode("teacher");
    setAiExplanation(null);
    setAiError("");
  };


  /* =====================================================
     CHANGE TOPIC
  ===================================================== */

  const changeTopic = (
    index: number
  ) => {
    setActiveTopicIndex(index);
    setActiveSubtopicIndex(0);

    setLearningMode("teacher");
    setAiExplanation(null);
    setAiError("");

    setRecallOpen(false);
    setRecallQuestion(null);
    setRecallResult(null);
  };


  /* =====================================================
     CHANGE SUBTOPIC
  ===================================================== */

  const changeSubtopic = (
    index: number
  ) => {
    setActiveSubtopicIndex(index);

    setLearningMode("teacher");
    setAiExplanation(null);
    setAiError("");

    setRecallOpen(false);
    setRecallQuestion(null);
    setRecallResult(null);
  };

  const toggleTopic = (index: number) => {
    const topic =
      mainTopics[index];

    const key =
      topic?._id ||
      topic?.id ||
      `${subjectId}-${activeUnit}-${index}`;

    setExpandedTopics((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };
  /* =====================================================
     START RECALL
  ===================================================== */

  const startRecall = async () => {
    try {
      setRecallLoading(true);
      setRecallError("");

      setSelectedAnswer(null);
      setRecallResult(null);

      setRecallOpen(true);

      const content =
        currentSubtopic?.description ||
        currentSubtopic?.content ||
        currentMainTopic?.description ||
        currentMainTopic?.content ||
        "";

      const question =
        await progressService.generateRecallQuestion({
          subjectId,

          topicId,

          subtopicId,

          unitTitle:
            currentUnit.title,

          mainTopicTitle:
            currentMainTopic.title,

          subtopicTitle:
            currentSubtopic?.title ||
            currentMainTopic.title,

          subtopicContent:
            currentSubtopic?.content ||
            "",
        });

      setRecallQuestion(question);
    } catch (err) {
      console.error(err);

      setRecallError(
        err instanceof Error
          ? err.message
          : "Unable to generate recall question"
      );
    } finally {
      setRecallLoading(false);
    }
  };


  /* =====================================================
     SUBMIT RECALL
  ===================================================== */

  const submitRecall = async () => {
    if (
      !recallQuestion ||
      selectedAnswer === null
    ) {
      return;
    }

    try {
      setRecallLoading(true);
      setRecallError("");

      const result =
        await progressService.answerRecallQuestion({
          assessmentId:
            recallQuestion.id,

          answer:
            selectedAnswer,
        });

      setRecallResult(result);
    } catch (err) {
      console.error(err);

      setRecallError(
        err instanceof Error
          ? err.message
          : "Unable to submit answer"
      );
    } finally {
      setRecallLoading(false);
    }
  };


  /* =====================================================
     FINISH TOPIC
  ===================================================== */

  const finishTopic = () => {

    /*
     * Mark current subtopic as completed
     * in local UI state.
     */
    setCompletedSubtopics((prev) => ({
      ...prev,
      [subtopicId]: true,
    }));


    /*
     * Also keep topic-level state if
     * this topic has no subtopics.
     */
    if (!currentSubtopic) {

      setCompletedTopics((prev) => ({
        ...prev,
        [topicId]: true,
      }));

    }


    setRecallOpen(false);
  };


  /* =====================================================
     MARK COMPLETE
  ===================================================== */

  const handleMarkComplete = async () => {
    if (completed) {
      return;
    }

    await startRecall();
  };


  /* =====================================================
     CONTINUE AFTER RECALL
  ===================================================== */

  const continueAfterRecall = () => {
    finishTopic();
  };


  /* =====================================================
     NEXT TOPIC
  ===================================================== */

  const goNextTopic = () => {
    if (
      activeTopicIndex <
      mainTopics.length - 1
    ) {
      setActiveTopicIndex(
        activeTopicIndex + 1
      );

      setActiveSubtopicIndex(0);
      setLearningMode("teacher");
      setAiExplanation(null);
      setAiError("");

      return;
    }


    const currentUnitIndex =
      units.findIndex(
        (unit) =>
          Number(unit.number) ===
          Number(activeUnit)
      );


    if (
      currentUnitIndex >= 0 &&
      currentUnitIndex <
      units.length - 1
    ) {
      const nextUnit =
        units[currentUnitIndex + 1];

      setActiveUnit(
        nextUnit.number
      );

      setActiveTopicIndex(0);
      setActiveSubtopicIndex(0);

      setLearningMode("teacher");
      setAiExplanation(null);
      setAiError("");
    }
  };


  /* =====================================================
     PROGRESS
  ===================================================== */

  /* =====================================================
     PROGRESS
  ===================================================== */

  const totalSubtopics =
    mainTopics.reduce(
      (total, topic) =>
        total +
        (topic.subtopics?.length || 0),
      0
    );


  const completedSubtopicCount =
    mainTopics.reduce(
      (total, topic, topicIndex) => {

        const subtopics =
          topic.subtopics || [];

        const completedForTopic =
          subtopics.filter(
            (_, subtopicIndex) => {

              const id =
                `${subjectId}-${activeUnit}-${topicIndex}-${subtopicIndex}`;

              return (
                completedSubtopics[id] ===
                true
              );

            }
          ).length;

        return (
          total +
          completedForTopic
        );

      },
      0
    );


  const completedTopicCount =
    mainTopics.filter(
      (_, topicIndex) => {

        const id =
          `${subjectId}-${activeUnit}-${topicIndex}`;

        return (
          completedTopics[id] ===
          true
        );

      }
    ).length;


  const completedCount =
    completedSubtopicCount;


  const unitProgress =
    totalSubtopics > 0
      ? Math.round(
        (
          completedSubtopicCount /
          totalSubtopics
        ) * 100
      )
      : mainTopics.length > 0
        ? Math.round(
          (
            completedTopicCount /
            mainTopics.length
          ) * 100
        )
        : 0;


  /* =====================================================
     LOADING
  ===================================================== */

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-xl text-white shadow-lg">
            ✦
          </div>

          <p className="mt-4 text-sm font-semibold text-slate-700">
            Preparing your learning space
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Loading your subject...
          </p>
        </div>
      </main>
    );
  }


  /* =====================================================
     ERROR
  ===================================================== */

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="w-full max-w-md rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            !
          </div>

          <h2 className="mt-5 text-lg font-bold text-slate-900">
            Unable to load subject
          </h2>

          <p className="mt-2 text-xs leading-5 text-slate-400">
            {error}
          </p>

          <button
            onClick={() =>
              window.location.reload()
            }
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }


  if (
    !subject ||
    !currentUnit ||
    !currentMainTopic
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">
          Subject content unavailable
        </p>
      </main>
    );
  }


  /* =====================================================
     PAGE
  ===================================================== */

  return (
    <main className="min-h-screen bg-[#f6f8fc] text-slate-900">

      {/* =================================================
          NAVBAR
      ================================================= */}

      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:px-8">

          <div className="flex items-center gap-4">

            <button
              onClick={() =>
                router.back()
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50"
            >
              ←
            </button>

            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold">
                  {subject.name}
                </p>

                <span className="rounded-full bg-indigo-50 px-2 py-1 text-[8px] font-bold text-indigo-600">
                  {subject.code}
                </span>
              </div>

              <p className="mt-0.5 text-[9px] text-slate-400">
                Year {subject.year} · Semester{" "}
                {subject.semester}
              </p>
            </div>

          </div>


          <div className="hidden items-center gap-3 sm:flex">

            <div className="text-right">
              <p className="text-[8px] font-bold uppercase tracking-wider text-slate-300">
                Unit progress
              </p>

              <p className="mt-0.5 text-xs font-bold text-slate-700">
                {unitProgress}% complete
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-[9px] font-bold text-white">
              {unitProgress}%
            </div>

          </div>

        </div>
      </header>


      {/* =================================================
          MAIN
      ================================================= */}

      <div className="mx-auto max-w-[1440px] px-5 py-8 md:px-8 md:py-10">

        {/* =================================================
            HERO
        ================================================= */}

        <section className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-600 p-7 text-white shadow-xl shadow-indigo-200/40 md:p-10">

          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-white/10" />

          <div className="relative">

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1.5 text-[9px] font-bold">
                UNIT {currentUnit.number}
              </span>

              <span className="rounded-full bg-white/10 px-3 py-1.5 text-[9px] font-medium text-white/80">
                TOPIC{" "}
                {activeTopicIndex + 1}{" "}
                OF {mainTopics.length}
              </span>

              {completed && (
                <span className="rounded-full bg-emerald-400/20 px-3 py-1.5 text-[9px] font-bold text-emerald-100">
                  ✓ COMPLETED
                </span>
              )}
            </div>


            <h1 className="mt-5 max-w-4xl text-3xl font-bold tracking-[-0.04em] md:text-5xl">
              {topicTitle}
            </h1>


            <p className="mt-4 max-w-2xl text-sm leading-7 text-white/70">
              {currentSubtopic?.description ||
                currentMainTopic?.description ||
                "Learn this concept through your teacher's notes, AI explanation and recall practice."}
            </p>


            <div className="mt-7 max-w-md">

              <div className="flex justify-between text-[9px] text-white/60">
                <span>
                  Unit progress
                </span>

                <span>
                  {unitProgress}%
                </span>
              </div>

              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-white transition-all"
                  style={{
                    width: `${unitProgress}%`,
                  }}
                />
              </div>

            </div>

          </div>
        </section>


        {/* =================================================
            UNIT NAVIGATION
        ================================================= */}

        <section className="mt-8">

          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">
                Course units
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Choose where you want to learn
              </p>
            </div>

            <span className="rounded-full bg-white px-3 py-1.5 text-[9px] font-bold text-slate-400 shadow-sm">
              {units.length} units
            </span>
          </div>


          <div className="overflow-x-auto pb-2">
            <div className="flex min-w-max gap-2">

              {units.map((unit) => {
                const active =
                  Number(activeUnit) ===
                  Number(unit.number);

                return (
                  <button
                    key={unit.number}
                    onClick={() =>
                      changeUnit(
                        unit.number
                      )
                    }
                    className={`rounded-xl px-5 py-2.5 text-xs font-semibold transition ${active
                      ? "bg-indigo-600 text-white shadow-md"
                      : "border border-slate-200 bg-white text-slate-500 hover:bg-indigo-50"
                      }`}
                  >
                    Unit {unit.number}
                  </button>
                );
              })}

            </div>
          </div>

        </section>


        {/* =================================================
            CONTENT GRID
        ================================================= */}

        <div className="mt-8 grid gap-7 lg:grid-cols-[minmax(0,1fr)_300px]">

          {/* =================================================
              CONTENT
          ================================================= */}

          <div>

            {/* SOURCE SWITCHER */}

            <div className="mb-5 flex max-w-md rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">

              <button
                onClick={() =>
                  setLearningMode(
                    "teacher"
                  )
                }
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold ${learningMode === "teacher"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400"
                  }`}
              >
                📘 Teacher Notes
              </button>


              <button
                onClick={() => {
                  setLearningMode("ai");

                  if (
                    !aiExplanation &&
                    !aiLoading
                  ) {
                    loadAIExplanation();
                  }
                }}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold ${learningMode === "ai"
                  ? "bg-violet-600 text-white"
                  : "text-slate-400"
                  }`}
              >
                ✨ AI Explanation
              </button>

            </div>


            {/* =================================================
                TEACHER NOTES
            ================================================= */}

            {learningMode === "teacher" && (
              <section className="overflow-hidden rounded-[28px] border border-blue-100 bg-white shadow-sm">

                <div className="bg-gradient-to-r from-blue-50 to-sky-50 p-6 md:p-8">

                  <div className="flex items-center gap-4">

                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white">
                      📘
                    </div>

                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-blue-600">
                        Teacher provided
                      </p>

                      <h2 className="mt-1 text-xl font-bold text-blue-950">
                        Teaching Notes
                      </h2>

                      <p className="mt-1 text-xs text-blue-900/45">
                        Official material from your instructor
                      </p>
                    </div>

                  </div>

                </div>


                <div className="p-6 md:p-8">

                  <div className="rounded-2xl bg-slate-50 p-6">

                    <div className="whitespace-pre-wrap text-sm leading-8 text-slate-600">
                      {currentSubtopic?.description ||
                        currentSubtopic?.content ||
                        currentMainTopic?.description ||
                        currentMainTopic?.content ||
                        "Teacher content is not available yet."}
                    </div>

                  </div>

                </div>

              </section>
            )}


            {/* =================================================
                AI EXPLANATION
            ================================================= */}

            {learningMode === "ai" && (
              <section className="overflow-hidden rounded-[28px] border border-violet-100 bg-white shadow-sm">

                <div className="bg-gradient-to-r from-violet-50 to-purple-50 p-6 md:p-8">

                  <div className="flex items-center gap-4">

                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-600 text-white">
                      ✨
                    </div>

                    <div>
                      <h2 className="text-xl font-bold text-violet-950">
                        AI Explanation
                      </h2>

                      <p className="mt-1 text-xs text-violet-900/45">
                        Simplified from your learning material
                      </p>
                    </div>

                  </div>

                </div>


                <div className="p-6 md:p-8">

                  {aiLoading && (
                    <div className="rounded-2xl bg-violet-50 p-6">
                      <p className="text-sm font-semibold text-violet-900">
                        ✨ AI is preparing your explanation...
                      </p>
                    </div>
                  )}


                  {!aiLoading && aiError && (
                    <div className="rounded-2xl bg-red-50 p-6">
                      <p className="text-sm font-semibold text-red-700">
                        {aiError}
                      </p>

                      <button
                        onClick={
                          loadAIExplanation
                        }
                        className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white"
                      >
                        Try again
                      </button>
                    </div>
                  )}


                  {!aiLoading &&
                    !aiError &&
                    aiExplanation && (

                      <div className="space-y-6">

                        {aiExplanation.simpleExplanation && (
                          <div>
                            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-violet-600">
                              In simple words
                            </p>

                            <p className="mt-3 text-sm leading-8 text-slate-600">
                              {aiExplanation.simpleExplanation}
                            </p>
                          </div>
                        )}


                        {Array.isArray(
                          aiExplanation.keyPoints
                        ) &&
                          aiExplanation.keyPoints.length > 0 && (

                            <div>

                              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-violet-600">
                                Key points
                              </p>

                              <div className="mt-3 space-y-2">

                                {aiExplanation.keyPoints.map(
                                  (
                                    point: string,
                                    index: number
                                  ) => (
                                    <div
                                      key={index}
                                      className="rounded-xl bg-violet-50 p-4"
                                    >
                                      <div className="flex gap-3">

                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-[9px] font-bold text-violet-600">
                                          {index + 1}
                                        </span>

                                        <p className="text-xs leading-6 text-slate-600">
                                          {point}
                                        </p>

                                      </div>
                                    </div>
                                  )
                                )}

                              </div>

                            </div>
                          )}


                        {aiExplanation.example && (
                          <div className="rounded-2xl bg-cyan-50 p-5">
                            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-cyan-600">
                              Real-world example
                            </p>

                            <p className="mt-3 text-sm leading-7 text-cyan-950/60">
                              {aiExplanation.example}
                            </p>
                          </div>
                        )}


                        {aiExplanation.commonMistake && (
                          <div className="rounded-2xl bg-amber-50 p-5">
                            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-amber-600">
                              Common mistake
                            </p>

                            <p className="mt-3 text-sm leading-7 text-amber-950/60">
                              {aiExplanation.commonMistake}
                            </p>
                          </div>
                        )}


                        {aiExplanation.remember && (
                          <div className="rounded-2xl bg-emerald-50 p-5">
                            <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-600">
                              Remember this
                            </p>

                            <p className="mt-3 text-sm font-semibold leading-7 text-emerald-950/70">
                              {aiExplanation.remember}
                            </p>
                          </div>
                        )}

                      </div>
                    )}

                </div>

              </section>
            )}


            {/* =================================================
                RECALL PROMPT
            ================================================= */}

            <section className="mt-6 overflow-hidden rounded-[28px] border border-amber-100 bg-white shadow-sm">

              <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-6 md:p-7">

                <div className="flex items-center gap-4">

                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500 text-white">
                    🧠
                  </div>

                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-amber-600">
                      Before you finish
                    </p>

                    <h2 className="mt-1 text-lg font-bold text-amber-950">
                      Quick Recall
                    </h2>

                    <p className="mt-1 text-xs text-amber-900/45">
                      Let's see what you actually remember.
                    </p>
                  </div>

                </div>

              </div>


              <div className="p-6 md:p-7">

                <p className="text-sm leading-7 text-slate-600">
                  Complete a short AI-generated question
                  before marking this topic as finished.
                </p>


                <button
                  type="button"
                  onClick={
                    handleMarkComplete
                  }
                  disabled={
                    completed ||
                    recallLoading
                  }
                  className="mt-5 rounded-xl bg-amber-500 px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {completed
                    ? "✓ Topic Completed"
                    : recallLoading
                      ? "Preparing recall..."
                      : "Start Quick Recall"}
                </button>

              </div>

            </section>


            {/* =================================================
                COMPLETE / NEXT
            ================================================= */}

            <div className="mt-6 rounded-[26px] border border-slate-200 bg-white p-5 shadow-sm">

              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                <div>

                  <p className="text-sm font-bold">
                    {completed
                      ? "✓ Topic completed"
                      : "Ready to continue?"}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    {completed
                      ? "Your learning activity has been recorded."
                      : "Complete the recall check to record your progress."}
                  </p>

                </div>


                <div className="flex gap-2">

                  {completed && (
                    <button
                      onClick={
                        goNextTopic
                      }
                      className="rounded-xl bg-indigo-600 px-5 py-3 text-xs font-semibold text-white"
                    >
                      Next topic →
                    </button>
                  )}

                </div>

              </div>

            </div>

          </div>


          {/* =================================================
              SIDEBAR
          ================================================= */}

          <aside className="hidden lg:block">

            <div className="sticky top-24 space-y-4">

              <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-sm">

                <div className="flex items-center justify-between">

                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-indigo-500">
                      Unit {currentUnit.number}
                    </p>

                    <h3 className="mt-2 text-sm font-bold">
                      {currentUnit.title}
                    </h3>
                  </div>

                  <span className="rounded-lg bg-indigo-50 px-2 py-1 text-[8px] font-bold text-indigo-600">
                    {mainTopics.length}
                  </span>

                </div>


                <div className="mt-5 space-y-2">

                  {mainTopics.map((topic, topicIndex) => {

                    const topicKey =
                      topic._id ||
                      topic.id ||
                      `${subjectId}-${activeUnit}-${topicIndex}`;

                    const isActive =
                      topicIndex === activeTopicIndex;

                    const isExpanded =
                      expandedTopics[topicKey] ||
                      isActive;

                    const subtopics =
                      topic.subtopics || [];

                    const topicIdForSidebar =
                      `${subjectId}-${activeUnit}-${topicIndex}`;

                    const topicCompleted =
                      completedTopics[
                      topicIdForSidebar
                      ] === true;


                    return (
                      <div
                        key={topicKey}
                        className="overflow-hidden rounded-2xl border border-slate-100"
                      >

                        {/* =================================================
            MAIN TOPIC
        ================================================= */}

                        <div
                          className={`flex items-center gap-2 transition ${isActive
                            ? "bg-indigo-50"
                            : "bg-white"
                            }`}
                        >

                          {/* Topic selector */}

                          <button
                            type="button"
                            onClick={() =>
                              changeTopic(topicIndex)
                            }
                            className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3 text-left"
                          >

                            {/* NUMBER / COMPLETION */}

                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[8px] font-bold ${isActive
                                ? "bg-indigo-600 text-white"
                                : topicCompleted
                                  ? "bg-emerald-100 text-emerald-600"
                                  : "bg-slate-100 text-slate-400"
                                }`}
                            >
                              {topicCompleted
                                ? "✓"
                                : String(
                                  topicIndex + 1
                                ).padStart(2, "0")}
                            </span>


                            {/* TITLE */}

                            <span className="min-w-0 flex-1">

                              <span
                                className={`block truncate text-[10px] font-semibold ${isActive
                                  ? "text-indigo-700"
                                  : "text-slate-600"
                                  }`}
                              >
                                {topic.title}
                              </span>

                              <span
                                className={`mt-0.5 block text-[8px] ${isActive
                                  ? "text-indigo-400"
                                  : "text-slate-400"
                                  }`}
                              >
                                {subtopics.length}{" "}
                                {subtopics.length === 1
                                  ? "subtopic"
                                  : "subtopics"}
                              </span>

                            </span>

                          </button>


                          {/* EXPAND */}

                          {subtopics.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                toggleTopic(topicIndex)
                              }
                              className={`mr-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${isExpanded
                                ? "bg-indigo-100 text-indigo-600"
                                : "text-slate-400 hover:bg-slate-100"
                                }`}
                              aria-label={
                                isExpanded
                                  ? "Collapse topic"
                                  : "Expand topic"
                              }
                            >
                              <span
                                className={`text-[10px] transition-transform ${isExpanded
                                  ? "rotate-90"
                                  : ""
                                  }`}
                              >
                                →
                              </span>
                            </button>
                          )}

                        </div>


                        {/* =================================================
            SUBTOPICS
        ================================================= */}

                        {isExpanded &&
                          subtopics.length > 0 && (

                            <div className="border-t border-slate-100 bg-slate-50/70 px-2 py-2">

                              {subtopics.map(
                                (
                                  subtopic,
                                  subtopicIndex
                                ) => {

                                  const subtopicKey =
                                    `${subjectId}-${activeUnit}-${topicIndex}-${subtopicIndex}`;

                                  const subtopicCompleted =
                                    completedSubtopics[
                                    subtopicKey
                                    ] === true;

                                  const isCurrent =
                                    isActive &&
                                    activeSubtopicIndex ===
                                    subtopicIndex;

                                  return (
                                    <button
                                      key={subtopicKey}
                                      type="button"
                                      onClick={() => {

                                        if (
                                          !isActive
                                        ) {
                                          changeTopic(
                                            topicIndex
                                          );
                                        }

                                        changeSubtopic(
                                          subtopicIndex
                                        );
                                      }}
                                      className={`group flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${isCurrent
                                        ? "bg-white shadow-sm ring-1 ring-indigo-100"
                                        : "hover:bg-white"
                                        }`}
                                    >

                                      {/* DOT */}

                                      <span
                                        className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[9px] font-bold ${subtopicCompleted
                                            ? "bg-emerald-100 text-emerald-600"
                                            : isCurrent
                                              ? "bg-indigo-100 text-indigo-600"
                                              : "bg-slate-100 text-slate-400"
                                          }`}
                                      >
                                        {subtopicCompleted
                                          ? "✓"
                                          : String(subtopicIndex + 1)}
                                      </span>


                                      {/* CONTENT */}

                                      <span className="min-w-0 flex-1">

                                        <span
                                          className={`block text-[9px] font-medium leading-4 ${isCurrent
                                            ? "text-indigo-700"
                                            : "text-slate-500"
                                            }`}
                                        >
                                          {subtopic.title}
                                        </span>

                                        {subtopic.description && (
                                          <span
                                            className={`mt-0.5 block truncate text-[8px] ${isCurrent
                                              ? "text-indigo-400"
                                              : "text-slate-400"
                                              }`}
                                          >
                                            {subtopic.description}
                                          </span>
                                        )}

                                      </span>


                                      {/* ACTIVE INDICATOR */}

                                      {isCurrent && (
                                        <span className="mt-1 text-[9px] font-bold text-indigo-500">
                                          ●
                                        </span>
                                      )}

                                    </button>
                                  );
                                }
                              )}

                            </div>
                          )}

                      </div>
                    );
                  })}

                </div>

              </section>


              <section className="rounded-[24px] border border-emerald-100 bg-emerald-50 p-5">

                <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-emerald-600">
                  Unit progress
                </p>

                <p className="mt-2 text-2xl font-bold text-emerald-950">
                  {unitProgress}%
                </p>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-emerald-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{
                      width: `${unitProgress}%`,
                    }}
                  />
                </div>

                <p className="mt-3 text-[9px] text-emerald-900/50">
                  {completedCount} topics completed
                </p>

              </section>

            </div>

          </aside>

        </div>

      </div>


      {/* =====================================================
          RECALL MODAL
      ===================================================== */}

      {recallOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 px-4 backdrop-blur-sm">

          <div className="w-full max-w-xl overflow-hidden rounded-[30px] bg-white shadow-2xl">

            {/* HEADER */}

            <div className="bg-gradient-to-br from-amber-500 to-orange-500 p-7 text-white">

              <div className="flex items-center justify-between">

                <div>

                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/70">
                    AI Quick Recall
                  </p>

                  <h2 className="mt-2 text-2xl font-bold">
                    What do you remember?
                  </h2>

                </div>

                <button
                  onClick={() =>
                    setRecallOpen(false)
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
                >
                  ×
                </button>

              </div>

              <p className="mt-3 text-xs leading-5 text-white/70">
                This question helps RELEARN understand
                how well you understood this topic.
              </p>

            </div>


            {/* BODY */}

            <div className="p-7">

              {recallLoading &&
                !recallQuestion && (
                  <div className="py-10 text-center">

                    <div className="mx-auto flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-amber-100 text-xl">
                      🧠
                    </div>

                    <p className="mt-4 text-sm font-semibold text-slate-700">
                      AI is creating your recall question...
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Based on what you just studied
                    </p>

                  </div>
                )}


              {recallError && (
                <div className="rounded-2xl bg-red-50 p-5">

                  <p className="text-sm font-semibold text-red-700">
                    Unable to prepare recall
                  </p>

                  <p className="mt-1 text-xs text-red-500">
                    {recallError}
                  </p>

                  <button
                    onClick={
                      startRecall
                    }
                    className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Try again
                  </button>

                </div>
              )}


              {recallQuestion &&
                !recallResult && (
                  <div>

                    <p className="text-base font-bold leading-7 text-slate-900">
                      {recallQuestion.question}
                    </p>


                    <div className="mt-6 space-y-3">

                      {recallQuestion.options.map(
                        (
                          option,
                          index
                        ) => {

                          const selected =
                            selectedAnswer ===
                            index;

                          return (
                            <button
                              key={index}
                              type="button"
                              onClick={() =>
                                setSelectedAnswer(
                                  index
                                )
                              }
                              className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${selected
                                ? "border-amber-400 bg-amber-50"
                                : "border-slate-200 hover:border-amber-200 hover:bg-amber-50/50"
                                }`}
                            >

                              <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${selected
                                  ? "bg-amber-500 text-white"
                                  : "bg-slate-100 text-slate-500"
                                  }`}
                              >
                                {String.fromCharCode(
                                  65 + index
                                )}
                              </span>

                              <span className="text-sm text-slate-700">
                                {option}
                              </span>

                            </button>
                          );
                        }
                      )}

                    </div>


                    <button
                      disabled={
                        selectedAnswer === null ||
                        recallLoading
                      }
                      onClick={
                        submitRecall
                      }
                      className="mt-6 w-full rounded-2xl bg-slate-900 py-3.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {recallLoading
                        ? "Checking..."
                        : "Submit answer"}
                    </button>

                  </div>
                )}


              {/* =================================================
                  RESULT
              ================================================= */}

              {recallResult && (
                <div className="text-center">

                  <div
                    className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-2xl ${recallResult.isCorrect
                      ? "bg-emerald-100"
                      : "bg-red-100"
                      }`}
                  >
                    {recallResult.isCorrect
                      ? "✓"
                      : "×"}
                  </div>


                  <h3 className="mt-5 text-xl font-bold text-slate-900">
                    {recallResult.isCorrect
                      ? "Great recall!"
                      : "Keep practicing!"}
                  </h3>


                  <p className="mt-2 text-sm text-slate-500">
                    {recallResult.isCorrect
                      ? "You remembered the concept correctly."
                      : "This concept may need another review."}
                  </p>


                  <div className="mt-6 rounded-2xl bg-slate-50 p-5">

                    <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-slate-400">
                      Recall score
                    </p>

                    <p className="mt-2 text-3xl font-bold text-slate-900">
                      {recallResult.score}%
                    </p>

                  </div>


                  {recallResult.explanation && (
                    <div className="mt-4 rounded-2xl bg-indigo-50 p-5 text-left">

                      <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-indigo-600">
                        Why
                      </p>

                      <p className="mt-2 text-sm leading-6 text-indigo-950/70">
                        {recallResult.explanation}
                      </p>

                    </div>
                  )}


                  <button
                    onClick={
                      continueAfterRecall
                    }
                    className="mt-6 w-full rounded-2xl bg-indigo-600 py-3.5 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    Complete topic →
                  </button>

                </div>
              )}

            </div>

          </div>

        </div>
      )}

    </main>
  );
}
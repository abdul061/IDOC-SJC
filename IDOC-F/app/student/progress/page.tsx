"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  progressService,
} from "@/services/progress.service";

import {
  getStudentSubjectDetails,
} from "@/services/studentSubject.service";

/* =========================================================
   TYPES
========================================================= */

type TopicStatus =
  | "mastered"
  | "learning"
  | "needs_revision"
  | "weak";

type Subtopic = {
  id: string;
  name: string;
};

type Topic = {
  id: string;
  name: string;
  subjectId?: string;

  /*
   * Real syllabus subtopics.
   *
   * The progress API may return only topic-level data, so these
   * are enriched from the subject syllabus during page loading.
   */
  subtopics?: Subtopic[];

  coverage: number;
  understanding: number;
  retention: number;
  quizScore: number;
  learningHealth: number;

  lastStudiedAt: string | null;
  lastReviewedAt?: string | null;

  status?: TopicStatus;
};

type Subject = {
  id: string;
  code: string;
  name: string;

  faculty?: string;
  year?: string;
  semester?: string;

  learningHealth?: number;

  topics: Topic[];

  trend?: number;
};

type Activity = {
  id: string;

  type:
    | "lesson"
    | "quiz"
    | "revision"
    | "practice"
    | "note";

  title: string;

  subject?: string | null;

  score?: number;

  createdAt: string;
};

type ProgressResponse = {
  student?: {
    id?: string;
    name?: string;
  };

  academicYear?: string;
  semester?: string;

  subjects: Subject[];

  activities?: Activity[];

  overall?: number;

  weeklyChange?: number;

  lastSyncedAt?: string;
};

/* =========================================================
   CONFIG
========================================================= */

const STREAM_ENDPOINT =
  "/api/student/progress/stream";

const POLLING_INTERVAL = 30_000;

/* =========================================================
   HELPERS
========================================================= */

function clamp(value: number | undefined | null) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, Math.round(value as number))
  );
}

/* =========================================================
   TOPIC SCORE
========================================================= */

function calculateTopicScore(
  topic: Topic
) {
  const coverage =
    clamp(topic.coverage);

  const understanding =
    clamp(topic.understanding);

  const retention =
    clamp(topic.retention);

  const quizScore =
    clamp(topic.quizScore);

  return clamp(
    coverage * 0.3 +
      understanding * 0.3 +
      retention * 0.2 +
      quizScore * 0.2
  );
}

/* =========================================================
   SUBJECT SCORE
========================================================= */

function calculateSubjectScore(
  subject: Subject
) {
  if (!subject.topics?.length) {
    return 0;
  }

  const total =
    subject.topics.reduce(
      (sum, topic) =>
        sum +
        calculateTopicScore(topic),
      0
    );

  return clamp(
    total /
      subject.topics.length
  );
}

/* =========================================================
   OVERALL SCORE
========================================================= */

function calculateOverallScore(
  subjects: Subject[]
) {
  if (!subjects.length) {
    return 0;
  }

  const scores =
    subjects.map(
      calculateSubjectScore
    );

  return clamp(
    scores.reduce(
      (sum, score) =>
        sum + score,
      0
    ) / scores.length
  );
}

/* =========================================================
   STATUS
========================================================= */

function getTopicStatus(
  topic: Topic
): TopicStatus {
  const score =
    calculateTopicScore(topic);

  if (score >= 85) {
    return "mastered";
  }

  if (score >= 65) {
    return "learning";
  }

  if (score >= 45) {
    return "needs_revision";
  }

  return "weak";
}

function statusLabel(
  status: TopicStatus
) {
  switch (status) {
    case "mastered":
      return "Mastered";

    case "learning":
      return "Learning";

    case "needs_revision":
      return "Needs revision";

    case "weak":
      return "Weak";
  }
}

function statusClasses(
  status: TopicStatus
) {
  switch (status) {
    case "mastered":
      return {
        dot: "bg-emerald-500",
        text:
          "text-emerald-600 dark:text-emerald-400",
        bg:
          "bg-emerald-500/10",
      };

    case "learning":
      return {
        dot: "bg-blue-500",
        text:
          "text-blue-600 dark:text-blue-400",
        bg:
          "bg-blue-500/10",
      };

    case "needs_revision":
      return {
        dot: "bg-amber-500",
        text:
          "text-amber-600 dark:text-amber-400",
        bg:
          "bg-amber-500/10",
      };

    case "weak":
      return {
        dot: "bg-red-500",
        text:
          "text-red-600 dark:text-red-400",
        bg:
          "bg-red-500/10",
      };
  }
}

/* =========================================================
   TIME
========================================================= */

function formatRelativeTime(
  date: string | null | undefined
) {
  if (!date) {
    return "Not studied yet";
  }

  const timestamp =
    new Date(date).getTime();

  if (!Number.isFinite(timestamp)) {
    return "Unknown";
  }

  const diff =
    Math.max(
      0,
      Date.now() - timestamp
    );

  const minutes =
    Math.floor(
      diff / 60_000
    );

  if (minutes < 1) {
    return "Just now";
  }

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours =
    Math.floor(
      minutes / 60
    );

  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days =
    Math.floor(
      hours / 24
    );

  if (days === 1) {
    return "Yesterday";
  }

  if (days < 30) {
    return `${days}d ago`;
  }

  return new Date(
    timestamp
  ).toLocaleDateString();
}

/* =========================================================
   ACTIVITY TYPE
========================================================= */

function formatActivityType(
  type: Activity["type"]
) {
  switch (type) {
    case "lesson":
      return "Lesson";

    case "quiz":
      return "Quiz";

    case "revision":
      return "Revision";

    case "practice":
      return "Practice";

    case "note":
      return "Notes";

    default:
      return "Activity";
  }
}

/* =========================================================
   SYLLABUS / SUBTOPIC HELPERS
========================================================= */

function cleanText(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function getObjectId(value: unknown): string {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (
    typeof value === "object" &&
    value !== null &&
    "_id" in value
  ) {
    return cleanText(
      (value as { _id?: unknown })._id
    );
  }

  if (
    typeof value === "object" &&
    value !== null &&
    "id" in value
  ) {
    return cleanText(
      (value as { id?: unknown }).id
    );
  }

  return "";
}

function getSyllabusUnits(syllabus: any): any[] {
  return Array.isArray(syllabus?.units)
    ? syllabus.units
    : [];
}

function getSyllabusTopics(unit: any): any[] {
  if (Array.isArray(unit?.topics)) {
    return unit.topics;
  }

  if (Array.isArray(unit?.subtopics)) {
    return unit.subtopics;
  }

  return [];
}

function getSyllabusSubtopics(topic: any): any[] {
  return Array.isArray(topic?.subtopics)
    ? topic.subtopics
    : [];
}

function normalizeSubtopics(
  rawSubtopics: any[]
): Subtopic[] {
  return rawSubtopics
    .map((item, index) => {
      const id =
        getObjectId(item) ||
        `subtopic-${index}`;

      const name = cleanText(
        item?.title ||
          item?.name ||
          item?.subtopic
      );

      if (!name) {
        return null;
      }

      return {
        id,
        name,
      };
    })
    .filter(
      (item): item is Subtopic =>
        Boolean(item)
    );
}

function enrichSubjectsWithSubtopics(
  subjects: Subject[],
  detailsBySubjectId: Map<string, any>
): Subject[] {
  return subjects.map((subject) => {
    const details =
      detailsBySubjectId.get(subject.id);

    const syllabus =
      details?.syllabus ||
      details?.subject?.syllabus ||
      null;

    const units =
      getSyllabusUnits(syllabus);

    const syllabusTopics = units.flatMap(
      (unit) =>
        getSyllabusTopics(unit)
    );

    /*
     * IMPORTANT:
     * The progress endpoint is currently returning some records
     * with placeholder names such as:
     *
     *   "Subtopic 6a8c..."
     *   "Topic 6a8c..."
     *
     * The IDs are useful, so resolve those IDs against the actual
     * syllabus and replace the placeholder with the real title.
     */
    const topicNameById =
      new Map<string, string>();

    const subtopicNameById =
      new Map<string, string>();

    const topicById =
      new Map<string, any>();

    for (const syllabusTopic of syllabusTopics) {
      const topicId =
        getObjectId(syllabusTopic);

      const topicName =
        cleanText(
          syllabusTopic?.title ||
            syllabusTopic?.name ||
            syllabusTopic?.topic
        );

      if (topicId && topicName) {
        topicNameById.set(
          topicId,
          topicName
        );

        topicById.set(
          topicId,
          syllabusTopic
        );
      }

      for (const rawSubtopic of getSyllabusSubtopics(
        syllabusTopic
      )) {
        const subtopicId =
          getObjectId(rawSubtopic);

        const subtopicName =
          cleanText(
            rawSubtopic?.title ||
              rawSubtopic?.name ||
              rawSubtopic?.subtopic
          );

        if (
          subtopicId &&
          subtopicName
        ) {
          subtopicNameById.set(
            subtopicId,
            subtopicName
          );
        }
      }
    }

    const topics = subject.topics.map(
      (topic) => {
        const progressId =
          cleanText(topic.id);

        /*
         * First resolve the ID directly.
         * This is what fixes the screenshot where the UI displays
         * "Subtopic <id>" instead of the real syllabus name.
         */
        const resolvedSubtopicName =
          subtopicNameById.get(
            progressId
          );

        const resolvedTopicName =
          topicNameById.get(
            progressId
          );

        const isPlaceholderName =
          /^subtopic\s+/i.test(
            cleanText(topic.name)
          ) ||
          /^topic\s+/i.test(
            cleanText(topic.name)
          );

        /*
         * Find the parent topic when this progress item is actually
         * a syllabus topic. We still keep the progress record intact.
         */
        const matchingTopic =
          topicById.get(
            progressId
          ) ||
          syllabusTopics.find(
            (candidate) => {
              const candidateName =
                cleanText(
                  candidate?.title ||
                    candidate?.name ||
                    candidate?.topic
                ).toLowerCase();

              return (
                candidateName !== "" &&
                candidateName ===
                  cleanText(
                    topic.name
                  ).toLowerCase()
              );
            }
          );

        /*
         * If the progress record is a subtopic record, resolve its
         * visible name from the syllabus. If it is a topic record,
         * resolve the topic name the same way.
         */
        let displayName =
          cleanText(topic.name);

        if (
          resolvedSubtopicName
        ) {
          displayName =
            resolvedSubtopicName;
        } else if (
          resolvedTopicName
        ) {
          displayName =
            resolvedTopicName;
        } else if (
          isPlaceholderName &&
          matchingTopic
        ) {
          displayName =
            cleanText(
              matchingTopic?.title ||
                matchingTopic?.name ||
                matchingTopic?.topic
            ) ||
            displayName;
        }

        /*
         * If the progress item is a subtopic, it should not inherit
         * the parent's subtopics. For a real parent topic, attach
         * the complete syllabus subtopic list.
         */
        const existing =
          Array.isArray(topic.subtopics)
            ? normalizeSubtopics(
                topic.subtopics
              )
            : [];

        const syllabusSubtopics =
          matchingTopic
            ? normalizeSubtopics(
                getSyllabusSubtopics(
                  matchingTopic
                )
              )
            : [];

        const isSubtopicRecord =
          Boolean(
            resolvedSubtopicName
          );

        return {
          ...topic,
          name: displayName,
          subtopics:
            isSubtopicRecord
              ? existing
              : existing.length > 0
                ? existing
                : syllabusSubtopics,
        };
      }
    );

    return {
      ...subject,
      topics,
    };
  });
}

/* =========================================================
   PAGE
========================================================= */

export default function ProgressPage() {
  const [
    subjects,
    setSubjects,
  ] = useState<Subject[]>([]);

  const [
    activities,
    setActivities,
  ] = useState<Activity[]>([]);

  const [
    studentName,
    setStudentName,
  ] = useState("Student");

  const [
    academicYear,
    setAcademicYear,
  ] = useState("2026–27");

  const [
    semester,
    setSemester,
  ] = useState("Semester 5");

  const [
    weeklyChange,
    setWeeklyChange,
  ] = useState(0);

  const [
    lastSyncedAt,
    setLastSyncedAt,
  ] = useState<string | null>(
    null
  );

  const [
    filter,
    setFilter,
  ] = useState("All Subjects");

  const [
    expandedSubject,
    setExpandedSubject,
  ] = useState<string | null>(
    null
  );

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  const [
    error,
    setError,
  ] = useState<string | null>(
    null
  );

  /* =======================================================
     LOAD PROGRESS

     IMPORTANT:
     Uses progressService.
     Does NOT use direct fetch().
  ======================================================= */

  const loadProgress =
    useCallback(
      async (
        showRefreshing = false
      ) => {
        try {
          if (showRefreshing) {
            setRefreshing(true);
          } else {
            setLoading(true);
          }

          setError(null);

          console.log(
            "================================"
          );

          console.log(
            "LOADING STUDENT PROGRESS"
          );

          console.log(
            "================================"
          );

          const data =
            await progressService.getStudentProgress();

          console.log(
            "STUDENT PROGRESS RESPONSE:",
            data
          );

          /*
           * Defensive normalization.
           *
           * This prevents the UI from crashing
           * if backend sends missing arrays.
           */

          const response =
            data as ProgressResponse;

          const receivedSubjects =
            Array.isArray(
              response.subjects
            )
              ? response.subjects
              : [];

          const receivedActivities =
            Array.isArray(
              response.activities
            )
              ? response.activities
              : [];

          /*
           * The progress endpoint contains the learning metrics,
           * while the subject endpoint contains the complete syllabus.
           *
           * Fetch the syllabus for each subject so the progress page
           * can display the exact subtopic names instead of only
           * showing topic names.
           */
          const detailsResults =
            await Promise.all(
              receivedSubjects.map(
                async (subject) => {
                  try {
                    const details =
                      await getStudentSubjectDetails(
                        subject.id
                      );

                    return [
                      subject.id,
                      details,
                    ] as const;
                  } catch (detailsError) {
                    console.warn(
                      "SUBTOPIC SYLLABUS LOAD FAILED:",
                      subject.id,
                      detailsError
                    );

                    return [
                      subject.id,
                      null,
                    ] as const;
                  }
                }
              )
            );

          const detailsBySubjectId =
            new Map(
              detailsResults
            );

          const enrichedSubjects =
            enrichSubjectsWithSubtopics(
              receivedSubjects,
              detailsBySubjectId
            );

          setSubjects(
            enrichedSubjects
          );

          setActivities(
            receivedActivities
          );

          setStudentName(
            response.student?.name ||
              "Student"
          );

          setAcademicYear(
            response.academicYear ||
              "2026–27"
          );

          setSemester(
            response.semester ||
              "Semester 5"
          );

          setWeeklyChange(
            Number(
              response.weeklyChange
            ) || 0
          );

          setLastSyncedAt(
            response.lastSyncedAt ||
              new Date().toISOString()
          );

          console.log(
            "PROGRESS SUBJECTS:",
            receivedSubjects.length
          );

          console.log(
            "PROGRESS ACTIVITIES:",
            receivedActivities.length
          );

        } catch (error) {
          console.error(
            "Progress loading error:",
            error
          );

          setError(
            error instanceof Error
              ? error.message
              : "Unable to load progress"
          );

        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      []
    );

  /* =======================================================
     INITIAL LOAD + POLLING
  ======================================================= */

  useEffect(() => {
    loadProgress();

    const interval =
      window.setInterval(
        () => {
          loadProgress(true);
        },
        POLLING_INTERVAL
      );

    return () => {
      window.clearInterval(
        interval
      );
    };
  }, [loadProgress]);

  /* =======================================================
     OPTIONAL SSE
  ======================================================= */

  useEffect(() => {
    if (
      typeof window ===
        "undefined" ||
      !("EventSource" in window)
    ) {
      return;
    }

    let source:
      | EventSource
      | null = null;

    try {
      source =
        new EventSource(
          STREAM_ENDPOINT,
          {
            withCredentials: true,
          }
        );

      source.onmessage =
        () => {
          console.log(
            "Progress SSE update received"
          );

          loadProgress(true);
        };

      source.onerror =
        () => {
          /*
           * SSE is optional.
           *
           * If backend does not implement it,
           * polling continues.
           */

          console.log(
            "Progress SSE unavailable; using polling"
          );

          source?.close();
        };

    } catch (error) {
      console.log(
        "SSE unavailable:",
        error
      );
    }

    return () => {
      source?.close();
    };
  }, [loadProgress]);

  /* =======================================================
     START REVISION

     Uses the existing subject learning route.
     No UI changes are made.
  ======================================================= */

  const startRevision = useCallback(
    (topic: Topic) => {
      const subject = subjects.find(
        (item) =>
          item.id === topic.subjectId ||
          item.topics?.some(
            (candidate) =>
              candidate.id === topic.id
          )
      );

      if (!subject) {
        console.error(
          "REVISION: Subject not found",
          {
            topicId: topic.id,
            subjectId: topic.subjectId,
          }
        );
        return;
      }

      const params =
        new URLSearchParams();

      params.set(
        "revision",
        "true"
      );

      params.set(
        "topicId",
        topic.id
      );

      window.location.href =
        `/student/subjects/${encodeURIComponent(
          subject.id
        )}?${params.toString()}`;
    },
    [subjects]
  );

  /* =======================================================
     DERIVED DATA
  ======================================================= */

  const overallProgress =
    useMemo(
      () =>
        calculateOverallScore(
          subjects
        ),
      [subjects]
    );

  const allTopics =
    useMemo(
      () =>
        subjects.flatMap(
          (subject) =>
            subject.topics.map(
              (topic) => ({
                ...topic,
                subjectId: subject.id,
                subjectName:
                  subject.name,
              })
            )
        ),
      [subjects]
    );

  const masteredTopics =
    useMemo(
      () =>
        allTopics.filter(
          (topic) =>
            getTopicStatus(
              topic
            ) === "mastered"
        ).length,
      [allTopics]
    );

  const attentionTopics =
    useMemo(
      () =>
        allTopics
          .filter((topic) => {
            const status =
              getTopicStatus(
                topic
              );

            return (
              status === "weak" ||
              status ===
                "needs_revision"
            );
          })
          .sort(
            (a, b) =>
              calculateTopicScore(
                a
              ) -
              calculateTopicScore(
                b
              )
          ),
      [allTopics]
    );

  const averageQuiz =
    useMemo(() => {
      if (!allTopics.length) {
        return 0;
      }

      return clamp(
        allTopics.reduce(
          (sum, topic) =>
            sum +
            clamp(
              topic.quizScore
            ),
          0
        ) /
          allTopics.length
      );
    }, [allTopics]);

  const filteredSubjects =
    useMemo(() => {
      if (
        filter ===
        "All Subjects"
      ) {
        return subjects;
      }

      return subjects.filter(
        (subject) =>
          subject.name ===
          filter
      );
    }, [
      filter,
      subjects,
    ]);

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f6f6f3] px-5 py-8 text-[#151515] dark:bg-[#0c0d0f] dark:text-white md:px-10">
        <div className="mx-auto max-w-[1350px]">

          <div className="h-8 w-40 animate-pulse rounded-lg bg-black/10 dark:bg-white/10" />

          <div className="mt-8 h-[280px] animate-pulse rounded-[30px] bg-black/10 dark:bg-white/10" />

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map(
              (item) => (
                <div
                  key={item}
                  className="h-28 animate-pulse rounded-[22px] bg-black/10 dark:bg-white/10"
                />
              )
            )}
          </div>

          <div className="mt-8 h-64 animate-pulse rounded-[26px] bg-black/10 dark:bg-white/10" />

        </div>
      </main>
    );
  }

  /* =======================================================
     ERROR
  ======================================================= */

  if (
    error &&
    !subjects.length
  ) {
    return (
      <main className="min-h-screen bg-[#f6f6f3] px-5 py-8 text-[#151515] dark:bg-[#0c0d0f] dark:text-white md:px-10">

        <div className="mx-auto flex min-h-[70vh] max-w-[600px] items-center justify-center">

          <div className="w-full rounded-[28px] border border-black/[0.07] bg-white p-8 text-center dark:border-white/[0.07] dark:bg-[#151619]">

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-500">
              !
            </div>

            <h2 className="mt-5 text-lg font-bold">
              Couldn't load your progress
            </h2>

            <p className="mt-2 text-sm leading-6 text-black/40 dark:text-white/40">
              {error}
            </p>

            <button
              type="button"
              onClick={() =>
                loadProgress()
              }
              className="mt-6 rounded-xl bg-black px-5 py-3 text-[10px] font-bold text-white dark:bg-white dark:text-black"
            >
              Try again
            </button>

          </div>

        </div>

      </main>
    );
  }

  /* =======================================================
     EMPTY
  ======================================================= */

  if (!subjects.length) {
    return (
      <main className="min-h-screen bg-[#f6f6f3] px-5 py-8 text-[#151515] dark:bg-[#0c0d0f] dark:text-white md:px-10">

        <div className="mx-auto max-w-[700px] py-20 text-center">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-black text-sm font-bold text-white dark:bg-white dark:text-black">
            RL
          </div>

          <h1 className="mt-6 text-2xl font-bold">
            Your learning journey starts here
          </h1>

          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-black/40 dark:text-white/40">
            Once you attend lessons, study topics,
            complete quizzes and practice questions,
            your learning progress will appear here.
          </p>

        </div>

      </main>
    );
  }

  /* =======================================================
     MAIN UI
  ======================================================= */

  return (
    <main className="min-h-screen bg-[#f6f6f3] text-[#151515] dark:bg-[#0c0d0f] dark:text-white">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="sticky top-0 z-40 flex h-[70px] items-center justify-between border-b border-black/[0.06] bg-[#f6f6f3]/90 px-5 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0c0d0f]/90 md:px-10">

        <div>

          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-black/30 dark:text-white/30">
            Learning workspace
          </p>

          <h1 className="mt-1 text-sm font-bold">
            My Progress
          </h1>

        </div>

        <div className="flex items-center gap-3">

          <div className="hidden items-center gap-2 rounded-full border border-black/[0.06] bg-white px-3 py-2 text-[9px] dark:border-white/[0.06] dark:bg-[#151619] md:flex">

            <span className="relative flex h-2 w-2">

              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />

              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />

            </span>

            Live
          </div>

          <button
            type="button"
            onClick={() =>
              loadProgress(true)
            }
            disabled={refreshing}
            className="rounded-xl border border-black/[0.06] bg-white px-3 py-2 text-[9px] font-bold disabled:opacity-50 dark:border-white/[0.06] dark:bg-[#151619]"
          >
            {refreshing
              ? "Syncing..."
              : "Refresh"}
          </button>

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-xs font-bold text-white dark:bg-white dark:text-black">
            {studentName
              .charAt(0)
              .toUpperCase()}
          </div>

        </div>

      </header>

      <div className="mx-auto max-w-[1350px] px-5 py-8 md:px-10">

        {/* =================================================
            HERO
        ================================================= */}

        <section className="overflow-hidden rounded-[30px] bg-[#171717] p-7 text-white md:p-10">

          <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">

            <div className="max-w-xl">

              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55">

                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

                {academicYear}
                {" · "}
                {semester}

              </div>

              <h2 className="text-3xl font-bold tracking-[-0.05em] md:text-5xl">

                {studentName}'s learning is{" "}

                <span className="text-white/40">
                  {overallProgress}%
                </span>

              </h2>

              <p className="mt-4 text-sm leading-6 text-white/40">
                Your learning health combines
                topic coverage, understanding,
                quiz performance and retention.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">

                <div className="flex items-center gap-2 text-[10px] text-white/40">

                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />

                  Synced with learning activity

                </div>

                {lastSyncedAt && (
                  <span className="text-[9px] text-white/25">
                    {formatRelativeTime(
                      lastSyncedAt
                    )}
                  </span>
                )}

              </div>

            </div>

            <div className="flex items-center gap-5">

              <ProgressRing
                value={
                  overallProgress
                }
              />

              <div>

                <p className="text-xs font-bold">
                  Learning health
                </p>

                <p className="mt-1 max-w-[170px] text-[10px] leading-5 text-white/35">

                  {overallProgress >=
                  80
                    ? "Excellent momentum. Keep building retention."
                    : overallProgress >=
                        60
                      ? "You're progressing well. Focus on weak topics."
                      : "A few focused revision sessions can improve this quickly."}

                </p>

              </div>

            </div>

          </div>

        </section>

        {/* =================================================
            SUMMARY
        ================================================= */}

        <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

          <SummaryCard
            label="Learning health"
            value={`${overallProgress}%`}
            description="Across all subjects"
          />

          <SummaryCard
            label="Mastered"
            value={`${masteredTopics}/${allTopics.length}`}
            description="Topics mastered"
          />

          <SummaryCard
            label="Quiz average"
            value={`${averageQuiz}%`}
            description="Across learning activity"
          />

          <SummaryCard
            label="Attention"
            value={String(
              attentionTopics.length
            )}
            description="Topics need revision"
          />

        </section>

        {/* =================================================
            MOMENTUM
        ================================================= */}

        <section className="mt-8 rounded-[26px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.06] dark:bg-[#151619]">

          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">

            <div>

              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/25 dark:text-white/25">
                Learning activity
              </p>

              <h2 className="mt-1 text-lg font-bold">
                Your momentum
              </h2>

            </div>

            <div
              className={`rounded-full px-3 py-1.5 text-[9px] font-bold ${
                weeklyChange >=
                0
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-red-500/10 text-red-600 dark:text-red-400"
              }`}
            >
              {weeklyChange >=
              0
                ? "+"
                : ""}
              {weeklyChange}%
              {" "}this week
            </div>

          </div>

          <ActivityChart
            activities={
              activities
            }
          />

        </section>

        {/* =================================================
            SUBJECT HEADER
        ================================================= */}

        <section className="mt-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

          <div>

            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/25 dark:text-white/25">
              Academic performance
            </p>

            <h2 className="mt-1 text-xl font-bold">
              Subject health
            </h2>

          </div>

          <select
            value={filter}
            onChange={(event) =>
              setFilter(
                event.target.value
              )
            }
            className="h-10 rounded-xl border border-black/[0.06] bg-white px-3 text-[10px] font-medium outline-none dark:border-white/[0.06] dark:bg-[#151619]"
          >

            <option>
              All Subjects
            </option>

            {subjects.map(
              (subject) => (
                <option
                  key={
                    subject.id
                  }
                  value={
                    subject.name
                  }
                >
                  {subject.name}
                </option>
              )
            )}

          </select>

        </section>

        {/* =================================================
            SUBJECTS
        ================================================= */}

        <section className="mt-4 space-y-3">

          {filteredSubjects.map(
            (subject) => {

              const score =
                calculateSubjectScore(
                  subject
                );

              const mastered =
                subject.topics.filter(
                  (topic) =>
                    getTopicStatus(
                      topic
                    ) ===
                    "mastered"
                ).length;

              const attention =
                subject.topics.filter(
                  (topic) => {

                    const status =
                      getTopicStatus(
                        topic
                      );

                    return (
                      status ===
                        "weak" ||
                      status ===
                        "needs_revision"
                    );
                  }
                ).length;

              const isExpanded =
                expandedSubject ===
                subject.id;

              return (
                <article
                  key={
                    subject.id
                  }
                  className="overflow-hidden rounded-[26px] border border-black/[0.06] bg-white dark:border-white/[0.06] dark:bg-[#151619]"
                >

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedSubject(
                        isExpanded
                          ? null
                          : subject.id
                      )
                    }
                    className="w-full p-5 text-left md:p-6"
                    aria-expanded={
                      isExpanded
                    }
                  >

                    <div className="flex flex-col gap-5 md:flex-row md:items-center">

                      <div className="flex min-w-0 flex-1 items-center gap-4">

                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-black text-[9px] font-bold text-white dark:bg-white dark:text-black">
                          {subject.code?.slice(
                            -3
                          ) ||
                            "SUB"}
                        </div>

                        <div className="min-w-0">

                          <h3 className="text-sm font-bold">
                            {subject.name}
                          </h3>

                          <p className="mt-1 text-[10px] text-black/30 dark:text-white/30">
                            {subject.code}

                            {subject.faculty &&
                              ` · ${subject.faculty}`}
                          </p>

                          <p className="mt-2 text-[9px] text-black/35 dark:text-white/35">

                            {mastered}/
                            {
                              subject
                                .topics
                                .length
                            }
                            {" "}
                            mastered

                            {attention >
                              0 &&
                              ` · ${attention} need attention`}

                          </p>

                        </div>

                      </div>

                      <div className="w-full md:w-[320px]">

                        <div className="mb-2 flex items-center justify-between">

                          <span className="text-[9px] font-semibold text-black/30 dark:text-white/30">
                            Learning health
                          </span>

                          <span className="text-sm font-bold">
                            {score}%
                          </span>

                        </div>

                        <ProgressBar
                          value={
                            score
                          }
                        />

                      </div>

                      <div className="text-black/20 dark:text-white/20">
                        {isExpanded
                          ? "↑"
                          : "↓"}
                      </div>

                    </div>

                  </button>

                  {/* =====================================
                      EXPANDED SUBJECT
                  ===================================== */}

                  {isExpanded && (
                    <div className="border-t border-black/[0.05] px-5 pb-6 pt-4 dark:border-white/[0.05] md:px-6">

                      <div className="grid gap-3 sm:grid-cols-3">

                        <MiniMetric
                          label="Coverage"
                          value={
                            averageMetric(
                              subject,
                              "coverage"
                            )
                          }
                        />

                        <MiniMetric
                          label="Understanding"
                          value={
                            averageMetric(
                              subject,
                              "understanding"
                            )
                          }
                        />

                        <MiniMetric
                          label="Retention"
                          value={
                            averageMetric(
                              subject,
                              "retention"
                            )
                          }
                        />

                      </div>

                      <div className="mt-5 space-y-2">

                        {subject.topics.map(
                          (topic) => (
                            <TopicRow
                              key={
                                topic.id
                              }
                              topic={
                                topic
                              }
                            />
                          )
                        )}

                      </div>

                    </div>
                  )}

                </article>
              );
            }
          )}

        </section>

        {/* =================================================
            NEEDS ATTENTION
        ================================================= */}

        {attentionTopics.length >
          0 && (
          <section className="mt-10">

            <div>

              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/25 dark:text-white/25">
                Recommended next
              </p>

              <h2 className="mt-1 text-xl font-bold">
                Needs your attention
              </h2>

            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-3">

              {attentionTopics
                .slice(0, 3)
                .map((topic) => {

                  const status =
                    getTopicStatus(
                      topic
                    );

                  const styles =
                    statusClasses(
                      status
                    );

                  return (
                    <div
                      key={`${topic.subjectName}-${topic.id}`}
                      className="rounded-[22px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.06] dark:bg-[#151619]"
                    >

                      <div className="flex items-center justify-between">

                        <span
                          className={`h-2 w-2 rounded-full ${styles.dot}`}
                        />

                        <span
                          className={`rounded-full px-2.5 py-1 text-[7px] font-bold ${styles.bg} ${styles.text}`}
                        >
                          {statusLabel(
                            status
                          )}
                        </span>

                      </div>

                      <h3 className="mt-4 text-sm font-bold">
                        {topic.name}
                      </h3>

                      <p className="mt-1 text-[9px] text-black/30 dark:text-white/30">
                        {topic.subjectName}
                      </p>

                      <div className="mt-5">

                        <div className="flex justify-between text-[8px]">

                          <span className="text-black/30 dark:text-white/30">
                            Learning health
                          </span>

                          <span className="font-bold">
                            {calculateTopicScore(
                              topic
                            )}
                            %
                          </span>

                        </div>

                        <div className="mt-2">
                          <ProgressBar
                            value={calculateTopicScore(
                              topic
                            )}
                          />
                        </div>

                      </div>

                      <p className="mt-4 text-[8px] text-black/25 dark:text-white/25">

                        Last studied{" "}

                        {formatRelativeTime(
                          topic.lastStudiedAt
                        )}

                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          startRevision(topic)
                        }
                        className="mt-5 w-full rounded-xl border border-black/[0.07] py-2.5 text-[9px] font-bold transition hover:bg-black/[0.03] dark:border-white/[0.07] dark:hover:bg-white/[0.03]"
                      >
                        Start revision →
                      </button>

                    </div>
                  );
                })}

            </div>

          </section>
        )}

        {/* =================================================
            RECENT ACTIVITY
        ================================================= */}

        {activities.length >
          0 && (
          <section className="mt-10 rounded-[26px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.06] dark:bg-[#151619]">

            <div>

              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/25 dark:text-white/25">
                Recent learning
              </p>

              <h2 className="mt-1 text-lg font-bold">
                Activity
              </h2>

            </div>

            <div className="mt-5 divide-y divide-black/[0.05] dark:divide-white/[0.05]">

              {activities
                .slice(0, 6)
                .map(
                  (activity) => (
                    <div
                      key={
                        activity.id
                      }
                      className="flex items-center gap-4 py-4"
                    >

                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/[0.04] text-[8px] font-bold dark:bg-white/[0.05]">
                        {formatActivityType(
                          activity.type
                        )
                          .slice(
                            0,
                            2
                          )
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="truncate text-[11px] font-semibold">
                          {activity.title}
                        </p>

                        <p className="mt-1 text-[8px] text-black/30 dark:text-white/30">

                          {activity.subject
                            ? subjects.find(
                                (subject) =>
                                  subject.id ===
                                  activity.subject
                              )?.name ||
                              activity.subject
                            : "Learning activity"}

                          {" · "}

                          {formatRelativeTime(
                            activity.createdAt
                          )}

                        </p>

                      </div>

                      {typeof activity.score ===
                        "number" && (
                        <span className="text-[10px] font-bold">
                          {clamp(
                            activity.score
                          )}
                          %
                        </span>
                      )}

                    </div>
                  )
                )}

            </div>

          </section>
        )}

        {/* =================================================
            ROADMAP
        ================================================= */}

        <section className="mt-10 rounded-[26px] border border-black/[0.06] bg-white p-6 dark:border-white/[0.06] dark:bg-[#151619]">

          <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-black/25 dark:text-white/25">
            {semester}
          </p>

          <h2 className="mt-1 text-lg font-bold">
            Semester roadmap
          </h2>

          <div className="relative mt-10">

            <div className="absolute left-0 right-0 top-2 h-px bg-black/[0.08] dark:bg-white/[0.08]" />

            <div className="relative flex justify-between">

              {[
                "Aug",
                "Sep",
                "Oct",
                "Nov",
              ].map(
                (
                  month,
                  index
                ) => (

                  <div
                    key={
                      month
                    }
                    className="flex flex-col items-center"
                  >

                    <div
                      className={`h-4 w-4 rounded-full border-4 border-white dark:border-[#151619] ${
                        index === 0
                          ? "bg-black dark:bg-white"
                          : "bg-black/15 dark:bg-white/15"
                      }`}
                    />

                    <span className="mt-3 text-[9px] font-semibold">
                      {month}
                    </span>

                  </div>
                )
              )}

            </div>

          </div>

          <p className="mt-8 text-[9px] leading-5 text-black/30 dark:text-white/30">
            Your roadmap is based on the
            current academic period. As more
            learning activity is recorded,
            subject health and recommended
            topics will update automatically.
          </p>

        </section>

        <div className="h-10" />

      </div>

    </main>
  );
}

/* =========================================================
   PROGRESS RING
========================================================= */

function ProgressRing({
  value,
}: {
  value: number;
}) {
  const radius = 48;

  const circumference =
    2 *
    Math.PI *
    radius;

  const offset =
    circumference -
    (clamp(value) /
      100) *
      circumference;

  return (
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">

      <svg
        className="-rotate-90"
        width="112"
        height="112"
        viewBox="0 0 112 112"
      >

        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.10)"
          strokeWidth="7"
        />

        <circle
          cx="56"
          cy="56"
          r={radius}
          fill="none"
          stroke="white"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={
            circumference
          }
          strokeDashoffset={
            offset
          }
        />

      </svg>

      <div className="absolute text-center">

        <p className="text-2xl font-bold">
          {clamp(value)}%
        </p>

        <p className="mt-1 text-[7px] uppercase tracking-[0.15em] text-white/30">
          Health
        </p>

      </div>

    </div>
  );
}

/* =========================================================
   PROGRESS BAR
========================================================= */

function ProgressBar({
  value,
}: {
  value: number;
}) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">

      <div
        className="h-full rounded-full bg-black transition-all duration-500 dark:bg-white"
        style={{
          width: `${clamp(
            value
          )}%`,
        }}
      />

    </div>
  );
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({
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

      <p className="text-[8px] font-semibold uppercase tracking-[0.16em] text-black/25 dark:text-white/25">
        {label}
      </p>

      <p className="mt-2 text-2xl font-bold tracking-tight">
        {value}
      </p>

      <p className="mt-1 text-[9px] text-black/30 dark:text-white/30">
        {description}
      </p>

    </div>
  );
}

/* =========================================================
   MINI METRIC
========================================================= */

function MiniMetric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl bg-black/[0.025] p-3 dark:bg-white/[0.025]">

      <div className="flex items-center justify-between">

        <span className="text-[7px] uppercase tracking-wider text-black/25 dark:text-white/25">
          {label}
        </span>

        <span className="text-[9px] font-bold">
          {clamp(value)}%
        </span>

      </div>

      <div className="mt-2">
        <ProgressBar
          value={value}
        />
      </div>

    </div>
  );
}

/* =========================================================
   TOPIC ROW
========================================================= */

function TopicRow({
  topic,
}: {
  topic: Topic;
}) {
  const status =
    getTopicStatus(
      topic
    );

  const styles =
    statusClasses(
      status
    );

  const score =
    calculateTopicScore(
      topic
    );

  const subtopics =
    Array.isArray(topic.subtopics)
      ? topic.subtopics
      : [];

  return (
    <div className="rounded-2xl border border-black/[0.05] p-4 dark:border-white/[0.05]">
      <div className="flex items-center gap-3">
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${styles.dot}`}
        />

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold">
            {topic.name}
          </p>

          <p className="mt-1 text-[8px] text-black/30 dark:text-white/30">
            Last studied{" "}
            {formatRelativeTime(
              topic.lastStudiedAt
            )}
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs font-bold">
            {score}%
          </p>

          <p
            className={`text-[7px] font-semibold uppercase tracking-wider ${styles.text}`}
          >
            {statusLabel(
              status
            )}
          </p>
        </div>
      </div>

      {/* =====================================================
          SUBTOPICS

          These are the actual names from the subject syllabus,
          displayed directly under their parent topic.
      ===================================================== */}

      {subtopics.length > 0 && (
        <div className="mt-4 rounded-xl bg-black/[0.025] p-3 dark:bg-white/[0.025]">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[7px] font-bold uppercase tracking-[0.15em] text-black/30 dark:text-white/30">
              Subtopics
            </span>

            <span className="text-[7px] text-black/25 dark:text-white/25">
              {subtopics.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {subtopics.map(
              (subtopic, index) => (
                <div
                  key={`${subtopic.id}-${index}`}
                  className="flex items-start gap-2 rounded-lg px-2 py-1.5 transition hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-black/25 dark:bg-white/25" />

                  <span className="min-w-0 flex-1 text-[9px] leading-4 text-black/65 dark:text-white/65">
                    {subtopic.name}
                  </span>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {subtopics.length === 0 && (
        <p className="mt-3 text-[8px] text-black/20 dark:text-white/20">
          No subtopics available for this topic.
        </p>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2">
        <MiniMetric
          label="Coverage"
          value={
            topic.coverage
          }
        />

        <MiniMetric
          label="Understanding"
          value={
            topic.understanding
          }
        />

        <MiniMetric
          label="Retention"
          value={
            topic.retention
          }
        />
      </div>
    </div>
  );
}

/* =========================================================
   AVERAGE METRIC
========================================================= */

function averageMetric(
  subject: Subject,
  metric:
    | "coverage"
    | "understanding"
    | "retention"
) {
  if (
    !subject.topics.length
  ) {
    return 0;
  }

  return clamp(
    subject.topics.reduce(
      (sum, topic) =>
        sum +
        clamp(
          topic[metric]
        ),
      0
    ) /
      subject.topics.length
  );
}

/* =========================================================
   ACTIVITY CHART
========================================================= */

function ActivityChart({
  activities,
}: {
  activities: Activity[];
}) {
  if (!activities.length) {
    return (
      <div className="mt-8 flex h-[150px] items-center justify-center rounded-2xl border border-dashed border-black/[0.08] dark:border-white/[0.08]">

        <p className="text-[10px] text-black/30 dark:text-white/30">
          Your activity trend will appear
          here as you learn.
        </p>

      </div>
    );
  }

  const now =
    Date.now();

  const buckets =
    Array.from(
      {
        length: 12,
      },
      (_, index) => {

        const end =
          now -
          (11 - index) *
            24 *
            60 *
            60 *
            1000;

        const start =
          end -
          24 *
            60 *
            60 *
            1000;

        return activities.filter(
          (activity) => {

            const timestamp =
              new Date(
                activity.createdAt
              ).getTime();

            return (
              timestamp >=
                start &&
              timestamp <
                end
            );
          }
        ).length;
      }
    );

  const max =
    Math.max(
      ...buckets,
      1
    );

  return (
    <div className="mt-8">

      <div className="flex h-[150px] items-end gap-2">

        {buckets.map(
          (
            count,
            index
          ) => {

            const height =
              Math.max(
                8,
                (count /
                  max) *
                  100
              );

            return (
              <div
                key={index}
                className="flex h-full flex-1 items-end"
              >

                <div
                  className="w-full rounded-t-lg bg-black/80 transition-all dark:bg-white/80"
                  style={{
                    height: `${height}%`,
                  }}
                  title={`${count} ${
                    count === 1
                      ? "activity"
                      : "activities"
                  }`}
                />

              </div>
            );
          }
        )}

      </div>

      <div className="mt-3 flex justify-between text-[8px] text-black/25 dark:text-white/25">

        <span>
          11 days ago
        </span>

        <span>
          Today
        </span>

      </div>

    </div>
  );
}
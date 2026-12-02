import { apiClient } from "@/lib/apiClient";

/* =========================================================
   RECALL TYPES
========================================================= */

export type RecallQuestion = {
  id: string;
  question: string;
  options: string[];
};

export type RecallResult = {
  isCorrect: boolean;
  score: number;
  explanation: string;
};

/* =========================================================
   RAW TOPIC PROGRESS
   Matches MongoDB TopicProgress document
========================================================= */

export type TopicProgressItem = {
  _id?: string;

  subjectId: string;

  topicId: string;

  subtopicId: string | null;

  completed: boolean;

  completedAt?: string | null;

  lastRecallScore?: number | null;

  recallAttempts?: number;

  recallCorrect?: number;

  understanding?: number;

  retention?: number;

  quizScore?: number;

  learningHealth?: number;

  lastActivityAt?: string | null;

  createdAt?: string;

  updatedAt?: string;
};

/* =========================================================
   DASHBOARD TOPIC
========================================================= */

export type TopicProgress = {
  id: string;

  name: string;

  coverage: number;

  understanding: number;

  retention: number;

  quizScore: number;

  learningHealth: number;

  status:
    | "mastered"
    | "learning"
    | "needs_revision"
    | "weak";

  lastStudiedAt: string | null;

  lastReviewedAt: string | null;
};

/* =========================================================
   DASHBOARD SUBJECT
========================================================= */

export type SubjectProgress = {
  id: string;

  code: string;

  name: string;

  faculty?: string;

  year?: string;

  semester?: string;

  learningHealth: number;

  metrics: {
    coverage: number;

    understanding: number;

    retention: number;

    quizScore: number;
  };

  topics: TopicProgress[];
};

/* =========================================================
   ACTIVITY
========================================================= */

export type ProgressActivity = {
  id: string;

  type: string;

  title: string;

  subject?: string | null;

  score?: number;

  createdAt: string;
};

/* =========================================================
   FULL STUDENT PROGRESS
========================================================= */

export type StudentProgress = {
  overview: {
    learningHealth: number;
    topicsMastered: number;
    totalTopics: number;
    quizAverage: number;
    topicsNeedingAttention: number;
    weeklyChange: number;
  };

  subjects: SubjectProgress[];

  attention: TopicProgress[];

  activities: ProgressActivity[];

  lastSyncedAt: string;
};

/* =========================================================
   API RESPONSE TYPES
========================================================= */

type StudentProgressResponse = {
  success: boolean;

  message?: string;

  data?: StudentProgress;
};

type SubjectProgressResponse = {
  success: boolean;

  message?: string;

  progress?: TopicProgressItem[];
};

type RecallResponse = {
  success: boolean;

  message?: string;

  assessment?: RecallQuestion;
};

type RecallAnswerResponse = {
  success: boolean;

  message?: string;

  result?: RecallResult;
};

type CompleteTopicResponse = {
  success: boolean;

  message?: string;

  progress?: TopicProgressItem | null;
};

/* =========================================================
   PROGRESS SERVICE
========================================================= */

export const progressService = {
  /* =======================================================
     GET FULL STUDENT PROGRESS

     GET
     /api/student/progress

     Used by:

     app/student/progress/page.tsx
  ======================================================= */

async getStudentProgress(): Promise<StudentProgress> {
  const response = await apiClient(
    "/api/student/progress",
    {
      method: "GET",
    }
  );

  console.log(
    "========== STUDENT PROGRESS SERVICE =========="
  );

  console.log(
    "RAW RESPONSE:",
    response
  );

  /*
   * Your backend currently returns:
   *
   * {
   *   success: true,
   *   progress: [...]
   * }
   *
   * So use response.progress.
   */

  if (!response?.success) {
    throw new Error(
      response?.message ||
        "Failed to load student progress"
    );
  }

  const progress =
    Array.isArray(response.progress)
      ? response.progress
      : Array.isArray(response.data)
      ? response.data
      : Array.isArray(response.data?.progress)
      ? response.data.progress
      : [];

  console.log(
    "NORMALIZED PROGRESS:",
    progress
  );

  /*
   * We have valid progress records.
   */
  if (!Array.isArray(progress)) {
    throw new Error(
      "Invalid progress response"
    );
  }

  /*
   * Return the actual records for now.
   *
   * The page expects StudentProgress,
   * so convert the raw records into
   * the dashboard structure.
   */

  const totalTopics =
    progress.length;

  const completedTopics =
    progress.filter(
      (item: TopicProgressItem) =>
        item.completed
    ).length;

  const understandingValues =
    progress
      .map(
        (item: TopicProgressItem) =>
          Number(
            item.understanding ?? 0
          )
      );

  const retentionValues =
    progress
      .map(
        (item: TopicProgressItem) =>
          Number(
            item.retention ?? 0
          )
      );

  const quizValues =
    progress
      .map(
        (item: TopicProgressItem) =>
          Number(
            item.quizScore ?? 0
          )
      );

  const healthValues =
    progress
      .map(
        (item: TopicProgressItem) =>
          Number(
            item.learningHealth ?? 0
          )
      );

  const average = (
    values: number[]
  ) => {
    if (!values.length) {
      return 0;
    }

    return Math.round(
      values.reduce(
        (sum, value) =>
          sum + value,
        0
      ) / values.length
    );
  };

  const understanding =
    average(
      understandingValues
    );

  const retention =
    average(
      retentionValues
    );

  const quizScore =
    average(
      quizValues
    );

  const learningHealth =
    average(
      healthValues
    );

  const coverage =
    totalTopics > 0
      ? Math.round(
          (completedTopics /
            totalTopics) *
            100
        )
      : 0;

  /*
   * Convert raw TopicProgress
   * records into dashboard topics.
   *
   * The backend doesn't currently
   * send topic names, so don't invent
   * names here.
   */

  const topics: TopicProgress[] =
    progress.map(
      (
        item: TopicProgressItem
      ) => {
        const health =
          Number(
            item.learningHealth ??
              0
          );

        let status:
          | "mastered"
          | "learning"
          | "needs_revision"
          | "weak";

        if (
          health >= 80
        ) {
          status =
            "mastered";
        } else if (
          health >= 60
        ) {
          status =
            "learning";
        } else if (
          health >= 40
        ) {
          status =
            "needs_revision";
        } else {
          status =
            "weak";
        }

        return {
          id:
            item.subtopicId ||
            item.topicId,

          name:
            item.subtopicId
              ? `Subtopic ${item.subtopicId}`
              : `Topic ${item.topicId}`,

          coverage:
            item.completed
              ? 100
              : 0,

          understanding:
            Number(
              item.understanding ??
                0
            ),

          retention:
            Number(
              item.retention ??
                0
            ),

          quizScore:
            Number(
              item.quizScore ??
                0
            ),

          learningHealth:
            health,

          status,

          lastStudiedAt:
            item.lastActivityAt ??
            item.completedAt ??
            null,

          lastReviewedAt:
            item.lastActivityAt ??
            null,
        };
      }
    );

  /*
   * Topics that need attention.
   */

  const attention =
    topics.filter(
      (topic) =>
        topic.learningHealth <
        60
    );

  /*
   * Recent activities.
   */

  const activities: ProgressActivity[] =
    progress
      .filter(
        (
          item: TopicProgressItem
        ) =>
          item.lastActivityAt
      )
      .sort(
        (
          a: TopicProgressItem,
          b: TopicProgressItem
        ) =>
          new Date(
            b.lastActivityAt ||
              0
          ).getTime() -
          new Date(
            a.lastActivityAt ||
              0
          ).getTime()
      )
      .slice(0, 10)
      .map(
        (
          item: TopicProgressItem
        ) => ({
          id:
            item._id ||
            `${item.topicId}-${item.subtopicId}`,

          type:
            item.completed
              ? "completed"
              : "learning",

          title:
            item.subtopicId
              ? `Completed subtopic`
              : `Completed topic`,

          subject:
            item.subjectId,

          score:
            item.lastRecallScore ??
            undefined,

          createdAt:
            item.lastActivityAt ||
            item.updatedAt ||
            new Date().toISOString(),
        })
      );

  const result: StudentProgress = {
    overview: {
      learningHealth,

      topicsMastered:
        topics.filter(
          (topic) =>
            topic.status ===
            "mastered"
        ).length,

      totalTopics,

      quizAverage:
        quizScore,

      topicsNeedingAttention:
        attention.length,

      weeklyChange: 0,
    },

    /*
     * We don't yet have enough information
     * from this endpoint to build real
     * subject grouping.
     *
     * Keep the raw progress available
     * through topics for now.
     */

    subjects:
      progress.length > 0
        ? [
            {
              id:
                progress[0]
                  ?.subjectId || "",

              code: "",

              name:
                "Current Subject",

              learningHealth,

              metrics: {
                coverage,

                understanding,

                retention,

                quizScore,
              },

              topics,
            },
          ]
        : [],

    attention,

    activities,

    lastSyncedAt:
      new Date().toISOString(),
  };

  console.log(
    "========== FINAL NORMALIZED PROGRESS =========="
  );

  console.log(
    JSON.stringify(
      result,
      null,
      2
    )
  );

  return result;
},
  /* =======================================================
     GET SUBJECT PROGRESS

     GET
     /api/student/progress?subjectId=...

     Used when a particular subject needs its
     raw TopicProgress records.
  ======================================================= */

  async getSubjectProgress(
    subjectId: string
  ): Promise<TopicProgressItem[]> {
    if (!subjectId) {
      throw new Error(
        "subjectId is required"
      );
    }

    console.log(
      "GETTING SUBJECT PROGRESS:",
      subjectId
    );

    const response =
      (await apiClient(
        `/api/student/progress?subjectId=${encodeURIComponent(
          subjectId
        )}`,
        {
          method: "GET",
        }
      )) as SubjectProgressResponse;

    console.log(
      "SUBJECT PROGRESS RESPONSE:",
      response
    );

    if (!response?.success) {
      throw new Error(
        response?.message ||
          "Failed to load subject progress"
      );
    }

    const progress =
      Array.isArray(
        response.progress
      )
        ? response.progress
        : [];

    console.log(
      "SUBJECT PROGRESS RECORDS:",
      progress.length
    );

    return progress;
  },

  /* =======================================================
     GENERATE AI RECALL QUESTION

     POST
     /api/student/progress/recall
  ======================================================= */

  async generateRecallQuestion(
    payload: {
      subjectId: string;

      topicId: string;

      subtopicId?: string;

      unitTitle: string;

      mainTopicTitle: string;

      subtopicTitle: string;

      subtopicContent: string;
    }
  ): Promise<RecallQuestion> {
    console.log(
      "================================"
    );

    console.log(
      "GENERATE RECALL QUESTION"
    );

    console.log(
      "RECALL PAYLOAD:",
      payload
    );

    console.log(
      "================================"
    );

    const response =
      (await apiClient(
        "/api/student/progress/recall",
        {
          method: "POST",

          body:
            JSON.stringify(payload),
        }
      )) as RecallResponse;

    console.log(
      "RECALL API RESPONSE:",
      response
    );

    if (!response?.success) {
      throw new Error(
        response?.message ||
          "Failed to generate recall question"
      );
    }

    if (!response.assessment) {
      console.error(
        "RECALL ASSESSMENT MISSING:",
        response
      );

      throw new Error(
        "Recall question was not returned"
      );
    }

    return response.assessment;
  },

  /* =======================================================
     ANSWER AI RECALL QUESTION

     POST
     /api/student/progress/recall/answer

     This updates:

     - recallAttempts
     - recallCorrect
     - lastRecallScore
     - understanding
     - learningHealth
     - completed
  ======================================================= */

  async answerRecallQuestion(
    payload: {
      assessmentId: string;

      answer: number;
    }
  ): Promise<RecallResult> {
    console.log(
      "================================"
    );

    console.log(
      "ANSWER RECALL QUESTION"
    );

    console.log(
      "ANSWER PAYLOAD:",
      payload
    );

    console.log(
      "================================"
    );

    const response =
      (await apiClient(
        "/api/student/progress/recall/answer",
        {
          method: "POST",

          body:
            JSON.stringify(payload),
        }
      )) as RecallAnswerResponse;

    console.log(
      "RECALL ANSWER RESPONSE:",
      response
    );

    if (!response?.success) {
      throw new Error(
        response?.message ||
          "Failed to submit recall answer"
      );
    }

    if (!response.result) {
      console.error(
        "RECALL RESULT MISSING:",
        response
      );

      throw new Error(
        "Recall result was not returned"
      );
    }

    return response.result;
  },

  /* =======================================================
     COMPLETE TOPIC / SUBTOPIC

     POST
     /api/student/progress/complete

     IMPORTANT:

     This should be called AFTER the recall
     question has been answered successfully.
  ======================================================= */

  async completeTopic(
    payload: {
      subjectId: string;

      topicId: string;

      subtopicId?: string;
    }
  ): Promise<CompleteTopicResponse> {
    console.log(
      "================================"
    );

    console.log(
      "COMPLETE TOPIC"
    );

    console.log(
      "COMPLETE PAYLOAD:",
      payload
    );

    console.log(
      "================================"
    );

    const response =
      (await apiClient(
        "/api/student/progress/complete",
        {
          method: "POST",

          body:
            JSON.stringify(payload),
        }
      )) as CompleteTopicResponse;

    console.log(
      "COMPLETE TOPIC RESPONSE:",
      response
    );

    if (!response?.success) {
      throw new Error(
        response?.message ||
          "Failed to save progress"
      );
    }

    return response;
  },
};
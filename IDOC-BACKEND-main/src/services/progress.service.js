const LearningActivity = require("../models/LearningActivity");
const TopicProgress = require("../models/TopicProgress");

// IMPORTANT:
// Change these two imports to match your actual model filenames.
const Subject = require("../models/Subject");
const Topic = require("../models/Topic");


/* =========================================================
   SCORE HELPERS
========================================================= */

const clamp = (value) => {
    if (!Number.isFinite(value)) return 0;

    return Math.max(
        0,
        Math.min(100, Math.round(value))
    );
};


const calculateLearningHealth = ({
    coverage,
    understanding,
    retention,
    quizScore,
}) => {
    return clamp(
        coverage * 0.30 +
        understanding * 0.30 +
        retention * 0.20 +
        quizScore * 0.20
    );
};


const getStatus = (score) => {
    if (score >= 85) return "mastered";

    if (score >= 65) return "learning";

    if (score >= 45) return "needs_revision";

    return "weak";
};


/* =========================================================
   CALCULATE TOPIC PROGRESS
========================================================= */

const calculateTopicProgress = async ({
    studentId,
    subjectId,
    topicId,
}) => {

    const activities =
        await LearningActivity.find({
            studentId,
            subjectId,
            topicId,
        })
            .sort({ createdAt: -1 })
            .lean();


    if (!activities.length) {

        return {
            coverage: 0,
            understanding: 0,
            retention: 0,
            quizScore: 0,
            learningHealth: 0,
            status: "weak",
            lastStudiedAt: null,
            lastReviewedAt: null,
        };

    }


    /* -------------------------------------------------------
       COVERAGE
    ------------------------------------------------------- */

    const coverageActivities =
        activities.filter((activity) =>
            [
                "lesson",
                "note",
                "video",
                "ai_session",
            ].includes(activity.type)
        );

    /*
     * Temporary calculation.
     *
     * Later we can make this more accurate using actual
     * learning units/content completion.
     */

    const coverage = clamp(
        Math.min(
            coverageActivities.length * 20,
            100
        )
    );


    /* -------------------------------------------------------
       QUIZ
    ------------------------------------------------------- */

    const quizActivities =
        activities.filter(
            (activity) =>
                activity.type === "quiz" &&
                typeof activity.metadata?.score ===
                "number"
        );


    let quizScore = 0;

    if (quizActivities.length) {

        quizScore = clamp(
            quizActivities.reduce(
                (sum, activity) =>
                    sum +
                    activity.metadata.score,
                0
            ) / quizActivities.length
        );

    }


    /* -------------------------------------------------------
       UNDERSTANDING
    ------------------------------------------------------- */

    const practiceActivities =
        activities.filter(
            (activity) =>
                activity.type === "practice" &&
                typeof activity.metadata?.score ===
                "number"
        );


    const understandingScores = [
        ...quizActivities.map(
            (activity) =>
                activity.metadata.score
        ),

        ...practiceActivities.map(
            (activity) =>
                activity.metadata.score
        ),
    ];


    let understanding = 0;

    if (understandingScores.length) {

        understanding = clamp(
            understandingScores.reduce(
                (sum, score) =>
                    sum + score,
                0
            ) /
            understandingScores.length
        );

    }


    /* -------------------------------------------------------
       RETENTION
    ------------------------------------------------------- */

    const revisionActivities =
        activities.filter(
            (activity) =>
                activity.type === "revision"
        );


    let retention = understanding;


    /*
     * Revision activity currently gives a boost.
     *
     * We can replace this later with proper spaced
     * repetition / recall calculations.
     */

    if (revisionActivities.length > 0) {

        retention = clamp(
            understanding + 10
        );

    }


    /* -------------------------------------------------------
       LAST ACTIVITY
    ------------------------------------------------------- */

    const lastStudiedAt =
        activities[0]?.createdAt ||
        null;


    const lastReviewedAt =
        revisionActivities[0]?.createdAt ||
        null;


    /* -------------------------------------------------------
       FINAL HEALTH
    ------------------------------------------------------- */

    const learningHealth =
        calculateLearningHealth({
            coverage,
            understanding,
            retention,
            quizScore,
        });


    return {
        coverage,
        understanding,
        retention,
        quizScore,

        learningHealth,

        status:
            getStatus(learningHealth),

        lastStudiedAt,
        lastReviewedAt,
    };
};


/* =========================================================
   UPDATE STORED TOPIC PROGRESS
========================================================= */

const updateTopicProgress = async ({
    studentId,
    subjectId,
    topicId,
}) => {

    const calculated =
        await calculateTopicProgress({
            studentId,
            subjectId,
            topicId,
        });


    const progress =
        await TopicProgress.findOneAndUpdate(
            {
                studentId,
                topicId,
            },

            {
                $set: {
                    subjectId,
                    ...calculated,
                },
            },

            {
                new: true,
                upsert: true,
            }
        ).lean();


    return progress;
};


/* =========================================================
   GET STUDENT PROGRESS
========================================================= */

const getStudentProgress = async (req, res) => {
    try {
        console.log(
            "========== GET STUDENT PROGRESS =========="
        );

        console.log(
            "USER:",
            req.user
        );

        const studentId = req.user.id;

        const { subjectId } = req.query;

        console.log(
            "QUERY:",
            req.query
        );

        /* =====================================================
           SUBJECT-SPECIFIC REQUEST
           
           GET /api/student/progress?subjectId=...
        ===================================================== */

        if (subjectId) {
            const progress =
                await TopicProgress.find({
                    studentId,
                    subjectId,
                }).lean();

            console.log(
                "SUBJECT PROGRESS COUNT:",
                progress.length
            );

            return res.status(200).json({
                success: true,

                data: {
                    student: {
                        id: studentId,
                        name: req.user.name || "Student",
                    },

                    academicYear: "2026–27",

                    semester: "Semester 1",

                    subjects: [],

                    attention: [],

                    activities: [],

                    overall: 0,

                    weeklyChange: 0,

                    lastSyncedAt: new Date().toISOString(),

                    // TEMPORARY — useful for verifying the data
                    rawProgress: progress,
                },
            });
        }

        /* =====================================================
           FULL STUDENT DASHBOARD
           
           GET /api/student/progress
        ===================================================== */

        const progress =
            await TopicProgress.find({
                studentId,
            }).lean();

        console.log(
            "PROGRESS QUERY:",
            {
                studentId,
            }
        );

        console.log(
            "PROGRESS COUNT:",
            progress.length
        );

        console.log(
            "PROGRESS DATA:",
            JSON.stringify(
                progress,
                null,
                2
            )
        );

        /* =====================================================
           RETURN DASHBOARD FORMAT
        ===================================================== */

        const completedCount =
            progress.filter(
                (item) => item.completed
            ).length;

        const totalProgressRecords =
            progress.length;

        const understandingValues =
            progress
                .map(
                    (item) =>
                        Number(
                            item.understanding || 0
                        )
                );

        const recallValues =
            progress
                .map(
                    (item) =>
                        Number(
                            item.lastRecallScore || 0
                        )
                );

        const understanding =
            understandingValues.length
                ? understandingValues.reduce(
                    (sum, value) =>
                        sum + value,
                    0
                ) /
                understandingValues.length
                : 0;

        const retentionValues =
            progress
                .map(
                    (item) =>
                        Number(
                            item.retention || 0
                        )
                );

        const retention =
            retentionValues.length
                ? retentionValues.reduce(
                    (sum, value) =>
                        sum + value,
                    0
                ) /
                retentionValues.length
                : 0;

        const recallScore =
            recallValues.length
                ? recallValues.reduce(
                    (sum, value) =>
                        sum + value,
                    0
                ) /
                recallValues.length
                : 0;

        const coverage =
            totalProgressRecords > 0
                ? (completedCount /
                    totalProgressRecords) *
                100
                : 0;

        const overall =
            Math.round(
                coverage * 0.3 +
                understanding * 0.3 +
                retention * 0.2 +
                recallScore * 0.2
            );

        /* =====================================================
           ATTENTION TOPICS
        ===================================================== */

        const attention =
            progress
                .filter(
                    (item) =>
                        Number(
                            item.understanding || 0
                        ) < 60 ||
                        Number(
                            item.retention || 0
                        ) < 60
                )
                .map((item) => ({
                    id:
                        item.subtopicId ||
                        item.topicId,

                    name:
                        item.subtopicId ||
                        item.topicId,

                    coverage:
                        item.completed
                            ? 100
                            : 0,

                    understanding:
                        Number(
                            item.understanding || 0
                        ),

                    retention:
                        Number(
                            item.retention || 0
                        ),

                    quizScore:
                        Number(
                            item.quizScore || 0
                        ),

                    learningHealth:
                        Number(
                            item.learningHealth || 0
                        ),

                    status:
                        Number(
                            item.understanding || 0
                        ) < 40
                            ? "weak"
                            : "needs_revision",

                    lastStudiedAt:
                        item.lastActivityAt ||
                        null,

                    lastReviewedAt:
                        item.completedAt ||
                        null,
                }));

        /* =====================================================
           FINAL DASHBOARD RESPONSE
        ===================================================== */

        const response = {
            success: true,

            data: {
                student: {
                    id: studentId,

                    name:
                        req.user.name ||
                        "Student",
                },

                academicYear:
                    "2026–27",

                semester:
                    "Semester 1",

                /*
                 * We will populate this from the syllabus
                 * in the next step.
                 */
                subjects: [],

                attention,

                activities: [],

                overall,

                weeklyChange: 0,

                lastSyncedAt:
                    new Date().toISOString(),

                /*
                 * Temporary debug field.
                 *
                 * Remove after everything works.
                 */
                rawProgress: progress,
            },
        };

        console.log(
            "FINAL PROGRESS RESPONSE:",
            JSON.stringify(
                response,
                null,
                2
            )
        );

        return res.status(200).json(
            response
        );

    } catch (error) {
        console.error(
            "GET STUDENT PROGRESS ERROR:",
            error
        );

        return res.status(500).json({
            success: false,

            message:
                error.message ||
                "Failed to load student progress",
        });
    }
};


/* =========================================================
   CALCULATE OVERALL
========================================================= */

function calculateOverall(progress) {
    if (!Array.isArray(progress) || !progress.length) {
        return 0;
    }

    const values = progress.map((item) => {
        const coverage =
            Number(item.coverage || 0);

        const understanding =
            Number(item.understanding || 0);

        const retention =
            Number(item.retention || 0);

        const quizScore =
            Number(item.quizScore || 0);

        /*
         * Same basic weighting used by the frontend.
         */
        return (
            coverage * 0.3 +
            understanding * 0.3 +
            retention * 0.2 +
            quizScore * 0.2
        );
    });

    const average =
        values.reduce(
            (sum, value) => sum + value,
            0
        ) / values.length;

    return Math.round(
        Math.max(
            0,
            Math.min(100, average)
        )
    );
}

module.exports = {
    getStudentProgress,
    updateTopicProgress,
    calculateTopicProgress,
    calculateLearningHealth,
    getStatus,
};
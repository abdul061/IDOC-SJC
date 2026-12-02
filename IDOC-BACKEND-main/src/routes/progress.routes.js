const express = require("express");

const router = express.Router();

/* =========================================================
   CONTROLLERS
========================================================= */

const {
  getStudentProgress,
  completeTopic,
} = require("../controllers/progress.controller");

const {
  createRecallAssessment,
  answerRecallAssessment,
} = require("../controllers/learningAssessment.controller");

const authenticateUser = require("../middleware/auth.middleware")
const allowRoles = require("../middleware/role.middleware");
/* =========================================================
   AUTHENTICATION
========================================================= */

/*
 * IMPORTANT:
 *
 * Replace this import with the SAME authentication
 * middleware used by your existing student routes.
 *
 * Example:
 *
 * const { protect } = require("../middleware/auth");
 *
 * OR:
 *
 * const authMiddleware =
 *   require("../middleware/authMiddleware");
 *
 * Do NOT create another authentication system.
 */

// const { protect } = require("../middleware/auth");


/* =========================================================
   GET STUDENT PROGRESS
========================================================= */

/*
 * GET
 * /api/student/progress
 *
 * Returns:
 *
 * - overall learning health
 * - subject progress
 * - topic progress
 * - topics needing attention
 * - recent learning activities
 */

router.get(
  "/",
  authenticateUser,
  allowRoles("student"),
  // protect,
  getStudentProgress
);


/* =========================================================
   COMPLETE TOPIC
========================================================= */

/*
 * POST
 * /api/student/progress/complete
 *
 * Called after the student successfully completes
 * the learning + recall flow.
 *
 * Body:
 *
 * {
 *   subjectId: "...",
 *   topicId: "...",
 *   subtopicId: "..."
 * }
 */

router.post(
  "/complete",
  authenticateUser,
  allowRoles("student"),
  // protect,
  completeTopic
);


/* =========================================================
   GENERATE AI RECALL QUESTION
========================================================= */

/*
 * POST
 * /api/student/progress/recall
 *
 * Generates an AI-powered question based on the
 * topic the student has just studied.
 *
 * Body:
 *
 * {
 *   subjectId: "...",
 *   topicId: "...",
 *   subtopicId: "...",
 *   unitTitle: "...",
 *   mainTopicTitle: "...",
 *   subtopicTitle: "...",
 *   subtopicContent: "..."
 * }
 */

router.post(
  "/recall",
  authenticateUser,
  allowRoles("student"),
  // protect,
  createRecallAssessment
);


/* =========================================================
   ANSWER AI RECALL QUESTION
========================================================= */

/*
 * POST
 * /api/student/progress/recall/answer
 *
 * Body:
 *
 * {
 *   assessmentId: "...",
 *   answer: 1
 * }
 *
 * The backend checks the answer against the stored
 * correct answer.
 */

router.post(
  "/recall/answer",
  authenticateUser,
  allowRoles("student"),
  // protect,
  answerRecallAssessment
);

/* =========================================================
   EXPORT ROUTER
========================================================= */

module.exports = router;
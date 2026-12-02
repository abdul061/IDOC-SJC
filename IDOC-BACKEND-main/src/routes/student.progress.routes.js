const express = require("express");

const {
  getStudentProgress,
  completeTopic,
} = require("../controllers/student.progress.controller");

const authMiddleware = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");

const router = express.Router();


// Get logged-in student's progress
router.get(
  "/",
  authMiddleware,
  allowRoles("student"),
  getStudentProgress
);


// Mark a topic as completed
router.post(
  "/topics/:topicId/complete",
  authMiddleware,
  allowRoles("student"),
  completeTopic
);


module.exports = router;
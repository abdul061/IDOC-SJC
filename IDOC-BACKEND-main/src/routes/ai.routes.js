const express = require("express");

const {
  generateContent,
  createTeachingPlan,
  generateTopicExplanation
} = require("../controllers/ai.controller");
const authenticateUser = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");
const router = express.Router();

router.post(
  "/generate",
  authenticateUser,
  allowRoles("staff", "hod"),
  generateContent
);

router.post(
  "/teaching-plan",
  authenticateUser,
  createTeachingPlan
);
router.post(
  "/subjects/topic/explanation",
  authenticateUser,
  allowRoles("student"),
  generateTopicExplanation
);
module.exports = router;

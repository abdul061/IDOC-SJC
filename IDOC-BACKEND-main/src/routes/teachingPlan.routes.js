const express = require("express");

const {
  saveTeachingPlan,
  getMyTeachingPlans,
} = require("../controllers/teachingPlan.controller");

const authenticateUser = require("../middleware/auth.middleware");

const router = express.Router();

router.post(
  "/",
  authenticateUser,
  saveTeachingPlan
);

router.get(
  "/my",
  authenticateUser,
  getMyTeachingPlans
);

module.exports = router;
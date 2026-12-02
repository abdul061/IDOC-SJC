const express = require("express");

const {
  getStudentProfile,
  createStudentProfile,
} = require("../controllers/student.profile.controller");

const authMiddleware = require("../middleware/auth.middleware");

const router = express.Router();

router.get(
  "/profile",
  authMiddleware,
  getStudentProfile
);

router.post(
  "/profile",
  authMiddleware,
  createStudentProfile
);

module.exports = router;
const express = require("express");

const {
  getStudentProfile,
  createStudentProfile,
  updateStudentPersonalProfile,
  requestStudentAcademicChange,
} = require("../controllers/student.profile.controller");

const authMiddleware = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/profile", authMiddleware, getStudentProfile);
router.post("/profile", authMiddleware, createStudentProfile);
router.put("/profile", authMiddleware, updateStudentPersonalProfile);
router.post("/profile/change-request", authMiddleware, requestStudentAcademicChange);

module.exports = router;

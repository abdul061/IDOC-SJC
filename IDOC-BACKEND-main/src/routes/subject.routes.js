const express = require("express");

const {
  createSubject,
  getSubjects,
  getSubjectById,
  updateSubject,
  deleteSubject,
} = require("../controllers/subject.controller");

const authenticateUser = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");
const {
  getStudentSubjectDetails,
} = require("../controllers/subject.controller");
const router = express.Router();


router.get("/", authenticateUser, getSubjects);

router.get("/:id", authenticateUser, getSubjectById);
router.get(
  "/subject/:subjectId",
  authenticateUser,
  getStudentSubjectDetails
);
router.post("/", authenticateUser, allowRoles("hod"), createSubject);

router.patch("/:id", authenticateUser, allowRoles("hod"), updateSubject);

router.delete("/:id", authenticateUser, allowRoles("hod"), deleteSubject);

module.exports = router;
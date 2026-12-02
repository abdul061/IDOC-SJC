const express = require("express");

const {
  getAssignments,
  createAssignment,
  deleteAssignment,
  getMyAssignments
} = require("../controllers/subjectAssignment.controller");
const authenticateUser = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");
const router = express.Router();

router.use(authenticateUser);
router.get("/", allowRoles("hod", "admin"), getAssignments);

router.post("/", allowRoles("hod", "admin"), createAssignment);

router.delete("/:id", allowRoles("hod", "admin"), deleteAssignment);

router.get("/my", allowRoles("staff"), getMyAssignments);

module.exports = router;

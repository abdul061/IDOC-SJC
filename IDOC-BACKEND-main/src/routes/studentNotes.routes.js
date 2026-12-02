const express = require("express");

const {
  getStudentNotes,
} = require("../controllers/studentNotes.controller");

const authenticateUser = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");

const router = express.Router();

router.get(
  "/notes",
  authenticateUser,
  allowRoles("student"),
  getStudentNotes
);

module.exports = router;
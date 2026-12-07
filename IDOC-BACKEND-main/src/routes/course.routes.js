const express = require("express");

const {
  createCourse,
  getCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
} = require("../controllers/course.controller");

const authenticateUser = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");

const router = express.Router();

router.get("/", authenticateUser, getCourses);

router.get("/:id", authenticateUser, getCourseById);

router.post("/", authenticateUser, allowRoles("admin", "hod"), createCourse);

router.patch("/:id", authenticateUser, allowRoles("hod"), updateCourse);

router.delete("/:id", authenticateUser, allowRoles("hod"), deleteCourse);

module.exports = router;

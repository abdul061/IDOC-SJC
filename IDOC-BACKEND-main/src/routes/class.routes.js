const express = require("express");

const {
  createClass,
  getClasses,
  getClassById,
  updateClass,
  deleteClass,
} = require("../controllers/class.controller");

const authenticateUser = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");

const router = express.Router();

router.get("/", authenticateUser, getClasses);

router.get("/:id", authenticateUser, getClassById);

router.post("/", authenticateUser, allowRoles("hod"), createClass);

router.patch("/:id", authenticateUser, allowRoles("hod"), updateClass);

router.delete("/:id", authenticateUser, allowRoles("hod"), deleteClass);

module.exports = router;
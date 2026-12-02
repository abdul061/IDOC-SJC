const express = require("express");

const {
  getStaffProfile,
  getAllStaff,
} = require("../controllers/staff.controller");

const authenticateUser = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");

const router = express.Router();

router.get(
  "/profile",
  authenticateUser,
  allowRoles("staff"),
  getStaffProfile
);
router.get("/", authenticateUser, allowRoles("hod", "admin"), getAllStaff);
module.exports = router;

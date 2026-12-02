const express = require("express");

const {
  createContent,
  getContent,
  getContentById,
  updateContent,
  publishContent,
  deleteContent,
} = require("../controllers/content.controller");

const authenticateUser = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");

const router = express.Router();

router.get("/", authenticateUser, getContent);

router.get("/:id", authenticateUser, getContentById);

router.post("/", authenticateUser, allowRoles("staff", "hod"), createContent);

router.patch("/:id", authenticateUser, allowRoles("staff", "hod"), updateContent);

router.patch("/:id/publish", authenticateUser, allowRoles("staff", "hod"), publishContent);

router.delete("/:id", authenticateUser, allowRoles("hod"), deleteContent);

module.exports = router;
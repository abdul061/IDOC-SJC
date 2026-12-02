const express = require("express");

const {
  createTopic,
  getTopics,
  getTopicById,
  updateTopic,
  deleteTopic,
} = require("../controllers/topic.controller");

const authenticateUser = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");

const router = express.Router();

router.get("/", authenticateUser, getTopics);

router.get("/:id", authenticateUser, getTopicById);

router.post("/", authenticateUser, allowRoles("hod", "staff"), createTopic);

router.patch("/:id", authenticateUser, allowRoles("hod", "staff"), updateTopic);

router.delete("/:id", authenticateUser, allowRoles("hod"), deleteTopic);


module.exports = router;
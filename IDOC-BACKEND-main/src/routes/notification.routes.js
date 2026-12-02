const express = require("express");
const authenticateUser = require("../middleware/auth.middleware");
const controller = require("../controllers/notification.controller");
const router = express.Router();
router.use(authenticateUser);
router.get("/", controller.list);
router.post("/:id/read", controller.markRead);
module.exports = router;

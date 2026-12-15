const express = require("express");
const authenticateUser = require("../middleware/auth.middleware");
const { getCurrentUser, updateCurrentUserPersonal } = require("../controllers/auth.controller");

const router = express.Router();

router.get("/", authenticateUser, getCurrentUser);
router.put("/", authenticateUser, updateCurrentUserPersonal);

module.exports = router;

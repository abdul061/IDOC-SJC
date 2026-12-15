const express = require("express");
const authenticateUser = require("../middleware/auth.middleware");
const c = require("../controllers/faculty.controller");

const router = express.Router();

router.use(authenticateUser);

router.get("/profile", c.getFacultyProfile);
router.put("/profile", c.updateFacultyPersonalProfile);
router.post("/profile/change-request", c.requestFacultyChange);

module.exports = router;

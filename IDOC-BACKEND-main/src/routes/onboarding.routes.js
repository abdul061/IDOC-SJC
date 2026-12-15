const express = require("express");
const authenticateUser = require("../middleware/auth.middleware");
const c = require("../controllers/onboarding.controller");

const router = express.Router();

router.use(authenticateUser);

router.get("/student/options", c.getStudentOptions);
router.post("/student/complete", c.completeStudentOnboarding);

router.get("/faculty/options", c.getFacultyOptions);
router.post("/faculty/complete", c.completeFacultyOnboarding);

router.get("/hod/options", c.getHodOptions);
router.post("/hod/complete", c.completeHodOnboarding);

module.exports = router;

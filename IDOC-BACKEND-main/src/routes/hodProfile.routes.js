const express = require("express");
const authenticateUser = require("../middleware/auth.middleware");
const c = require("../controllers/hodProfile.controller");

const router = express.Router();

router.use(authenticateUser);

router.get("/profile", c.getHodProfile);
router.put("/profile", c.updateHodPersonalProfile);
router.post("/profile/change-request", c.requestHodDepartmentChange);

module.exports = router;

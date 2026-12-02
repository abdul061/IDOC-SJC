const express = require("express");
const {  loginUser,} = require("../controllers/auth.login.controller");
const loginRateLimiter = require("../middleware/login.rateLimit.middleware");
const { checkLoginAttempts, } = require("../middleware/account.login.middleware");

const router = express.Router();

router.post(  "/",  loginRateLimiter, checkLoginAttempts, loginUser);

module.exports = router;
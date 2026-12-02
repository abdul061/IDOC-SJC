const express = require("express");

const {
  logoutUser,
} = require("../controllers/auth.logout.controller");

const router = express.Router();

router.post("/", logoutUser);

module.exports = router;
const express = require("express");

const {
  registerUser,
} = require("../controllers/auth.register.controller");

const router = express.Router();

router.post("/", registerUser);

module.exports = router;
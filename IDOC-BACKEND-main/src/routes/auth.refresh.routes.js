const express = require("express");

const {
  refreshAccessToken,
} = require("../controllers/auth.refresh.controller");

const router = express.Router();

router.post("/", refreshAccessToken);

module.exports = router;
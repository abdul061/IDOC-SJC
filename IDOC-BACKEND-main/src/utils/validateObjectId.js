const mongoose = require("mongoose");

/**
 * Validate a MongoDB ObjectId string and send a consistent 400 JSON error if invalid.
 * Returns true if valid, false if a 400 response was sent.
 */
function ensureValidObjectId(id, res, label = "ID") {
  if (!id || !mongoose.Types.ObjectId.isValid(String(id))) {
    res.status(400).json({
      success: false,
      data: null,
      error: `Invalid ${label}`,
      message: `Invalid ${label}`,
    });
    return false;
  }
  return true;
}

module.exports = {
  ensureValidObjectId,
};

const mongoose = require("mongoose");

const savedTopicSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    topic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Topic",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

savedTopicSchema.index(
  { student: 1, topic: 1 },
  { unique: true }
);

module.exports = mongoose.model("SavedTopic", savedTopicSchema);
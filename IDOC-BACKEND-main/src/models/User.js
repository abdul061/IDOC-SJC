const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
    },

    role: {
      type: String,
      enum: ["student", "staff", "hod", "admin"],
      default: "student",
    },

    refreshToken: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// No pre-save middleware - store password as-is
// Method to compare password for login (plain comparison)
userSchema.methods.comparePassword = function (candidatePassword) {
  return this.password === candidatePassword;
};

module.exports = mongoose.model("User", userSchema);

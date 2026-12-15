const mongoose = require("mongoose");

const dayOrderSchema = new mongoose.Schema(
  {
    academicYear: { type: String, required: true, trim: true },
    startingDate: { type: Date, required: true },
    startingDateKey: { type: String, trim: true, default: "" },
    startingDayOrder: {
      type: Number,
      min: 1,
      max: 6,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "startingDayOrder must be an integer between 1 and 6",
      },
    },
    totalDayOrders: {
      type: Number,
      default: 6,
      min: 1,
      max: 6,
      validate: {
        validator: Number.isInteger,
        message: "totalDayOrders must be an integer between 1 and 6",
      },
    },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

dayOrderSchema.index({ academicYear: 1 }, { unique: true });
dayOrderSchema.index({ isActive: 1, updatedAt: -1 });

module.exports = mongoose.model("DayOrderSettings", dayOrderSchema);

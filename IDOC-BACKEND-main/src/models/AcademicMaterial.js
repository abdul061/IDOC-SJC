const mongoose = require("mongoose");

const materialVersionSchema = new mongoose.Schema({
  version: { type: Number, required: true },
  storageKey: { type: String, required: true },
  cloudinaryPublicId: { type: String, default: "" },
  cloudinaryAssetId: { type: String, default: "" },
  resourceType: { type: String, default: "raw" },
  format: { type: String, default: "" },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now },
}, { _id: true });
const questionSchema = new mongoose.Schema({ prompt: { type: String, required: true, trim: true, maxlength: 2000 }, answer: { type: String, default: "", maxlength: 10000 }, kind: { type: String, enum: ["short-answer", "long-answer", "unit-wise", "general"], default: "general" }, unit: { type: String, default: "" } }, { _id: true });
const questionVersionSchema = new mongoose.Schema({ version: { type: Number, required: true }, questions: { type: [questionSchema], default: [] }, uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, createdAt: { type: Date, default: Date.now } });

const academicMaterialSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  description: { type: String, default: "", maxlength: 4000 },
  type: { type: String, enum: ["pdf-notes", "document", "important-questions", "question-bank", "past-paper", "model-paper", "presentation", "study-material", "reference", "assignment", "other"], required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true, index: true },
  class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true, index: true },
  unit: { type: String, default: "" },
  academicYear: { type: String, default: "" },
  semester: { type: Number, min: 1, max: 12 },
  examinationType: { type: String, default: "" },
  verified: { type: Boolean, default: false },
  questions: { type: [questionSchema], default: [] },
  questionVersions: { type: [questionVersionSchema], default: [] },
  currentQuestionVersion: { type: Number, default: 0 },
  sections: [{ type: String, uppercase: true, trim: true }],
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
  currentVersion: { type: Number, default: 1 },
  versions: { type: [materialVersionSchema], default: [] },
}, { timestamps: true });

academicMaterialSchema.index({ status: 1, subject: 1, type: 1, title: "text", description: "text", unit: "text" });
module.exports = mongoose.model("AcademicMaterial", academicMaterialSchema);

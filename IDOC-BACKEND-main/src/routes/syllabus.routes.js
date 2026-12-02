const express = require("express");
const multer = require("multer");

const {
  uploadSyllabus,repairSyllabus
} = require("../controllers/syllabus.controller");
const {
  analyzeExtractedSyllabus,
} = require("../controllers/syllabusAI.controller");
const {authenticateUser} = require('../middleware/auth.middleware')
const {
  validateSyllabus,
  saveSyllabus,
  getSyllabusBySubject
} = require("../controllers/syllabus.controller");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024,
  },

fileFilter: (req, file, cb) => {
  const extension = file.originalname
    .split(".")
    .pop()
    .toLowerCase();

  const allowedExtensions = [
    "pdf",
    "doc",
    "docx",
  ];

  if (allowedExtensions.includes(extension)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        "Only PDF, DOC and DOCX files are allowed"
      )
    );
  }
},
});

router.post(
  "/extract",
  upload.single("syllabus"),
  uploadSyllabus
);
router.post(
  "/validate",
  validateSyllabus
);

router.post(
  "/repair",
  repairSyllabus
);
router.post(
  "/save",
  saveSyllabus
);
router.get(
  "/subject/:subjectId",
  // authenticateUser,
  getSyllabusBySubject
);
// router.post("/analyze",analyzeExtractedSyllabus);

module.exports = router;
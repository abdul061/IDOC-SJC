const express = require("express");
const multer = require("multer");
const {
  downloadTeachingNote,
  // other controllers
} = require("../controllers/teachingContent.controller");
const {
  analyzeTeachingContent,
  saveTeachingContent,
  getTeachingContent,
  getStudentTeachingContent
} = require("../controllers/teachingContent.controller");
const {
  uploadTeachingPDF,
} = require("../middleware/upload.middleware");
const authenticateUser = require('../middleware/auth.middleware')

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
  "/analyze",
  authenticateUser,
  upload.single("notes"),
  analyzeTeachingContent
);
router.post(
    "/save",
    authenticateUser,
    uploadTeachingPDF.single("file"),
    (req, res, next) => {
        console.log(
            "========== AFTER MULTER =========="
        );

        console.log("REQ FILE:", req.file);

        next();
    },
    saveTeachingContent
);
router.get(
  "/",
  authenticateUser,
  getTeachingContent
);
router.get(
    "/student",
    authenticateUser,
    getStudentTeachingContent
);
router.get(
  "/:id/download",
  authenticateUser,
  downloadTeachingNote
);
module.exports = router;
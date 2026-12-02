const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const authenticateUser = require("../middleware/auth.middleware");
const controller = require("../controllers/academicMaterial.controller");
const router = express.Router();
const directory = path.resolve(__dirname, "../../uploads/academic-materials");
fs.mkdirSync(directory, { recursive: true });
const allowed = new Map([
  [".pdf", ["application/pdf"]], [".doc", ["application/msword"]],
  [".docx", ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"]],
  [".ppt", ["application/vnd.ms-powerpoint"]], [".pptx", ["application/vnd.openxmlformats-officedocument.presentationml.presentation"]],
]);
const upload = multer({ storage: multer.diskStorage({ destination: directory, filename: (_req, file, cb) => cb(null, `${Date.now()}-${require("crypto").randomUUID()}${path.extname(file.originalname).toLowerCase()}`) }), limits: { fileSize: 30 * 1024 * 1024 }, fileFilter: (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  cb(allowed.get(ext)?.includes(file.mimetype) ? null : new Error("Supported formats are PDF, DOC, DOCX, PPT and PPTX"), !!allowed.get(ext)?.includes(file.mimetype));
} });
const validateSignature = async (req, res, next) => {
  if (!req.file) return next();
  try {
    const handle = await fs.promises.open(req.file.path, "r"); const bytes = Buffer.alloc(8);
    try { await handle.read(bytes, 0, 8, 0); } finally { await handle.close(); }
    const ext = path.extname(req.file.originalname).toLowerCase();
    const valid = ext === ".pdf" ? bytes.subarray(0, 4).toString() === "%PDF" : [".doc", ".ppt"].includes(ext) ? bytes.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0])) : bytes.subarray(0, 2).toString() === "PK";
    if (!valid) { fs.rmSync(req.file.path, { force: true }); return res.status(400).json({ success: false, message: "The document content does not match its file type" }); }
    return next();
  } catch (_error) { fs.rmSync(req.file.path, { force: true }); return res.status(400).json({ success: false, message: "Could not validate uploaded document" }); }
};
const receiveFile = (req, res, next) => upload.single("file")(req, res, error => {
  if (!error) return next();
  return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ success: false, message: error.code === "LIMIT_FILE_SIZE" ? "File exceeds the 30 MB limit" : error.message || "Invalid upload" });
});
router.use(authenticateUser);
router.get("/", controller.listMaterials);
router.get("/bookmarks", controller.listBookmarks);
router.post("/:id/bookmark", controller.addBookmark);
router.delete("/:id/bookmark", controller.removeBookmark);
router.post("/questions", receiveFile, controller.createQuestions);
router.post("/", receiveFile, validateSignature, controller.createMaterial);
router.patch("/:id", receiveFile, validateSignature, controller.updateMaterial);
router.get("/:id/versions", controller.history);
router.get("/:id/download", controller.download);
router.get("/:id/versions/:version/download", controller.download);
router.post("/:id/versions/:version/restore", controller.restoreVersion);
router.post("/:id/question-versions/:version/restore", controller.restoreQuestionVersion);
router.post("/:id/archive", controller.archiveMaterial);
module.exports = router;

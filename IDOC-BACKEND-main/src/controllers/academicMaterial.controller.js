const fs = require("fs");
const path = require("path");
const AcademicMaterial = require("../models/AcademicMaterial");
const SubjectAssignment = require("../models/subjectAssignment.model");
const StudentProfile = require("../models/StudentProfile");
const AuditLog = require("../models/AuditLog");
const Bookmark = require("../models/Bookmark");
const cloudinary = require("../services/cloudinary.service");
const crypto = require("crypto");
const Notification = require("../models/Notification");
const Subject = require("../models/Subject");
const Class = require("../models/Class");
const SubjectAccess = require("../services/departmentAccess.service");

const userId = (req) => req.user?.id || req.user?._id;
const canManage = async (req, material) => {
  if (req.user?.role === "admin") return true;
  if (req.user?.role === "hod") return SubjectAccess.classIsInDepartment(req.user, material.class);
  if (req.user?.role !== "staff") return false;
  return !!(await SubjectAssignment.exists({ subject: material.subject, staff: userId(req), isActive: true }));
};
const studentCanAccess = async (req, material) => {
  const profile = await StudentProfile.findOne({ student: userId(req) }).lean();
  if (!profile) return false;
  if (String(profile.class) !== String(material.class)) return false;
  // Sections must be normalized consistently - never grant access when section is undefined
  const studentSection = String(profile.section || "").trim();
  const materialSections = material.sections || [];
  // If material has no sections defined, student can only access if they have no section requirement either
  if (materialSections.length === 0) {
    // Student can access only if their section is also empty/undefined
    return studentSection === "";
  }
  // Normalize material sections to uppercase for comparison
  const normalizedMaterialSections = materialSections.map(s => String(s).trim().toUpperCase());
  // Student can access if their section matches one of the material's sections
  return normalizedMaterialSections.includes(studentSection.toUpperCase());
};

async function audit(actor, action, entityId, metadata = {}) {
  if (AuditLog) await AuditLog.create({ actor, action, entityType: "AcademicMaterial", entityId, metadata }).catch(() => {});
}
async function notifyMaterial(material, actor) {
  if (material.status !== "published") return;
  const sections = material.sections.length ? material.sections : [null];
  await Notification.insertMany(sections.map(section => ({ kind: ["important-questions", "question-bank", "past-paper", "model-paper"].includes(material.type) ? "question" : "material", title: `New ${material.type.replaceAll("-", " ")}: ${material.title}`, message: material.description, class: material.class, section, targetKey: `material:${material._id}:v${material.currentVersion}:q${material.currentQuestionVersion}:${section || "all"}`, link: "/student/materials", createdBy: actor })), { ordered: false }).catch(() => {});
}

exports.createMaterial = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "A document file is required" });
    const { title, description = "", type, subjectId, classId, unit = "", sections = "", academicYear = "", semester, examinationType = "" } = req.body;
    if (!title || !type || !subjectId || !classId) {
      fs.rmSync(req.file.path, { force: true });
      return res.status(400).json({ success: false, message: "Title, type, subject and class are required" });
    }
    if (!["staff", "hod", "admin"].includes(req.user.role)) {
      fs.rmSync(req.file.path, { force: true });
      return res.status(403).json({ success: false, message: "Only academic staff can upload materials" });
    }
    if (req.user.role === "staff" && !(await SubjectAssignment.exists({ subject: subjectId, staff: userId(req), isActive: true }))) {
      fs.rmSync(req.file.path, { force: true });
      return res.status(403).json({ success: false, message: "You are not assigned to this subject" });
    }
    const Subject = require("../models/Subject");
    const subject = await Subject.findById(subjectId).select("class").lean();
    if (!subject || String(subject.class) !== String(classId)) {
      fs.rmSync(req.file.path, { force: true });
      return res.status(400).json({ success: false, message: "The selected class does not match this subject" });
    }
    if (req.user.role === "hod" && !(await SubjectAccess.classIsInDepartment(req.user, classId))) {
      fs.rmSync(req.file.path, { force: true });
      return res.status(403).json({ success: false, message: "This class is outside your assigned department" });
    }
    // Validate question paper types can have questions, but still require a document file
    const cloudResult = await cloudinary.upload(req.file, `material-${crypto.randomUUID()}`);
    if (cloudResult.configured === false) {
      fs.rmSync(req.file.path, { force: true });
      return res.status(503).json({ success: false, message: "Cloudinary is not configured" });
    }
    const cloud = cloudResult;
    let material;
    try { material = await AcademicMaterial.create({ title, description, type, subject: subjectId, class: classId, unit, academicYear, semester: semester || undefined, examinationType,
      sections: String(sections).split(",").map(x => x.trim()).filter(Boolean), uploadedBy: userId(req), status: req.body.publish === "true" ? "published" : "draft",
      verified: req.body.verified === true || req.body.verified === "true", versions: [{ version: 1, storageKey: cloud.publicId, cloudinaryPublicId: cloud.publicId, cloudinaryAssetId: cloud.assetId, resourceType: cloud.resourceType, format: cloud.format, originalName: path.basename(req.file.originalname), mimeType: req.file.mimetype, size: cloud.bytes, uploadedBy: userId(req) }] }); }
    catch (error) { await cloudinary.destroy(cloud.publicId).catch(() => {}); throw error; }
    fs.rmSync(req.file.path, { force: true });
    await audit(userId(req), "material.created", material._id, { version: 1 });
    await notifyMaterial(material, userId(req));
    return res.status(201).json({ success: true, material });
  } catch (error) {
    if (req.file?.path) fs.rmSync(req.file.path, { force: true });
    return res.status(error.message === "Cloudinary is not configured" ? 503 : 500).json({ success: false, message: error.message === "Cloudinary is not configured" ? error.message : "Could not save material" });
  }
};

exports.createQuestions = async (req, res) => {
  try {
    const { title, description = "", subjectId, classId, unit = "", academicYear = "", semester, examinationType = "", sections = "" } = req.body;
    let questions = req.body.questions;
    if (typeof questions === "string") { try { questions = JSON.parse(questions); } catch { questions = null; } }
    if (!title || !subjectId || !classId || !Array.isArray(questions) || !questions.length || questions.some(q => !q || typeof q.prompt !== "string" || !q.prompt.trim())) return res.status(400).json({ success: false, message: "Title, subject, class, and at least one question are required" });
    if (!["staff", "hod", "admin"].includes(req.user.role)) return res.status(403).json({ success: false, message: "Only academic staff can create questions" });
    const subject = await Subject.findById(subjectId).select("class").lean();
    if (!subject || String(subject.class) !== String(classId)) return res.status(400).json({ success: false, message: "The selected class does not match this subject" });
    if (req.user.role === "staff" && !(await SubjectAssignment.exists({ subject: subjectId, staff: userId(req), isActive: true }))) return res.status(403).json({ success: false, message: "You are not assigned to this subject" });
    if (req.user.role === "hod" && !(await SubjectAccess.classIsInDepartment(req.user, classId))) return res.status(403).json({ success: false, message: "This class is outside your assigned department" });
    const cleanQuestions = questions.map(question => ({ prompt: question.prompt.trim(), answer: typeof question.answer === "string" ? question.answer.trim() : "", kind: ["short-answer", "long-answer", "unit-wise"].includes(question.kind) ? question.kind : "general", unit: String(question.unit || unit).slice(0, 100) }));
    const material = await AcademicMaterial.create({ title, description, type: "important-questions", subject: subjectId, class: classId, unit, academicYear, semester: semester || undefined, examinationType, sections: String(sections).split(",").map(x => x.trim()).filter(Boolean), uploadedBy: userId(req), status: req.body.publish === "true" ? "published" : "draft", verified: req.body.verified === true || req.body.verified === "true", questions: cleanQuestions, questionVersions: [{ version: 1, questions: cleanQuestions, uploadedBy: userId(req) }], currentQuestionVersion: 1, versions: [] });
    await audit(userId(req), "material.questions.created", material._id, { version: 1 });
    await notifyMaterial(material, userId(req));
    return res.status(201).json({ success: true, material });
  } catch (error) { return res.status(500).json({ success: false, message: "Could not create questions" }); }
};

exports.listMaterials = async (req, res) => {
  try {
    const query = {};
    if (req.user.role === "student") {
      const profile = await StudentProfile.findOne({ student: userId(req) }).lean();
      query.status = "published";
      if (!profile) return res.json({ success: true, materials: [] });
      query.class = profile.class;
      const studentSection = String(profile.section || "").trim().toUpperCase();
      // If student has a section, they can only access materials with matching sections or no sections
      // If student has no section, they can only access materials with no sections
      if (studentSection) {
        query.$or = [{ sections: { $size: 0 } }, { sections: studentSection }];
      } else {
        // Student with no section can only access materials with no section requirement
        query.sections = { $size: 0 };
      }
    } else if (req.user.role === "staff") {
      const subjects = await SubjectAssignment.find({ staff: userId(req), isActive: true }).distinct("subject");
      query.subject = { $in: subjects };
      if (!subjects.length) return res.json({ success: true, materials: [], pagination: { page: 1, limit: 30, total: 0, pages: 0 } });
    } else if (req.user.role === "hod") {
      const departments = await SubjectAccess.departmentsFor(req.user);
      const classes = await Class.find({ course: { $in: departments } }).distinct("_id");
      query.class = { $in: classes };
      if (!classes.length) return res.json({ success: true, materials: [], pagination: { page: 1, limit: 30, total: 0, pages: 0 } });
    } else if (req.user.role !== "admin") return res.status(403).json({ success: false, message: "Not authorized to view academic materials" });
    if (req.query.mine === "true" && ["staff", "hod"].includes(req.user.role)) query.uploadedBy = userId(req);
    if (req.query.subjectId) query.subject = req.query.subjectId;
    if (req.query.classId) {
      if (req.user.role === "student" && String(query.class) !== String(req.query.classId)) return res.status(403).json({ success: false, message: "This class is not available to your account" });
      if (req.user.role === "hod" && !(await SubjectAccess.classIsInDepartment(req.user, req.query.classId))) return res.status(403).json({ success: false, message: "This class is outside your assigned department" });
      if (req.user.role === "staff") {
        const assignedSubjects = await SubjectAssignment.find({ staff: userId(req), isActive: true }).distinct("subject");
        const assignedClasses = await Subject.find({ _id: { $in: assignedSubjects } }).distinct("class");
        if (!assignedClasses.some(id => String(id) === String(req.query.classId))) return res.status(403).json({ success: false, message: "This class is not assigned to your account" });
      }
      query.class = req.user.role === "student" ? query.class : req.query.classId;
    }
    if (req.query.subjectId && req.user.role === "staff" && !(await SubjectAssignment.exists({ subject: req.query.subjectId, staff: userId(req), isActive: true }))) return res.status(403).json({ success: false, message: "This subject is not assigned to your account" });
    if (req.query.subjectId && req.user.role === "hod" && !(await Subject.exists({ _id: req.query.subjectId, class: { $in: await Class.find({ course: { $in: await SubjectAccess.departmentsFor(req.user) } }).distinct("_id") } }))) return res.status(403).json({ success: false, message: "This subject is outside your assigned department" });
    if (req.query.type === "question-papers") query.type = { $in: ["past-paper", "model-paper", "question-bank"] };
    else if (req.query.type) query.type = req.query.type;
    if (req.query.semester) query.semester = Number(req.query.semester);
    if (req.query.unit) query.unit = String(req.query.unit).slice(0, 100);
    if (req.query.academicYear) query.academicYear = String(req.query.academicYear).slice(0, 30);
    if (req.query.q) query.$text = { $search: String(req.query.q).slice(0, 100) };
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
    let materialQuery = AcademicMaterial.find(query).select("-versions.storageKey -versions.cloudinaryPublicId -versions.cloudinaryAssetId -questionVersions");
    if (req.user.role === "student") materialQuery = materialQuery.slice("versions", -1).select("-versions.uploadedBy");
    const [materials, total] = await Promise.all([materialQuery.populate("subject", "name code semester year").populate("class", "name academicYear section").populate("uploadedBy", "name").sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), AcademicMaterial.countDocuments(query)]);
    return res.json({ success: true, materials, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { return res.status(500).json({ success: false, message: "Could not fetch materials" }); }
};

exports.updateMaterial = async (req, res) => {
  let uploadedCloud;
  try {
    const material = await AcademicMaterial.findById(req.params.id);
    if (!material) return res.status(404).json({ success: false, message: "Material not found" });
    if (!(await canManage(req, material))) return res.status(403).json({ success: false, message: "Not authorized to edit this material" });
    for (const key of ["title", "description", "type", "unit", "status", "academicYear", "examinationType"]) if (req.body[key] !== undefined) material[key] = req.body[key];
    if (req.body.semester !== undefined) material.semester = req.body.semester ? Number(req.body.semester) : undefined;
    if (req.body.verified !== undefined) material.verified = req.body.verified === true || req.body.verified === "true";
    if (req.body.sections !== undefined) material.sections = String(req.body.sections).split(",").map(x => x.trim()).filter(Boolean);
    if (req.body.questions !== undefined) {
      let questions = req.body.questions;
      if (typeof questions === "string") { try { questions = JSON.parse(questions); } catch { questions = null; } }
      if (!Array.isArray(questions) || !questions.length || questions.some(q => !q || typeof q.prompt !== "string" || !q.prompt.trim())) return res.status(400).json({ success: false, message: "Provide at least one question with text" });
      const cleanQuestions = questions.map(question => ({ prompt: question.prompt.trim(), answer: typeof question.answer === "string" ? question.answer.trim() : "", kind: ["short-answer", "long-answer", "unit-wise"].includes(question.kind) ? question.kind : "general", unit: String(question.unit || material.unit || "").slice(0, 100) }));
      const nextQuestionVersion = Math.max(0, ...material.questionVersions.map(version => version.version)) + 1;
      material.questions = cleanQuestions;
      material.currentQuestionVersion = nextQuestionVersion;
      material.questionVersions.push({ version: nextQuestionVersion, questions: cleanQuestions, uploadedBy: userId(req) });
    }
    if (req.file) {
      material.currentVersion += 1;
      const cloudResult = await cloudinary.upload(req.file, `material-${material._id}-v${material.currentVersion}`);
      if (cloudResult.configured === false) {
        fs.rmSync(req.file.path, { force: true });
        return res.status(503).json({ success: false, message: "Cloudinary is not configured" });
      }
      const uploadedCloud = cloudResult;
      material.versions.push({ version: material.currentVersion, storageKey: uploadedCloud.publicId, cloudinaryPublicId: uploadedCloud.publicId, cloudinaryAssetId: uploadedCloud.assetId, resourceType: uploadedCloud.resourceType, format: uploadedCloud.format, originalName: path.basename(req.file.originalname), mimeType: req.file.mimetype, size: uploadedCloud.bytes, uploadedBy: userId(req) });
      await audit(userId(req), "material.version.created", material._id, { version: material.currentVersion });
    }
    await material.save();
    if (req.file?.path) fs.rmSync(req.file.path, { force: true });
    await audit(userId(req), "material.updated", material._id);
    await notifyMaterial(material, userId(req));
    return res.json({ success: true, material });
  } catch (error) { if (req.file?.path) fs.rmSync(req.file.path, { force: true }); if (uploadedCloud?.publicId) await cloudinary.destroy(uploadedCloud.publicId).catch(() => {}); return res.status(error.message === "Cloudinary is not configured" ? 503 : 500).json({ success: false, message: error.message === "Cloudinary is not configured" ? error.message : "Could not update material" }); }
};

exports.archiveMaterial = async (req, res) => {
  const material = await AcademicMaterial.findById(req.params.id);
  if (!material) return res.status(404).json({ success: false, message: "Material not found" });
  if (!(await canManage(req, material))) return res.status(403).json({ success: false, message: "Not authorized" });
  material.status = req.body.restore === true ? "published" : "archived";
  await material.save(); await audit(userId(req), material.status === "archived" ? "material.archived" : "material.restored", material._id);
  return res.json({ success: true, material });
};

exports.history = async (req, res) => {
  const material = await AcademicMaterial.findById(req.params.id).populate("versions.uploadedBy", "name");
  if (!material) return res.status(404).json({ success: false, message: "Material not found" });
  if (!(await canManage(req, material))) return res.status(403).json({ success: false, message: "Version history is restricted to academic staff" });
  return res.json({ success: true, versions: material.versions, questionVersions: material.questionVersions });
};

exports.restoreQuestionVersion = async (req, res) => {
  const material = await AcademicMaterial.findById(req.params.id);
  if (!material) return res.status(404).json({ success: false, message: "Material not found" });
  if (!(await canManage(req, material))) return res.status(403).json({ success: false, message: "Not authorized to restore questions" });
  const version = material.questionVersions.find(item => item.version === Number(req.params.version));
  if (!version) return res.status(404).json({ success: false, message: "Question version not found" });
  const nextVersion = Math.max(0, ...material.questionVersions.map(item => item.version)) + 1;
  const restored = version.questions.map(question => ({ prompt: question.prompt, answer: question.answer, kind: question.kind, unit: question.unit }));
  material.questions = restored;
  material.currentQuestionVersion = nextVersion;
  material.questionVersions.push({ version: nextVersion, questions: restored, uploadedBy: userId(req) });
  await material.save();
  await audit(userId(req), "material.questions.restored", material._id, { restoredFrom: version.version, version: nextVersion });
  await notifyMaterial(material, userId(req));
  return res.json({ success: true, material });
};

exports.download = async (req, res) => {
  const material = await AcademicMaterial.findById(req.params.id);
  if (!material) return res.status(404).json({ success: false, message: "Material not found" });
  if (req.user.role === "student") {
    if (material.status !== "published" || !(await studentCanAccess(req, material))) return res.status(403).json({ success: false, message: "This resource is not available to your class" });
  } else if (!(await canManage(req, material))) return res.status(403).json({ success: false, message: "Not authorized to download this material" });
  const version = req.params.version ? material.versions.find(v => v.version === Number(req.params.version)) : material.versions.find(v => v.version === material.currentVersion);
  if (!version) return res.status(404).json({ success: false, message: "Version not found" });
  if (!(version.cloudinaryPublicId || version.storageKey.startsWith("relearn/"))) {
    const root = path.resolve(__dirname, "../../uploads/academic-materials");
    const legacyPath = path.resolve(root, path.basename(version.storageKey));
    if (!legacyPath.startsWith(root + path.sep) || !fs.existsSync(legacyPath)) return res.status(404).json({ success: false, message: "Document file is missing" });
    const preview = req.query.preview === "true" && version.mimeType === "application/pdf";
    res.set("Content-Type", version.mimeType).set("Content-Disposition", `${preview ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(version.originalName)}`).set("X-Content-Type-Options", "nosniff");
    return preview ? res.sendFile(legacyPath) : res.download(legacyPath, version.originalName);
  }
  try {
    const remoteUrl = cloudinary.signedUrl(version.cloudinaryPublicId || version.storageKey, version.format);
    const remote = await fetch(remoteUrl);
    if (!remote.ok) return res.status(502).json({ success: false, message: "Cloudinary could not deliver this document" });
    const preview = req.query.preview === "true" && version.mimeType === "application/pdf";
    res.set("Content-Type", version.mimeType);
    res.set("Content-Disposition", `${preview ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(version.originalName)}`);
    res.set("X-Content-Type-Options", "nosniff");
    if (remote.headers.get("content-length")) res.set("Content-Length", remote.headers.get("content-length"));
    return require("stream").Readable.fromWeb(remote.body).pipe(res);
  } catch (_error) { return res.status(503).json({ success: false, message: "Secure document delivery is unavailable" }); }
};

exports.restoreVersion = async (req, res) => {
  const material = await AcademicMaterial.findById(req.params.id);
  if (!material) return res.status(404).json({ success: false, message: "Material not found" });
  if (!(await canManage(req, material))) return res.status(403).json({ success: false, message: "Not authorized to restore this material" });
  const version = material.versions.find(item => item.version === Number(req.params.version));
  if (!version) return res.status(404).json({ success: false, message: "Version not found" });
  const nextVersion = Math.max(...material.versions.map(item => item.version), 0) + 1;
  material.versions.push({ version: nextVersion, storageKey: version.storageKey, cloudinaryPublicId: version.cloudinaryPublicId, cloudinaryAssetId: version.cloudinaryAssetId, resourceType: version.resourceType, format: version.format, originalName: version.originalName, mimeType: version.mimeType, size: version.size, uploadedBy: userId(req) });
  material.currentVersion = nextVersion;
  await material.save();
  await audit(userId(req), "material.version.restored", material._id, { restoredFrom: version.version, version: nextVersion });
  return res.json({ success: true, material });
};

exports.listBookmarks = async (req, res) => {
  if (req.user.role !== "student") return res.status(403).json({ success: false, message: "Student account required" });
  const bookmarks = await Bookmark.find({ student: userId(req) }).populate({ path: "material", match: { status: "published" }, select: "class sections title description type unit updatedAt versions subject uploadedBy", populate: [{ path: "subject", select: "name code" }, { path: "uploadedBy", select: "name" }] }).sort({ createdAt: -1 }).lean();
  const visible = [];
  for (const bookmark of bookmarks) if (bookmark.material && await studentCanAccess(req, bookmark.material)) visible.push(bookmark);
  return res.json({ success: true, bookmarks: visible });
};

exports.addBookmark = async (req, res) => {
  if (req.user.role !== "student") return res.status(403).json({ success: false, message: "Student account required" });
  const material = await AcademicMaterial.findOne({ _id: req.params.id, status: "published" });
  if (!material) return res.status(404).json({ success: false, message: "Published material not found" });
  if (!(await studentCanAccess(req, material))) return res.status(403).json({ success: false, message: "This resource is not available to your class" });
  try { const bookmark = await Bookmark.create({ student: userId(req), material: material._id }); return res.status(201).json({ success: true, bookmark }); }
  catch (error) { if (error.code === 11000) return res.status(200).json({ success: true, message: "Already bookmarked" }); return res.status(500).json({ success: false, message: "Could not bookmark material" }); }
};

exports.removeBookmark = async (req, res) => {
  if (req.user.role !== "student") return res.status(403).json({ success: false, message: "Student account required" });
  await Bookmark.deleteOne({ student: userId(req), material: req.params.id });
  return res.json({ success: true });
};

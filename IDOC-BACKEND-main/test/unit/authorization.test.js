const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const express = require("express");
const jwt = require("jsonwebtoken");
const materialRoutes = require("../../src/routes/academicMaterial.routes");
const assignmentRoutes = require("../../src/routes/subjectAssignment.routes");
const materialController = require("../../src/controllers/academicMaterial.controller");
const AcademicMaterial = require("../../src/models/AcademicMaterial");
const StudentProfile = require("../../src/models/StudentProfile");
const Subject = require("../../src/models/Subject");
const SubjectAssignment = require("../../src/models/subjectAssignment.model");
const AuditLog = require("../../src/models/AuditLog");
const cloudinary = require("../../src/services/cloudinary.service");

process.env.JWT_SECRET = "test-only-secret";
const app = express(); app.use(express.json()); app.use("/api/academic-materials", materialRoutes); app.use("/api/subject-assignments", assignmentRoutes);
let server; let base;
test.before(async () => { server = app.listen(0); await new Promise(resolve => server.once("listening", resolve)); base = `http://127.0.0.1:${server.address().port}`; });
test.after(async () => { await new Promise(resolve => server.close(resolve)); });
const token = role => jwt.sign({ id: "student-or-test-user", role }, process.env.JWT_SECRET, { expiresIn: "5m" });

test("protected upload endpoints reject missing, expired and student credentials", async () => {
  const noAuth = await fetch(`${base}/api/academic-materials/questions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "Questions", subjectId: "s", classId: "c", questions: [{ prompt: "Question?" }] }) });
  assert.equal(noAuth.status, 401);
  const expired = jwt.sign({ id: "expired", role: "staff" }, process.env.JWT_SECRET, { expiresIn: -1 });
  const expiredResponse = await fetch(`${base}/api/academic-materials/questions`, { method: "POST", headers: { Authorization: `Bearer ${expired}`, "Content-Type": "application/json" }, body: JSON.stringify({ title: "Questions", subjectId: "s", classId: "c", questions: [{ prompt: "Question?" }] }) });
  assert.equal(expiredResponse.status, 401);
  const studentResponse = await fetch(`${base}/api/academic-materials/questions`, { method: "POST", headers: { Authorization: `Bearer ${token("student")}`, "Content-Type": "application/json" }, body: JSON.stringify({ title: "Questions", subjectId: "s", classId: "c", questions: [{ prompt: "Question?" }] }) });
  assert.equal(studentResponse.status, 403);
});

test("material upload rejects unsupported extensions and mismatched file signatures", async () => {
  const auth = token("student");
  const unsupported = new FormData(); unsupported.set("title", "Sample"); unsupported.set("type", "pdf-notes"); unsupported.set("subjectId", "s"); unsupported.set("classId", "c"); unsupported.set("file", new Blob(["not a pdf"]), "notes.exe");
  const unsupportedResponse = await fetch(`${base}/api/academic-materials`, { method: "POST", headers: { Authorization: `Bearer ${auth}` }, body: unsupported });
  assert.equal(unsupportedResponse.status, 400);
  const mismatch = new FormData(); mismatch.set("title", "Sample"); mismatch.set("type", "pdf-notes"); mismatch.set("subjectId", "s"); mismatch.set("classId", "c"); mismatch.set("file", new Blob(["not a PDF document"]), "notes.pdf");
  const mismatchResponse = await fetch(`${base}/api/academic-materials`, { method: "POST", headers: { Authorization: `Bearer ${auth}` }, body: mismatch });
  assert.equal(mismatchResponse.status, 400);
});

test("student upload with valid file signature is rejected by the role check", async () => {
  const form = new FormData(); form.set("title", "Sample"); form.set("type", "pdf-notes"); form.set("subjectId", "s"); form.set("classId", "c"); form.set("file", new Blob(["%PDF-1.7 test"], { type: "application/pdf" }), "notes.pdf");
  const response = await fetch(`${base}/api/academic-materials`, { method: "POST", headers: { Authorization: `Bearer ${token("student")}` }, body: form });
  assert.equal(response.status, 403);
});

test("student cannot download a material from a different class or section", async () => {
  const originalFind = AcademicMaterial.findById; const originalProfile = StudentProfile.findOne;
  AcademicMaterial.findById = async () => ({ _id: "m1", status: "published", class: "class-B", sections: ["B"], currentVersion: 1, versions: [{ version: 1 }] });
  StudentProfile.findOne = () => ({ lean: async () => ({ class: "class-A", section: "A" }) });
  try {
    const response = await fetch(`${base}/api/academic-materials/material-1/download`, { headers: { Authorization: `Bearer ${token("student")}` } });
    assert.equal(response.status, 403);
  } finally { AcademicMaterial.findById = originalFind; StudentProfile.findOne = originalProfile; }
});

test("HOD material access is limited to explicitly assigned departments", async () => {
  const access = require("../../src/services/departmentAccess.service");
  const originalExists = require("../../src/models/HODDepartment").exists;
  require("../../src/models/HODDepartment").exists = async filter => String(filter.department) === "dept-A";
  try {
    assert.equal(await access.hasDepartment({ id: "hod-A", role: "hod" }, "dept-A"), true);
    assert.equal(await access.hasDepartment({ id: "hod-A", role: "hod" }, "dept-B"), false);
    assert.equal(await access.hasDepartment({ id: "admin", role: "admin" }, "dept-B"), true);
  } finally { require("../../src/models/HODDepartment").exists = originalExists; }
});

test("database failure after Cloudinary upload destroys the orphaned asset", async () => {
  const originals = { subject: Subject.findById, create: AcademicMaterial.create, upload: cloudinary.upload, destroy: cloudinary.destroy, audit: AuditLog.create };
  const filename = path.join(os.tmpdir(), `relearn-upload-${crypto.randomUUID()}.pdf`); fs.writeFileSync(filename, "%PDF-1.7");
  let destroyed;
  Subject.findById = () => ({ select: () => ({ lean: async () => ({ class: "class-A" }) }) });
  AcademicMaterial.create = async () => { throw new Error("database unavailable"); };
  cloudinary.upload = async () => ({ publicId: "relearn/orphan", assetId: "asset-orphan", resourceType: "raw", format: "pdf", bytes: 8 });
  cloudinary.destroy = async id => { destroyed = id; };
  AuditLog.create = async () => {};
  const res = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
  try {
    await materialController.createMaterial({ file: { path: filename, originalname: "notes.pdf", mimetype: "application/pdf", size: 8 }, body: { title: "Notes", type: "pdf-notes", subjectId: "subject-A", classId: "class-A" }, user: { id: "admin", role: "admin" } }, res);
    assert.equal(res.statusCode, 500); assert.equal(destroyed, "relearn/orphan"); assert.equal(fs.existsSync(filename), false);
  } finally {
    Subject.findById = originals.subject; AcademicMaterial.create = originals.create; cloudinary.upload = originals.upload; cloudinary.destroy = originals.destroy; AuditLog.create = originals.audit; fs.rmSync(filename, { force: true });
  }
});

test("restoring a file version appends a new version and retains history", async () => {
  const originalFind = AcademicMaterial.findById; const originalAudit = AuditLog.create;
  const material = { _id: "material-1", currentVersion: 2, versions: [{ version: 1, storageKey: "one", originalName: "one.pdf", mimeType: "application/pdf", size: 10, uploadedBy: "staff-A" }, { version: 2, storageKey: "two", originalName: "two.pdf", mimeType: "application/pdf", size: 20, uploadedBy: "staff-A" }], async save() {} };
  AcademicMaterial.findById = async () => material; AuditLog.create = async () => {};
  const res = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
  try {
    await materialController.restoreVersion({ params: { id: "material-1", version: "1" }, user: { id: "staff-A", role: "admin" } }, res);
    assert.equal(res.statusCode, 200); assert.equal(material.currentVersion, 3); assert.equal(material.versions.length, 3); assert.equal(material.versions[2].storageKey, "one"); assert.equal(String(material.versions[2].uploadedBy), "staff-A");
  } finally { AcademicMaterial.findById = originalFind; AuditLog.create = originalAudit; }
});

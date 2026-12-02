const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const cloudinary = require("../../src/services/cloudinary.service");

const originalFetch = global.fetch;
const savedEnv = { cloud: process.env.CLOUDINARY_CLOUD_NAME, key: process.env.CLOUDINARY_API_KEY, secret: process.env.CLOUDINARY_API_SECRET };
test.after(() => {
  global.fetch = originalFetch;
  for (const [name, key] of [["CLOUDINARY_CLOUD_NAME", "cloud"], ["CLOUDINARY_API_KEY", "key"], ["CLOUDINARY_API_SECRET", "secret"]]) {
    if (savedEnv[key] === undefined) delete process.env[name]; else process.env[name] = savedEnv[key];
  }
});

test("Cloudinary configuration fails closed when secrets are missing", async () => {
  delete process.env.CLOUDINARY_CLOUD_NAME; delete process.env.CLOUDINARY_API_KEY; delete process.env.CLOUDINARY_API_SECRET;
  await assert.rejects(cloudinary.upload({ path: "/missing" }, "id"), /Cloudinary is not configured/);
  assert.throws(() => cloudinary.signedUrl("id", "pdf"), /Cloudinary is not configured/);
});

test("uploads files as authenticated raw assets using a backend signature", async () => {
  process.env.CLOUDINARY_CLOUD_NAME = "test-cloud"; process.env.CLOUDINARY_API_KEY = "test-key"; process.env.CLOUDINARY_API_SECRET = "test-secret";
  const filename = path.join(os.tmpdir(), `relearn-cloud-${crypto.randomUUID()}.pdf`);
  await fs.writeFile(filename, "%PDF-1.7 test file");
  let request;
  global.fetch = async (url, options) => { request = { url, options }; return Response.json({ public_id: "relearn/academic-materials/doc", asset_id: "asset-1", resource_type: "raw", format: "pdf", bytes: 19 }); };
  try {
    const result = await cloudinary.upload({ path: filename, originalname: "lesson.pdf", mimetype: "application/pdf" }, "doc");
    assert.equal(request.url, "https://api.cloudinary.com/v1_1/test-cloud/raw/upload");
    const form = request.options.body;
    assert.equal(form.get("type"), "authenticated");
    assert.equal(form.get("resource_type"), null);
    const values = Object.fromEntries(["folder", "public_id", "timestamp", "type", "unique_filename", "overwrite"].map(key => [key, form.get(key)]));
    const canonical = Object.keys(values).sort().map(key => `${key}=${values[key]}`).join("&");
    assert.equal(form.get("signature"), crypto.createHash("sha1").update(canonical + "test-secret").digest("hex"));
    assert.equal(result.assetId, "asset-1");
    assert.equal(result.publicId, "relearn/academic-materials/doc");
  } finally { await fs.rm(filename, { force: true }); }
});

test("signed delivery URLs include a Cloudinary authentication signature", () => {
  process.env.CLOUDINARY_CLOUD_NAME = "test-cloud"; process.env.CLOUDINARY_API_KEY = "test-key"; process.env.CLOUDINARY_API_SECRET = "test-secret";
  const expected = crypto.createHash("sha1").update("relearn/material.pdf" + "test-secret").digest("base64url").slice(0, 8);
  assert.equal(cloudinary.signedUrl("relearn/material", "pdf"), `https://res.cloudinary.com/test-cloud/raw/authenticated/s--${expected}--/relearn/material.pdf`);
});

test("Cloudinary upload errors are surfaced to the caller", async () => {
  process.env.CLOUDINARY_CLOUD_NAME = "test-cloud"; process.env.CLOUDINARY_API_KEY = "test-key"; process.env.CLOUDINARY_API_SECRET = "test-secret";
  const filename = path.join(os.tmpdir(), `relearn-cloud-${crypto.randomUUID()}.pdf`); await fs.writeFile(filename, "pdf");
  global.fetch = async () => Response.json({ error: { message: "Invalid cloud credentials" } }, { status: 401 });
  try { await assert.rejects(cloudinary.upload({ path: filename, originalname: "a.pdf", mimetype: "application/pdf" }, "doc"), /Invalid cloud credentials/); }
  finally { await fs.rm(filename, { force: true }); }
});

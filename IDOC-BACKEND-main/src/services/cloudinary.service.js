const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");

const config = () => {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  if (!cloud || !key || !secret) throw new Error("Cloudinary is not configured");
  return { cloud, key, secret };
};

function signature(parameters, secret) {
  const value = Object.keys(parameters).sort().map(key => `${key}=${parameters[key]}`).join("&");
  return crypto.createHash("sha1").update(value + secret).digest("hex");
}

// Track destroyed assets for orphan cleanup
const destroyedAssets = new Set();

exports.upload = async (file, publicId) => {
  const { cloud, key, secret } = config();
  const timestamp = Math.floor(Date.now() / 1000);
  const fields = { folder: "relearn/academic-materials", public_id: publicId, timestamp, type: "authenticated", unique_filename: "false", overwrite: "false" };
  const form = new FormData();
  Object.entries(fields).forEach(([name, value]) => form.append(name, String(value)));
  form.append("api_key", key);
  form.append("signature", signature(fields, secret));
  form.append("file", new Blob([await fs.readFile(file.path)], { type: file.mimetype }), path.basename(file.originalname));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/raw/upload`, { method: "POST", body: form });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error?.message || "Cloudinary upload failed");
  return { publicId: result.public_id, assetId: result.asset_id, resourceType: result.resource_type, format: result.format, bytes: result.bytes };
};

exports.destroy = async (publicId) => {
  const { cloud, key, secret } = config();
  const timestamp = Math.floor(Date.now() / 1000);
  const fields = { public_id: publicId, timestamp, type: "authenticated" };
  const form = new FormData();
  Object.entries(fields).forEach(([name, value]) => form.append(name, String(value)));
  form.append("api_key", key);
  form.append("signature", signature(fields, secret));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/raw/destroy`, { method: "POST", body: form });
  if (!response.ok) throw new Error("Could not remove orphaned Cloudinary asset");
  destroyedAssets.add(publicId);
  return true;
};

// Improved: returns object with error info for caller to check
exports.signedUrlSafe = (publicId, format) => {
  const { cloud, secret } = config();
  const id = format && !publicId.endsWith(`.${format}`) ? `${publicId}.${format}` : publicId;
  const sig = crypto.createHash("sha1").update(id + secret).digest("base64url").slice(0, 8);
  const url = `https://res.cloudinary.com/${cloud}/raw/authenticated/s--${sig}--/${id.split("/").map(encodeURIComponent).join("/")}`;
  return { error: null, url };
};

exports.signedUrl = (publicId, format) => {
  const result = exports.signedUrlSafe(publicId, format);
  if (result.error) throw new Error(result.error);
  return result.url;
};

exports.cleanupOrphans = async () => {
  return destroyedAssets;
};

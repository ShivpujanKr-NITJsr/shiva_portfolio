const { requireAuth } = require("../_lib/auth");
const {
  isStorageConfigured,
  detectImageFormat,
  readBinaryBody,
  uploadProjectImageFile,
} = require("../_lib/store");

const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB

async function handler(req, res) {
  const session = requireAuth(req, res);
  if (!session) return;

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  if (!isStorageConfigured()) {
    return res.status(503).json({
      error:
        "GitHub storage is not configured yet. Add GITHUB_TOKEN in Vercel Environment Variables.",
    });
  }

  try {
    const rawFilenameHeader = req.headers["x-filename"] || "project.png";
    let filename = "project.png";
    try {
      filename = decodeURIComponent(String(rawFilenameHeader));
    } catch (_err) {
      filename = String(rawFilenameHeader);
    }

    const buffer = await readBinaryBody(req, MAX_IMAGE_BYTES);
    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ error: "Empty image uploaded." });
    }

    const detected = detectImageFormat(buffer);
    if (!detected) {
      return res.status(400).json({
        error: "Unsupported image format. Upload a PNG, JPG, GIF, or WebP image.",
      });
    }

    const uploaded = await uploadProjectImageFile(buffer, filename, detected.ext);
    return res.status(201).json({
      imagePath: uploaded.path,
      imageSha: uploaded.sha,
      filename: uploaded.filename,
      size: uploaded.size,
      mime: detected.mime,
    });
  } catch (err) {
    const status = err.statusCode || 500;
    console.error("POST /api/admin/project-image error:", err);
    return res.status(status).json({
      error: err.message || "Failed to upload project image.",
    });
  }
}

handler.config = {
  api: {
    bodyParser: false,
  },
};

module.exports = handler;

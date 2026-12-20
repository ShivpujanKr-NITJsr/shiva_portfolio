const { requireAuth } = require("../_lib/auth");
const {
  isStorageConfigured,
  detectVideoFormat,
  readBinaryBody,
  uploadProjectVideoFile,
} = require("../_lib/store");

const MAX_VIDEO_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel body limit)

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
    const rawFilenameHeader = req.headers["x-filename"] || "project.mp4";
    let filename = "project.mp4";
    try {
      filename = decodeURIComponent(String(rawFilenameHeader));
    } catch (_err) {
      filename = String(rawFilenameHeader);
    }

    const buffer = await readBinaryBody(req, MAX_VIDEO_BYTES);
    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ error: "Empty video uploaded." });
    }

    const detected = detectVideoFormat(buffer);
    if (!detected) {
      return res.status(400).json({
        error:
          "Unsupported video format. Upload an MP4, WebM, or MOV video (max 4 MB).",
      });
    }

    const uploaded = await uploadProjectVideoFile(buffer, filename, detected.ext);
    return res.status(201).json({
      videoPath: uploaded.path,
      videoSha: uploaded.sha,
      filename: uploaded.filename,
      size: uploaded.size,
      mime: detected.mime,
    });
  } catch (err) {
    const status = err.statusCode || 500;
    console.error("POST /api/admin/project-video error:", err);
    return res.status(status).json({
      error: err.message || "Failed to upload project video.",
    });
  }
}

handler.config = {
  api: {
    bodyParser: false,
  },
};

module.exports = handler;

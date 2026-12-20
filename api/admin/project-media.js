const { requireAuth } = require("../_lib/auth");
const {
  isStorageConfigured,
  detectImageFormat,
  detectVideoFormat,
  readBinaryBody,
  uploadProjectImageFile,
  uploadProjectVideoFile,
} = require("../_lib/store");

const MAX_MEDIA_BYTES = 4 * 1024 * 1024; // 4 MB (Vercel body limit)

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
    const kind = String(req.query?.kind || "").trim().toLowerCase();
    const rawFilenameHeader = req.headers["x-filename"] || "media";
    let filename = "media";
    try {
      filename = decodeURIComponent(String(rawFilenameHeader));
    } catch (_err) {
      filename = String(rawFilenameHeader);
    }

    const buffer = await readBinaryBody(req, MAX_MEDIA_BYTES);
    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ error: "Empty file uploaded." });
    }

    if (kind === "video") {
      const detected = detectVideoFormat(buffer);
      if (!detected) {
        return res.status(400).json({
          error:
            "Unsupported video format. Upload an MP4, WebM, or MOV video (max 4 MB).",
        });
      }
      const uploaded = await uploadProjectVideoFile(
        buffer,
        filename,
        detected.ext
      );
      return res.status(201).json({
        kind: "video",
        videoPath: uploaded.path,
        videoSha: uploaded.sha,
        filename: uploaded.filename,
        size: uploaded.size,
        mime: detected.mime,
      });
    }

    const detected = detectImageFormat(buffer);
    if (!detected) {
      return res.status(400).json({
        error: "Unsupported image format. Upload a PNG, JPG, GIF, or WebP image.",
      });
    }
    const uploaded = await uploadProjectImageFile(
      buffer,
      filename,
      detected.ext
    );
    return res.status(201).json({
      kind: "image",
      imagePath: uploaded.path,
      imageSha: uploaded.sha,
      filename: uploaded.filename,
      size: uploaded.size,
      mime: detected.mime,
    });
  } catch (err) {
    const status = err.statusCode || 500;
    console.error("POST /api/admin/project-media error:", err);
    return res.status(status).json({
      error: err.message || "Failed to upload project media.",
    });
  }
}

handler.config = {
  api: {
    bodyParser: false,
  },
};

module.exports = handler;

const { requireAuth } = require("../_lib/auth");
const {
  isStorageConfigured,
  isPdfBuffer,
  getConfig,
  saveConfig,
  uploadResumeFile,
  deleteResumeFile,
  readBinaryBody,
} = require("../_lib/store");

function formatAdminConfig(config) {
  return {
    linkedinUrl: config.linkedinUrl,
    activeResumeId: config.activeResumeId,
    updatedAt: config.updatedAt,
    storageConfigured: isStorageConfigured(),
    resumeHistory: (config.resumeHistory || []).map((item) => ({
      id: item.id,
      filename: item.filename,
      size: item.size,
      uploadedAt: item.uploadedAt,
      isActive: item.id === config.activeResumeId,
    })),
  };
}

async function handler(req, res) {
  const session = requireAuth(req, res);
  if (!session) return;

  res.setHeader("Cache-Control", "no-store");

  if (!isStorageConfigured()) {
    return res.status(503).json({
      error:
        "GitHub storage is not configured yet. Add GITHUB_TOKEN in Vercel Environment Variables.",
    });
  }

  if (req.method === "POST") {
    try {
      const contentType = String(req.headers["content-type"] || "").toLowerCase();
      if (contentType && !contentType.includes("application/pdf") && !contentType.includes("application/octet-stream")) {
        return res.status(400).json({ error: "Only PDF files are allowed." });
      }

      const rawFilenameHeader = req.headers["x-filename"] || "resume.pdf";
      let filename = "resume.pdf";
      try {
        filename = decodeURIComponent(String(rawFilenameHeader));
      } catch (_err) {
        filename = String(rawFilenameHeader);
      }

      const buffer = await readBinaryBody(req);
      if (!buffer || buffer.length === 0) {
        return res.status(400).json({ error: "Empty file uploaded." });
      }
      if (!isPdfBuffer(buffer)) {
        return res.status(400).json({
          error: "Invalid file format. Please upload a valid PDF resume.",
        });
      }

      const uploaded = await uploadResumeFile(buffer, filename);
      const current = await getConfig();
      const nextHistory = [uploaded, ...(current.resumeHistory || [])];

      const saved = await saveConfig({
        ...current,
        activeResumeId: uploaded.id,
        resumeHistory: nextHistory,
      });

      return res.status(201).json({
        uploaded: {
          id: uploaded.id,
          filename: uploaded.filename,
          size: uploaded.size,
          uploadedAt: uploaded.uploadedAt,
          isActive: true,
        },
        settings: formatAdminConfig(saved),
      });
    } catch (err) {
      const status = err.statusCode || 500;
      console.error("POST /api/admin/resume error:", err);
      return res.status(status).json({
        error: err.message || "Failed to upload resume.",
      });
    }
  }

  if (req.method === "DELETE") {
    try {
      const targetId = String(req.query?.id || "").trim();
      if (!targetId) {
        return res.status(400).json({ error: "Resume ID is required." });
      }

      const current = await getConfig();
      const existingHistory = current.resumeHistory || [];
      const target = existingHistory.find((item) => item.id === targetId);
      if (!target) {
        return res.status(404).json({ error: "Resume not found in history." });
      }

      const nextHistory = existingHistory.filter((item) => item.id !== targetId);
      const nextActiveId =
        current.activeResumeId === targetId
          ? nextHistory[0]?.id || null
          : current.activeResumeId;

      const saved = await saveConfig({
        ...current,
        activeResumeId: nextActiveId,
        resumeHistory: nextHistory,
      });

      try {
        await deleteResumeFile(target);
      } catch (delErr) {
        console.warn("Failed to delete resume file from GitHub:", delErr);
      }

      return res.status(200).json(formatAdminConfig(saved));
    } catch (err) {
      console.error("DELETE /api/admin/resume error:", err);
      return res.status(500).json({ error: "Failed to delete resume." });
    }
  }

  res.setHeader("Allow", "POST, DELETE");
  return res.status(405).json({ error: "Method not allowed." });
}

handler.config = {
  api: {
    bodyParser: false,
  },
};

module.exports = handler;

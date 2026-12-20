const { requireAuth } = require("../_lib/auth");
const {
  isStorageConfigured,
  getConfig,
  saveConfig,
  readJsonBody,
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

module.exports = async function handler(req, res) {
  const session = requireAuth(req, res);
  if (!session) return;

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  if (!isStorageConfigured()) {
    return res.status(503).json({
      error: "GitHub storage is not configured yet. Add GITHUB_TOKEN in Vercel Environment Variables.",
    });
  }

  try {
    const body = await readJsonBody(req);
    const targetId = String(body.id || "").trim();
    if (!targetId) {
      return res.status(400).json({ error: "Resume ID is required." });
    }

    const current = await getConfig();
    const target = (current.resumeHistory || []).find((item) => item.id === targetId);
    if (!target) {
      return res.status(404).json({ error: "Resume not found in history." });
    }

    const saved = await saveConfig({
      ...current,
      activeResumeId: target.id,
    });

    return res.status(200).json(formatAdminConfig(saved));
  } catch (err) {
    console.error("POST /api/admin/resume-activate error:", err);
    return res.status(500).json({ error: "Failed to set active resume." });
  }
};

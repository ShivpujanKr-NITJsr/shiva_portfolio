const { requireAuth } = require("../_lib/auth");
const {
  isStorageConfigured,
  isValidLinkedinUrl,
  getConfig,
  saveConfig,
} = require("../_lib/store");
const { readJsonBody } = require("../_lib/store");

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

  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    try {
      const config = await getConfig();
      return res.status(200).json(formatAdminConfig(config));
    } catch (err) {
      console.error("GET /api/admin/settings error:", err);
      return res.status(500).json({ error: "Failed to load admin settings." });
    }
  }

  if (req.method === "PUT") {
    if (!isStorageConfigured()) {
      return res.status(503).json({
        error:
          "GitHub storage is not configured yet. Add GITHUB_TOKEN in Vercel Environment Variables.",
      });
    }

    try {
      const body = await readJsonBody(req);
      const nextUrl = String(body.linkedinUrl || "").trim();

      if (!isValidLinkedinUrl(nextUrl)) {
        return res.status(400).json({
          error:
            "Please enter a valid LinkedIn URL (e.g., https://www.linkedin.com/in/your-profile/).",
        });
      }

      const current = await getConfig();
      const saved = await saveConfig({
        ...current,
        linkedinUrl: nextUrl,
      });

      return res.status(200).json(formatAdminConfig(saved));
    } catch (err) {
      console.error("PUT /api/admin/settings error:", err);
      return res.status(500).json({ error: "Failed to update LinkedIn URL." });
    }
  }

  res.setHeader("Allow", "GET, PUT");
  return res.status(405).json({ error: "Method not allowed." });
};

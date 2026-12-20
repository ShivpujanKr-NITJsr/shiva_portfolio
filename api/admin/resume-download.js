const { requireAuth } = require("../_lib/auth");
const { getConfig, streamPdfFromStore } = require("../_lib/store");

module.exports = async function handler(req, res) {
  const session = requireAuth(req, res);
  if (!session) return;

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const targetId = String(req.query?.id || "").trim();
    if (!targetId) {
      return res.status(400).json({ error: "Resume ID is required." });
    }

    const config = await getConfig();
    const target = (config.resumeHistory || []).find((item) => item.id === targetId);
    if (!target) {
      return res.status(404).json({ error: "Resume not found in history." });
    }

    await streamPdfFromStore(res, target, { disposition: "attachment" });
  } catch (err) {
    console.error("GET /api/admin/resume-download error:", err);
    return res.status(500).json({ error: "Failed to download resume." });
  }
};

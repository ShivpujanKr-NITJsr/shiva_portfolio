const { requireAuth } = require("../_lib/auth");
const {
  isStorageConfigured,
  getConfig,
  saveConfig,
  readJsonBody,
  formatAdminConfig,
} = require("../_lib/store");

module.exports = async function handler(req, res) {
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
    const body = await readJsonBody(req);
    const orderedIds = Array.isArray(body.orderedIds) ? body.orderedIds : null;
    if (!orderedIds || !orderedIds.length) {
      return res.status(400).json({ error: "orderedIds array is required." });
    }

    const current = await getConfig();
    const existingProjects = Array.isArray(current.projects)
      ? current.projects
      : [];
    const byId = new Map(existingProjects.map((p) => [p.id, p]));
    const reordered = [];
    const seen = new Set();

    for (const rawId of orderedIds) {
      const id = String(rawId || "").trim();
      if (id && byId.has(id) && !seen.has(id)) {
        reordered.push(byId.get(id));
        seen.add(id);
      }
    }

    // Preserve any project not listed at the end so nothing is ever silently dropped.
    for (const project of existingProjects) {
      if (!seen.has(project.id)) {
        reordered.push(project);
      }
    }

    const saved = await saveConfig({
      ...current,
      projects: reordered,
    });

    return res.status(200).json(formatAdminConfig(saved));
  } catch (err) {
    console.error("POST /api/admin/projects-reorder error:", err);
    return res.status(500).json({ error: "Failed to reorder projects." });
  }
};

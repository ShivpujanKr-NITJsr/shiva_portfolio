const {
  getConfig,
  streamProjectImageFromStore,
  streamProjectVideoFromStore,
} = require("./_lib/store");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const projectId = String(req.query?.id || "").trim();
    const kind = String(req.query?.kind || "image").trim().toLowerCase();
    if (!projectId) {
      return res.status(400).json({ error: "Project ID is required." });
    }

    const config = await getConfig();
    const project = (config.projects || []).find((p) => p.id === projectId);
    if (!project) {
      return res.status(404).json({ error: "Project not found." });
    }

    if (kind === "video") {
      if (!project.videoPath) {
        return res.status(404).json({ error: "Project video not found." });
      }
      await streamProjectVideoFromStore(req, res, project);
      return;
    }

    if (!project.imagePath) {
      return res.status(404).json({ error: "Project image not found." });
    }
    await streamProjectImageFromStore(res, project);
  } catch (err) {
    console.error("GET /api/project-media error:", err);
    return res.status(500).json({ error: "Failed to serve project media." });
  }
};

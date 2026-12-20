const { getConfig, streamProjectVideoFromStore } = require("./_lib/store");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const projectId = String(req.query?.id || "").trim();
    if (!projectId) {
      return res.status(400).json({ error: "Project ID is required." });
    }

    const config = await getConfig();
    const project = (config.projects || []).find((p) => p.id === projectId);
    if (!project || !project.videoPath) {
      return res.status(404).json({ error: "Project video not found." });
    }

    await streamProjectVideoFromStore(req, res, project);
  } catch (err) {
    console.error("GET /api/project-video error:", err);
    return res.status(500).json({ error: "Failed to serve project video." });
  }
};

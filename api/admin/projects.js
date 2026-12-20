const { requireAuth } = require("../_lib/auth");
const {
  isStorageConfigured,
  sanitizeProjectFields,
  getConfig,
  saveConfig,
  readJsonBody,
  formatAdminConfig,
  deleteProjectImageFile,
} = require("../_lib/store");

module.exports = async function handler(req, res) {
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
      const body = await readJsonBody(req);
      const project = sanitizeProjectFields(body);
      const current = await getConfig();
      const existingProjects = Array.isArray(current.projects)
        ? current.projects
        : [];
      const position = String(body.position || "top").toLowerCase();
      const nextProjects =
        position === "bottom"
          ? [...existingProjects, project]
          : [project, ...existingProjects];

      const saved = await saveConfig({
        ...current,
        projects: nextProjects,
      });

      return res.status(201).json(formatAdminConfig(saved));
    } catch (err) {
      console.error("POST /api/admin/projects error:", err);
      const isClientErr =
        err.message?.includes("required") ||
        err.message?.includes("Invalid") ||
        err.message?.includes("must start");
      return res.status(isClientErr ? 400 : 500).json({
        error: err.message || "Failed to add project.",
      });
    }
  }

  if (req.method === "PUT") {
    try {
      const body = await readJsonBody(req);
      const targetId = String(body.id || "").trim();
      if (!targetId) {
        return res.status(400).json({ error: "Project ID is required." });
      }

      const current = await getConfig();
      const existingProjects = Array.isArray(current.projects)
        ? current.projects
        : [];
      const index = existingProjects.findIndex((p) => p.id === targetId);
      if (index === -1) {
        return res.status(404).json({ error: "Project not found." });
      }

      const existing = existingProjects[index];
      const updated = sanitizeProjectFields(body, existing);

      const nextProjects = [...existingProjects];
      nextProjects[index] = updated;

      const saved = await saveConfig({
        ...current,
        projects: nextProjects,
      });

      // Clean up replaced image if it is no longer used by any project.
      if (
        existing.imagePath &&
        existing.imagePath !== updated.imagePath &&
        !nextProjects.some((p) => p.imagePath === existing.imagePath)
      ) {
        try {
          await deleteProjectImageFile(existing.imagePath, existing.imageSha);
        } catch (cleanupErr) {
          console.warn("Failed to clean up replaced project image:", cleanupErr);
        }
      }

      // Clean up replaced video if it is no longer used by any project.
      if (
        existing.videoPath &&
        existing.videoPath !== updated.videoPath &&
        !nextProjects.some((p) => p.videoPath === existing.videoPath)
      ) {
        try {
          await deleteProjectImageFile(existing.videoPath, existing.videoSha);
        } catch (cleanupErr) {
          console.warn("Failed to clean up replaced project video:", cleanupErr);
        }
      }

      return res.status(200).json(formatAdminConfig(saved));
    } catch (err) {
      console.error("PUT /api/admin/projects error:", err);
      const isClientErr =
        err.message?.includes("required") ||
        err.message?.includes("Invalid") ||
        err.message?.includes("must start");
      return res.status(isClientErr ? 400 : 500).json({
        error: err.message || "Failed to update project.",
      });
    }
  }

  if (req.method === "DELETE") {
    try {
      const targetId = String(req.query?.id || "").trim();
      if (!targetId) {
        return res.status(400).json({ error: "Project ID is required." });
      }

      const current = await getConfig();
      const existingProjects = Array.isArray(current.projects)
        ? current.projects
        : [];
      const target = existingProjects.find((p) => p.id === targetId);
      if (!target) {
        return res.status(404).json({ error: "Project not found." });
      }

      const nextProjects = existingProjects.filter((p) => p.id !== targetId);
      const saved = await saveConfig({
        ...current,
        projects: nextProjects,
      });

      if (
        target.imagePath &&
        !nextProjects.some((p) => p.imagePath === target.imagePath)
      ) {
        try {
          await deleteProjectImageFile(target.imagePath, target.imageSha);
        } catch (cleanupErr) {
          console.warn("Failed to delete project image from GitHub:", cleanupErr);
        }
      }

      if (
        target.videoPath &&
        !nextProjects.some((p) => p.videoPath === target.videoPath)
      ) {
        try {
          await deleteProjectImageFile(target.videoPath, target.videoSha);
        } catch (cleanupErr) {
          console.warn("Failed to delete project video from GitHub:", cleanupErr);
        }
      }

      return res.status(200).json(formatAdminConfig(saved));
    } catch (err) {
      console.error("DELETE /api/admin/projects error:", err);
      return res.status(500).json({ error: "Failed to delete project." });
    }
  }

  // PATCH /api/admin/projects -> reorder projects
  if (req.method === "PATCH") {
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
      console.error("PATCH /api/admin/projects error:", err);
      return res.status(500).json({ error: "Failed to reorder projects." });
    }
  }

  res.setHeader("Allow", "POST, PUT, PATCH, DELETE");
  return res.status(405).json({ error: "Method not allowed." });
};

const {
  getConfig,
  getActiveResume,
  streamPdfFromStore,
} = require("./_lib/store");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const config = await getConfig();
    const active = getActiveResume(config);
    if (!active) {
      return res.status(404).json({ error: "No uploaded resume found." });
    }
    const disposition = req.query?.download === "1" ? "attachment" : "inline";
    await streamPdfFromStore(res, active, { disposition });
  } catch (err) {
    console.error("GET /api/resume error:", err);
    return res.status(500).json({ error: "Failed to serve resume." });
  }
};

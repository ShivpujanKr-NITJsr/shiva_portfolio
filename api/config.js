const { getConfig, toPublicConfig } = require("./_lib/store");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  res.setHeader("Cache-Control", "no-store, max-age=0");

  try {
    const config = await getConfig();
    return res.status(200).json(toPublicConfig(config));
  } catch (err) {
    console.error("GET /api/config error:", err);
    return res.status(500).json({ error: "Failed to load portfolio config." });
  }
};

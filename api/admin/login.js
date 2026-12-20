const {
  isAuthConfigured,
  verifyCredentials,
  createSessionToken,
  setSessionCookie,
} = require("../_lib/auth");
const { readJsonBody } = require("../_lib/store");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  if (!isAuthConfigured()) {
    return res.status(503).json({
      error:
        "Admin login is not configured yet. Please set ADMIN_EMAIL, ADMIN_PASSWORD (or ADMIN_PASSWORD_HASH), and AUTH_SECRET in Vercel Environment Variables.",
    });
  }

  try {
    const body = await readJsonBody(req);
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    if (!verifyCredentials(email, password)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = createSessionToken(email);
    setSessionCookie(req, res, token);
    return res.status(200).json({ authenticated: true, email });
  } catch (err) {
    console.error("POST /api/admin/login error:", err);
    return res.status(400).json({ error: "Invalid request payload." });
  }
};

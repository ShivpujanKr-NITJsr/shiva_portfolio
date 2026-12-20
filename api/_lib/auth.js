const crypto = require("crypto");

const COOKIE_NAME = "sk_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

function safeEqual(a, b) {
  const hashA = crypto.createHash("sha256").update(String(a || "")).digest();
  const hashB = crypto.createHash("sha256").update(String(b || "")).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function getAuthConfig() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";
  const passwordHash = (process.env.ADMIN_PASSWORD_HASH || "").trim().toLowerCase();
  const secret = process.env.AUTH_SECRET || "";
  return { email, password, passwordHash, secret };
}

function isAuthConfigured() {
  const { email, password, passwordHash, secret } = getAuthConfig();
  return Boolean(email && secret && (password || passwordHash));
}

function verifyPassword(inputPassword) {
  const { password, passwordHash } = getAuthConfig();
  const candidate = String(inputPassword || "");
  if (!candidate) return false;

  if (passwordHash) {
    // Support scrypt ("salt:derivedHex") or plain SHA-256 hex digest.
    if (passwordHash.includes(":")) {
      const [salt, storedHex] = passwordHash.split(":");
      if (!salt || !storedHex) return false;
      const derived = crypto.scryptSync(candidate, salt, 64).toString("hex");
      return safeEqual(derived, storedHex);
    }
    const shaHex = crypto.createHash("sha256").update(candidate).digest("hex");
    return safeEqual(shaHex, passwordHash);
  }

  if (password) {
    return safeEqual(candidate, password);
  }

  return false;
}

function verifyCredentials(inputEmail, inputPassword) {
  const { email } = getAuthConfig();
  if (!isAuthConfigured()) return false;
  const normalizedEmail = String(inputEmail || "").trim().toLowerCase();
  const emailOk = safeEqual(normalizedEmail, email);
  const passwordOk = verifyPassword(inputPassword);
  return emailOk && passwordOk;
}

function signPayload(payloadBase64) {
  const { secret } = getAuthConfig();
  return crypto
    .createHmac("sha256", secret)
    .update(payloadBase64)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function createSessionToken(email) {
  const payload = {
    email,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadBase64 = Buffer.from(JSON.stringify(payload), "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  const signature = signPayload(payloadBase64);
  return `${payloadBase64}.${signature}`;
}

function verifySessionToken(token) {
  if (!token || !isAuthConfigured()) return null;
  const parts = String(token).split(".");
  if (parts.length !== 2) return null;

  const [payloadBase64, signature] = parts;
  const expectedSig = signPayload(payloadBase64);
  if (!safeEqual(signature, expectedSig)) return null;

  try {
    const padded = payloadBase64.replace(/-/g, "+").replace(/_/g, "/");
    const json = Buffer.from(padded, "base64").toString("utf8");
    const payload = JSON.parse(json);
    const now = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= now) return null;
    const { email } = getAuthConfig();
    if (!safeEqual(String(payload.email || "").toLowerCase(), email)) return null;
    return payload;
  } catch (_err) {
    return null;
  }
}

function parseCookies(req) {
  const header = req.headers?.cookie || "";
  const cookies = {};
  header.split(";").forEach((pair) => {
    const idx = pair.indexOf("=");
    if (idx === -1) return;
    const key = pair.slice(0, idx).trim();
    const value = pair.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(value);
    } catch (_err) {
      cookies[key] = value;
    }
  });
  return cookies;
}

function isSecureRequest(req) {
  const proto = req.headers?.["x-forwarded-proto"];
  if (proto) return proto.split(",")[0].trim() === "https";
  return process.env.NODE_ENV === "production";
}

function setSessionCookie(req, res, token) {
  const secure = isSecureRequest(req) ? "; Secure" : "";
  const value = `${COOKIE_NAME}=${encodeURIComponent(
    token
  )}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
  res.setHeader("Set-Cookie", value);
}

function clearSessionCookie(req, res) {
  const secure = isSecureRequest(req) ? "; Secure" : "";
  const value = `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
  res.setHeader("Set-Cookie", value);
}

function getSession(req) {
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  return verifySessionToken(token);
}

function requireAuth(req, res) {
  if (!isAuthConfigured()) {
    res.status(503).json({
      error:
        "Admin authentication is not configured. Set ADMIN_EMAIL, ADMIN_PASSWORD (or ADMIN_PASSWORD_HASH), and AUTH_SECRET in Vercel Environment Variables.",
    });
    return null;
  }
  const session = getSession(req);
  if (!session) {
    res.status(401).json({ error: "Unauthorized. Please log in." });
    return null;
  }
  return session;
}

module.exports = {
  isAuthConfigured,
  verifyCredentials,
  createSessionToken,
  setSessionCookie,
  clearSessionCookie,
  getSession,
  requireAuth,
};

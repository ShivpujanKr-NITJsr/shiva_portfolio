const crypto = require("crypto");

const DEFAULT_LINKEDIN_URL =
  "https://www.linkedin.com/in/shiv-p-kumar-008003198/";
const MAX_RESUME_BYTES = 4 * 1024 * 1024; // 4 MB (fits within Vercel's 4.5 MB body limit)

function getGithubConfig() {
  const token = (process.env.GITHUB_TOKEN || "").trim();
  const owner = (process.env.GITHUB_OWNER || "ShivpujanKr-NITJsr").trim();
  const repo = (process.env.GITHUB_REPO || "shiva_portfolio").trim();
  const branch = (process.env.GITHUB_BRANCH || "main").trim();
  const dataDir = (process.env.GITHUB_DATA_DIR || "portfolio-data")
    .trim()
    .replace(/^\/+|\/+$/g, "");
  return {
    token,
    owner,
    repo,
    branch,
    dataDir,
    configPath: `${dataDir}/config.json`,
    resumesDir: `${dataDir}/resumes`,
  };
}

function isStorageConfigured() {
  const { token, owner, repo, branch } = getGithubConfig();
  return Boolean(token && owner && repo && branch);
}

function encodeRepoPath(repoPath) {
  return String(repoPath)
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function githubApiUrl(repoPath) {
  const { owner, repo } = getGithubConfig();
  return `https://api.github.com/repos/${encodeURIComponent(
    owner
  )}/${encodeURIComponent(repo)}/contents/${encodeRepoPath(repoPath)}`;
}

function githubHeaders({ accept = "application/vnd.github+json", requireToken = false } = {}) {
  const { token } = getGithubConfig();
  if (requireToken && !token) {
    throw new Error(
      "GitHub storage is not configured. Set GITHUB_TOKEN in Vercel Environment Variables."
    );
  }
  const headers = {
    Accept: accept,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "shiva-portfolio-admin",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function createEmptyConfig() {
  return {
    linkedinUrl: DEFAULT_LINKEDIN_URL,
    activeResumeId: null,
    resumeHistory: [],
    updatedAt: null,
  };
}

function sanitizeFilename(rawName) {
  const decoded = String(rawName || "resume.pdf").trim();
  const base = decoded.split(/[\\/]/).pop() || "resume.pdf";
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 100);
  if (!cleaned) return "resume.pdf";
  return cleaned.toLowerCase().endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
}

function isValidLinkedinUrl(value) {
  try {
    const parsed = new URL(String(value || "").trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return host === "linkedin.com" || host.endsWith(".linkedin.com");
  } catch (_err) {
    return false;
  }
}

function isPdfBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) return false;
  return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
}

function isSafeResumePath(repoPath) {
  const { resumesDir } = getGithubConfig();
  const normalized = String(repoPath || "").replace(/^\/+/, "");
  return (
    normalized.startsWith(`${resumesDir}/`) &&
    !normalized.includes("..") &&
    !normalized.includes("\\")
  );
}

async function getFileMeta(repoPath) {
  const { branch } = getGithubConfig();
  const url = `${githubApiUrl(repoPath)}?ref=${encodeURIComponent(branch)}`;
  const response = await fetch(url, {
    method: "GET",
    headers: githubHeaders(),
    cache: "no-store",
  });

  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `GitHub API read failed (${response.status}): ${text.slice(0, 200)}`
    );
  }
  return response.json();
}

async function getConfig() {
  const { configPath } = getGithubConfig();
  const meta = await getFileMeta(configPath);
  if (!meta) {
    return createEmptyConfig();
  }

  let rawText = "";
  if (meta.content) {
    rawText = Buffer.from(meta.content.replace(/\s+/g, ""), "base64").toString(
      "utf8"
    );
  } else {
    const { branch } = getGithubConfig();
    const rawRes = await fetch(
      `${githubApiUrl(configPath)}?ref=${encodeURIComponent(branch)}`,
      {
        method: "GET",
        headers: githubHeaders({ accept: "application/vnd.github.raw+json" }),
        cache: "no-store",
      }
    );
    if (!rawRes.ok) {
      throw new Error(`Failed to read config.json (${rawRes.status}).`);
    }
    rawText = await rawRes.text();
  }

  const data = JSON.parse(rawText);
  return {
    linkedinUrl: data.linkedinUrl || DEFAULT_LINKEDIN_URL,
    activeResumeId: data.activeResumeId || null,
    resumeHistory: Array.isArray(data.resumeHistory) ? data.resumeHistory : [],
    updatedAt: data.updatedAt || null,
  };
}

async function saveConfig(nextConfig) {
  const { branch, configPath } = getGithubConfig();
  const existing = await getFileMeta(configPath);

  const payload = {
    linkedinUrl: nextConfig.linkedinUrl || DEFAULT_LINKEDIN_URL,
    activeResumeId: nextConfig.activeResumeId || null,
    resumeHistory: Array.isArray(nextConfig.resumeHistory)
      ? nextConfig.resumeHistory
      : [],
    updatedAt: new Date().toISOString(),
  };

  const body = {
    message: "chore: update portfolio config [skip ci]",
    content: Buffer.from(JSON.stringify(payload, null, 2) + "\n", "utf8").toString(
      "base64"
    ),
    branch,
  };
  if (existing?.sha) {
    body.sha = existing.sha;
  }

  const response = await fetch(githubApiUrl(configPath), {
    method: "PUT",
    headers: {
      ...githubHeaders({ requireToken: true }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Failed to save config.json to GitHub (${response.status}): ${text.slice(
        0,
        200
      )}`
    );
  }

  return payload;
}

async function uploadResumeFile(buffer, rawFilename) {
  const { branch, resumesDir } = getGithubConfig();
  const id = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const filename = sanitizeFilename(rawFilename);
  const repoPath = `${resumesDir}/${id}-${filename}`;

  const response = await fetch(githubApiUrl(repoPath), {
    method: "PUT",
    headers: {
      ...githubHeaders({ requireToken: true }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: `chore: upload resume ${filename} [skip ci]`,
      content: buffer.toString("base64"),
      branch,
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Failed to upload resume to GitHub (${response.status}): ${text.slice(
        0,
        200
      )}`
    );
  }

  const result = await response.json();
  return {
    id,
    filename,
    size: buffer.length,
    path: repoPath,
    sha: result?.content?.sha || null,
    uploadedAt: new Date().toISOString(),
  };
}

async function deleteResumeFile(resume) {
  const { branch } = getGithubConfig();
  if (!resume?.path || !isSafeResumePath(resume.path)) return;

  let sha = resume.sha;
  if (!sha) {
    const meta = await getFileMeta(resume.path);
    if (!meta?.sha) return;
    sha = meta.sha;
  }

  const response = await fetch(githubApiUrl(resume.path), {
    method: "DELETE",
    headers: {
      ...githubHeaders({ requireToken: true }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: `chore: delete resume ${sanitizeFilename(resume.filename)} [skip ci]`,
      sha,
      branch,
    }),
  });

  if (!response.ok && response.status !== 404) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Failed to delete resume from GitHub (${response.status}): ${text.slice(
        0,
        200
      )}`
    );
  }
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === "string") {
    return req.body ? JSON.parse(req.body) : {};
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

async function readBinaryBody(req, maxBytes = MAX_RESUME_BYTES) {
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > maxBytes) {
      const err = new Error("File exceeds maximum allowed size of 4 MB.");
      err.statusCode = 413;
      throw err;
    }
    return req.body;
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let aborted = false;

    req.on("data", (chunk) => {
      if (aborted) return;
      total += chunk.length;
      if (total > maxBytes) {
        aborted = true;
        const err = new Error("File exceeds maximum allowed size of 4 MB.");
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      if (!aborted) {
        resolve(Buffer.concat(chunks));
      }
    });

    req.on("error", (err) => {
      if (!aborted) reject(err);
    });
  });
}

function getActiveResume(config) {
  if (
    !config ||
    !Array.isArray(config.resumeHistory) ||
    !config.resumeHistory.length
  ) {
    return null;
  }
  if (config.activeResumeId) {
    const found = config.resumeHistory.find(
      (item) => item.id === config.activeResumeId
    );
    if (found) return found;
  }
  return config.resumeHistory[0];
}

function toPublicConfig(config) {
  const active = getActiveResume(config);
  return {
    linkedinUrl: config.linkedinUrl || DEFAULT_LINKEDIN_URL,
    activeResume: active
      ? {
          id: active.id,
          filename: active.filename,
          size: active.size,
          uploadedAt: active.uploadedAt,
        }
      : null,
    updatedAt: config.updatedAt || null,
  };
}

async function streamPdfFromStore(res, resume, { disposition = "inline" } = {}) {
  if (!resume?.path || !isSafeResumePath(resume.path)) {
    res.status(404).json({ error: "Resume file path is invalid." });
    return;
  }

  const { branch } = getGithubConfig();
  const url = `${githubApiUrl(resume.path)}?ref=${encodeURIComponent(branch)}`;
  const response = await fetch(url, {
    method: "GET",
    headers: githubHeaders({ accept: "application/vnd.github.raw+json" }),
    cache: "no-store",
  });

  if (!response.ok) {
    res.status(404).json({ error: "Resume file not found in repository." });
    return;
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const safeName = sanitizeFilename(resume.filename);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Length", String(buffer.length));
  res.setHeader("Content-Disposition", `${disposition}; filename="${safeName}"`);
  res.setHeader("Cache-Control", "no-store");
  res.status(200).send(buffer);
}

module.exports = {
  DEFAULT_LINKEDIN_URL,
  MAX_RESUME_BYTES,
  getGithubConfig,
  isStorageConfigured,
  sanitizeFilename,
  isValidLinkedinUrl,
  isPdfBuffer,
  isSafeResumePath,
  getConfig,
  saveConfig,
  uploadResumeFile,
  deleteResumeFile,
  readJsonBody,
  readBinaryBody,
  getActiveResume,
  toPublicConfig,
  streamPdfFromStore,
};

const crypto = require("crypto");

const DEFAULT_LINKEDIN_URL =
  "https://www.linkedin.com/in/shiv-p-kumar-008003198/";
const MAX_RESUME_BYTES = 4 * 1024 * 1024; // 4 MB (fits within Vercel's 4.5 MB body limit)

const ALLOWED_MEDIA_TYPES = new Set(["image", "video"]);
const ALLOWED_VIDEO_PLAY_MODES = new Set(["loop", "click"]);

const ALLOWED_LINK_TYPES = new Set([
  "github",
  "live",
  "npm",
  "playstore",
  "demo",
  "custom",
]);

const ALLOWED_BUNDLED_IMAGE_KEYS = new Set([
  "nymss",
  "groupchatss",
  "expensetrackerss",
  "reacttshirtss",
  "springapiss",
]);

const DEFAULT_PROJECTS = [
  {
    id: "notes-you-make",
    title: "Notes You Make App",
    description:
      "work below android 10 version,The Notes You Make app is an Android application designed for note-taking, organizing notes into folders, and creating drawings. It provides a user-friendly interface with features such as saving, reading mode, options menu, and folder creation. Users can also draw and paint within the app, and there is a settings menu for sorting, drawing, and other configurations. Additionally, the app supports a floating window with functions for adjusting opacity, taking screenshots, and creating new folders.",
    imageKey: "nymss",
    imagePath: "",
    imageUrl: "",
    visible: true,
    links: [
      {
        type: "playstore",
        label: "PlayStore Link",
        url: "https://play.google.com/store/apps/details?id=com.spnkowncomp.notesyoumake&pcampaignid=web_share",
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "group-chat-app",
    title: "GROUP CHAT APP (Backend Preferences)",
    description:
      "The Group Chat app is a web-based platform for real-time communication with authentication and group management capabilities. It allows users to create and join chat rooms, send messages, and receive notifications. The app is built using Node.js with Express.js for the backend, utilizing technologies such as Bcrypt for password encryption, JSONWebToken for authentication, and WebSocket for real-time chat functionality. It also includes features for multimedia sharing, user group creation, and admin controls.",
    imageKey: "groupchatss",
    imagePath: "",
    imageUrl: "",
    visible: true,
    links: [
      {
        type: "github",
        label: "GitHub",
        url: "https://github.com/ShivpujanKr-NITJsr/GroupChatApp",
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "expense-tracker-app",
    title: "EXPENSE TRACKER APP (Backend Preferences)",
    description:
      "The Expense Tracker app is a web application for managing personal expenses with premium features. It allows users to track their expenses, categorize them, and view spending trends. Premium users have access to additional features such as leaderboards, advanced analytics, and expense history tracking. The app is built using Node.js with Express.js for the backend and MongoDB for data storage. It includes authentication features, password encryption, and integration with payment gateways for premium subscriptions.",
    imageKey: "expensetrackerss",
    imagePath: "",
    imageUrl: "",
    visible: true,
    links: [
      {
        type: "github",
        label: "GitHub",
        url: "https://github.com/ShivpujanKr-NITJsr/NoSqlExpenseTrackerApp",
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "shirt-shop-order-app",
    title: "SHIRT SHOP ORDER APP (REACT-APP)",
    description:
      "The Shirt Shop Order app is a React-based web application for managing orders in a shirt shop. It allows users to browse available shirt designs, select sizes and quantities, and place orders. The app includes features such as user authentication, order tracking, and inventory management. It is built using React.js for the frontend and CSS for styling. The app provides a user-friendly interface with intuitive navigation and responsive design.",
    imageKey: "reacttshirtss",
    imagePath: "",
    imageUrl: "",
    visible: true,
    links: [
      {
        type: "github",
        label: "GitHub",
        url: "https://github.com/ShivpujanKr-NITJsr/React-Shirt-Shop-order-App",
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "spring-boot-rest-api",
    title: "Rest Api Using Spring Boot Jpa Mysql",
    description:
      "A showcase of learning achievements (Tested by Postman), RestApiUsingSpringBootJpaMysql demonstrates mastery in developing RESTful APIs using Spring Boot, JPA, and MySQL. Explore the codebase to witness a learner's journey towards becoming a proficient backend developer.",
    imageKey: "springapiss",
    imagePath: "",
    imageUrl: "",
    visible: true,
    links: [
      {
        type: "github",
        label: "GitHub",
        url: "https://github.com/ShivpujanKr-NITJsr/RestApiUsingSpringBootJpaMysql",
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

function getDefaultProjectsClone() {
  return DEFAULT_PROJECTS.map((p) => ({
    ...p,
    links: p.links.map((l) => ({ ...l })),
  }));
}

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
    projectsDir: `${dataDir}/projects`,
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
    projects: getDefaultProjectsClone(),
    updatedAt: null,
  };
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(String(value || "").trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch (_err) {
    return false;
  }
}

function sanitizeImageFilename(rawName, fallbackExt = ".png") {
  const decoded = String(rawName || `project${fallbackExt}`).trim();
  const base = decoded.split(/[\\/]/).pop() || `project${fallbackExt}`;
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 90);
  if (!cleaned) return `project${fallbackExt}`;
  const lower = cleaned.toLowerCase();
  if (
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".webp") ||
    lower.endsWith(".gif")
  ) {
    return cleaned;
  }
  return `${cleaned}${fallbackExt}`;
}

function detectImageFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: "image/png", ext: ".png" };
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: ".jpg" };
  }
  // GIF: GIF87a / GIF89a
  const gifHeader = buffer.subarray(0, 6).toString("ascii");
  if (gifHeader === "GIF87a" || gifHeader === "GIF89a") {
    return { mime: "image/gif", ext: ".gif" };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: ".webp" };
  }
  return null;
}

function detectVideoFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  // WebM / Matroska: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { mime: "video/webm", ext: ".webm" };
  }
  // ISO BMFF (MP4 / MOV): bytes 4..7 === "ftyp"
  const boxType = buffer.subarray(4, 8).toString("ascii");
  if (boxType === "ftyp") {
    const brand = buffer.subarray(8, 12).toString("ascii").toLowerCase();
    if (brand === "qt  ") {
      return { mime: "video/quicktime", ext: ".mov" };
    }
    return { mime: "video/mp4", ext: ".mp4" };
  }
  return null;
}

function sanitizeVideoFilename(rawName, fallbackExt = ".mp4") {
  const decoded = String(rawName || `project${fallbackExt}`).trim();
  const base = decoded.split(/[\\/]/).pop() || `project${fallbackExt}`;
  const cleaned = base
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 90);
  if (!cleaned) return `project${fallbackExt}`;
  const lower = cleaned.toLowerCase();
  if (
    lower.endsWith(".mp4") ||
    lower.endsWith(".webm") ||
    lower.endsWith(".mov")
  ) {
    return cleaned;
  }
  return `${cleaned}${fallbackExt}`;
}

function isSafeProjectImagePath(repoPath) {
  const { projectsDir } = getGithubConfig();
  const normalized = String(repoPath || "").replace(/^\/+/, "");
  return (
    normalized.startsWith(`${projectsDir}/`) &&
    !normalized.includes("..") &&
    !normalized.includes("\\")
  );
}

function normalizeProjectLinks(rawLinks) {
  if (!Array.isArray(rawLinks)) return [];
  const normalized = [];
  for (const link of rawLinks) {
    const url = String(link?.url || "").trim();
    if (!url) continue;
    if (!isValidHttpUrl(url)) {
      throw new Error(`Invalid link URL: "${url}". Use http:// or https://`);
    }
    const rawType = String(link?.type || "custom").trim().toLowerCase();
    const type = ALLOWED_LINK_TYPES.has(rawType) ? rawType : "custom";
    const defaultLabels = {
      github: "GitHub",
      live: "Live",
      npm: "npm",
      playstore: "Play Store",
      demo: "Demo",
      custom: "View Link",
    };
    const label = String(link?.label || "").trim() || defaultLabels[type];
    normalized.push({
      type,
      label: label.slice(0, 40),
      url,
    });
  }
  return normalized.slice(0, 8);
}

function sanitizeProjectFields(input, existing = null) {
  const title = String(input?.title ?? existing?.title ?? "").trim();
  const description = String(
    input?.description ?? existing?.description ?? ""
  ).trim();

  if (!title) {
    throw new Error("Project title is required.");
  }
  if (!description) {
    throw new Error("Project description is required.");
  }

  const rawImageKey = String(
    input?.imageKey ?? existing?.imageKey ?? ""
  ).trim();
  const imageKey = ALLOWED_BUNDLED_IMAGE_KEYS.has(rawImageKey)
    ? rawImageKey
    : "";

  const imagePath = String(
    input?.imagePath ?? existing?.imagePath ?? ""
  ).trim();
  if (imagePath && !isSafeProjectImagePath(imagePath)) {
    throw new Error("Invalid project image path.");
  }

  const imageUrl = String(input?.imageUrl ?? existing?.imageUrl ?? "").trim();
  if (imageUrl && !isValidHttpUrl(imageUrl)) {
    throw new Error("Project image URL must start with http:// or https://");
  }

  const imageSha = imagePath
    ? String(
        input?.imagePath && input.imagePath !== existing?.imagePath
          ? input?.imageSha || ""
          : input?.imageSha || existing?.imageSha || ""
      ).trim() || null
    : null;

  const rawMediaType = String(
    input?.mediaType ?? existing?.mediaType ?? "image"
  )
    .trim()
    .toLowerCase();
  const mediaType = ALLOWED_MEDIA_TYPES.has(rawMediaType)
    ? rawMediaType
    : "image";

  const videoPath = String(
    input?.videoPath ?? existing?.videoPath ?? ""
  ).trim();
  if (videoPath && !isSafeProjectImagePath(videoPath)) {
    throw new Error("Invalid project video path.");
  }

  const videoUrl = String(input?.videoUrl ?? existing?.videoUrl ?? "").trim();
  if (videoUrl && !isValidHttpUrl(videoUrl)) {
    throw new Error("Project video URL must start with http:// or https://");
  }

  const videoSha = videoPath
    ? String(
        input?.videoPath && input.videoPath !== existing?.videoPath
          ? input?.videoSha || ""
          : input?.videoSha || existing?.videoSha || ""
      ).trim() || null
    : null;

  const rawPlayMode = String(
    input?.videoPlayMode ?? existing?.videoPlayMode ?? "loop"
  )
    .trim()
    .toLowerCase();
  const videoPlayMode = ALLOWED_VIDEO_PLAY_MODES.has(rawPlayMode)
    ? rawPlayMode
    : "loop";

  const links =
    input?.links !== undefined
      ? normalizeProjectLinks(input.links)
      : existing?.links || [];

  const visible =
    input?.visible !== undefined
      ? Boolean(input.visible)
      : existing?.visible !== false;

  const now = new Date().toISOString();
  return {
    id:
      existing?.id ||
      `proj-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
    title: title.slice(0, 120),
    description: description.slice(0, 2000),
    mediaType,
    imageKey,
    imagePath,
    imageSha,
    imageUrl,
    videoPath,
    videoSha,
    videoUrl,
    videoPlayMode,
    visible,
    links,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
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
    projects: Array.isArray(data.projects)
      ? data.projects
      : getDefaultProjectsClone(),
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
    projects: Array.isArray(nextConfig.projects)
      ? nextConfig.projects
      : getDefaultProjectsClone(),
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

function formatProjectForClient(project, { includeMeta = false } = {}) {
  const base = {
    id: project.id,
    title: project.title,
    description: project.description,
    mediaType: project.mediaType === "video" ? "video" : "image",
    imageKey: project.imageKey || "",
    imagePath: project.imagePath || "",
    imageUrl: project.imageUrl || "",
    videoPath: project.videoPath || "",
    videoUrl: project.videoUrl || "",
    videoPlayMode: project.videoPlayMode === "click" ? "click" : "loop",
    visible: project.visible !== false,
    links: Array.isArray(project.links) ? project.links : [],
    updatedAt: project.updatedAt || null,
  };
  if (includeMeta) {
    base.createdAt = project.createdAt || null;
  }
  return base;
}

function formatAdminConfig(config) {
  return {
    linkedinUrl: config.linkedinUrl,
    activeResumeId: config.activeResumeId,
    updatedAt: config.updatedAt,
    storageConfigured: isStorageConfigured(),
    resumeHistory: (config.resumeHistory || []).map((item) => ({
      id: item.id,
      filename: item.filename,
      size: item.size,
      uploadedAt: item.uploadedAt,
      isActive: item.id === config.activeResumeId,
    })),
    projects: (config.projects || getDefaultProjectsClone()).map((p) =>
      formatProjectForClient(p, { includeMeta: true })
    ),
  };
}

async function uploadProjectImageFile(buffer, rawFilename, ext) {
  const { branch, projectsDir } = getGithubConfig();
  const id = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const filename = sanitizeImageFilename(rawFilename, ext);
  const repoPath = `${projectsDir}/${id}-${filename}`;

  const response = await fetch(githubApiUrl(repoPath), {
    method: "PUT",
    headers: {
      ...githubHeaders({ requireToken: true }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: `chore: upload project image ${filename} [skip ci]`,
      content: buffer.toString("base64"),
      branch,
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Failed to upload image to GitHub (${response.status}): ${text.slice(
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
  };
}

async function uploadProjectVideoFile(buffer, rawFilename, ext) {
  const { branch, projectsDir } = getGithubConfig();
  const id = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const filename = sanitizeVideoFilename(rawFilename, ext);
  const repoPath = `${projectsDir}/${id}-${filename}`;

  const response = await fetch(githubApiUrl(repoPath), {
    method: "PUT",
    headers: {
      ...githubHeaders({ requireToken: true }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: `chore: upload project video ${filename} [skip ci]`,
      content: buffer.toString("base64"),
      branch,
    }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Failed to upload video to GitHub (${response.status}): ${text.slice(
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
  };
}

async function streamProjectVideoFromStore(req, res, project) {
  if (!project?.videoPath || !isSafeProjectImagePath(project.videoPath)) {
    res.status(404).json({ error: "Project video not found." });
    return;
  }

  const { branch } = getGithubConfig();
  const url = `${githubApiUrl(project.videoPath)}?ref=${encodeURIComponent(
    branch
  )}`;
  const response = await fetch(url, {
    method: "GET",
    headers: githubHeaders({ accept: "application/vnd.github.raw+json" }),
    cache: "no-store",
  });

  if (!response.ok) {
    res.status(404).json({ error: "Project video not found in repository." });
    return;
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detected = detectVideoFormat(buffer);
  const contentType = detected?.mime || "video/mp4";
  const total = buffer.length;
  const rangeHeader = req.headers?.range;

  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Content-Type", contentType);
  res.setHeader("Cache-Control", "public, max-age=3600");

  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
    if (!match) {
      res.setHeader("Content-Range", `bytes */${total}`);
      res.status(416).end();
      return;
    }
    const start = match[1] ? parseInt(match[1], 10) : 0;
    const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
    if (isNaN(start) || isNaN(end) || start > end || start >= total) {
      res.setHeader("Content-Range", `bytes */${total}`);
      res.status(416).end();
      return;
    }
    const chunk = buffer.subarray(start, end + 1);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
    res.setHeader("Content-Length", String(chunk.length));
    res.status(206).send(chunk);
    return;
  }

  res.setHeader("Content-Length", String(total));
  res.status(200).send(buffer);
}

async function deleteProjectImageFile(repoPath, knownSha = null) {
  const { branch } = getGithubConfig();
  if (!repoPath || !isSafeProjectImagePath(repoPath)) return;

  let sha = knownSha;
  if (!sha) {
    const meta = await getFileMeta(repoPath);
    if (!meta?.sha) return;
    sha = meta.sha;
  }

  const response = await fetch(githubApiUrl(repoPath), {
    method: "DELETE",
    headers: {
      ...githubHeaders({ requireToken: true }),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: `chore: delete unused project image [skip ci]`,
      sha,
      branch,
    }),
  });

  if (!response.ok && response.status !== 404) {
    const text = await response.text().catch(() => "");
    throw new Error(
      `Failed to delete project image from GitHub (${response.status}): ${text.slice(
        0,
        200
      )}`
    );
  }
}

async function streamProjectImageFromStore(res, project) {
  if (!project?.imagePath || !isSafeProjectImagePath(project.imagePath)) {
    res.status(404).json({ error: "Project image not found." });
    return;
  }

  const { branch } = getGithubConfig();
  const url = `${githubApiUrl(project.imagePath)}?ref=${encodeURIComponent(
    branch
  )}`;
  const response = await fetch(url, {
    method: "GET",
    headers: githubHeaders({ accept: "application/vnd.github.raw+json" }),
    cache: "no-store",
  });

  if (!response.ok) {
    res.status(404).json({ error: "Project image not found in repository." });
    return;
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detected = detectImageFormat(buffer);
  const contentType = detected?.mime || "application/octet-stream";

  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Length", String(buffer.length));
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).send(buffer);
}

function toPublicConfig(config) {
  const active = getActiveResume(config);
  const allProjects = Array.isArray(config.projects)
    ? config.projects
    : getDefaultProjectsClone();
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
    projects: allProjects
      .filter((p) => p.visible !== false)
      .map((p) => formatProjectForClient(p, { includeMeta: false })),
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
  DEFAULT_PROJECTS,
  MAX_RESUME_BYTES,
  getGithubConfig,
  isStorageConfigured,
  sanitizeFilename,
  sanitizeImageFilename,
  sanitizeVideoFilename,
  detectImageFormat,
  detectVideoFormat,
  isValidLinkedinUrl,
  isValidHttpUrl,
  isPdfBuffer,
  isSafeResumePath,
  isSafeProjectImagePath,
  sanitizeProjectFields,
  getConfig,
  saveConfig,
  uploadResumeFile,
  deleteResumeFile,
  uploadProjectImageFile,
  uploadProjectVideoFile,
  deleteProjectImageFile,
  readJsonBody,
  readBinaryBody,
  getActiveResume,
  toPublicConfig,
  formatAdminConfig,
  streamPdfFromStore,
  streamProjectImageFromStore,
  streamProjectVideoFromStore,
};

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaDownload,
  FaFilePdf,
  FaHistory,
  FaLinkedinIn,
  FaLock,
  FaSignOutAlt,
  FaTrash,
  FaUpload,
} from "react-icons/fa";
import { usePortfolioConfig } from "../../context/PortfolioConfigContext";
import ProjectsManager from "./ProjectsManager";
import "./admin.css";

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(isoString) {
  if (!isoString) return "";
  try {
    return new Date(isoString).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (_err) {
    return isoString;
  }
}

function AdminDashboard() {
  const { refreshConfig } = usePortfolioConfig();
  const fileInputRef = useRef(null);

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Settings state
  const [storageConfigured, setStorageConfigured] = useState(true);
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [savedLinkedinUrl, setSavedLinkedinUrl] = useState("");
  const [savingLinkedin, setSavingLinkedin] = useState(false);

  // Resume & Projects state
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeHistory, setResumeHistory] = useState([]);
  const [activeResumeId, setActiveResumeId] = useState(null);
  const [busyResumeId, setBusyResumeId] = useState(null);
  const [projects, setProjects] = useState([]);

  // Feedback banner
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const showFeedback = (type, message) => {
    setFeedback({ type, message });
  };

  const applySettings = useCallback((data) => {
    setLinkedinUrl(data.linkedinUrl || "");
    setSavedLinkedinUrl(data.linkedinUrl || "");
    setResumeHistory(Array.isArray(data.resumeHistory) ? data.resumeHistory : []);
    setActiveResumeId(data.activeResumeId || null);
    setProjects(Array.isArray(data.projects) ? data.projects : []);
    setStorageConfigured(Boolean(data.storageConfigured));
  }, []);

  const handleProjectsSettingsUpdated = useCallback(
    async (data) => {
      applySettings(data);
      await refreshConfig();
    },
    [applySettings, refreshConfig]
  );

  const loadSettings = useCallback(async () => {
    const res = await fetch(`/api/admin/settings?_t=${Date.now()}`, {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to load settings.");
    }
    applySettings(data);
  }, [applySettings]);

  useEffect(() => {
    let cancelled = false;
    async function checkSession() {
      try {
        const res = await fetch(`/api/admin/auth?_t=${Date.now()}`, {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error("Auth endpoint unreachable.");
        }
        const data = await res.json();
        if (cancelled) return;
        setAuthConfigured(data.authConfigured !== false);
        if (data.authenticated) {
          setAuthenticated(true);
          setAdminEmail(data.email || "");
          await loadSettings();
        }
      } catch (_err) {
        if (!cancelled) {
          setLoginError(
            "Unable to reach the admin API. On Vercel, ensure serverless functions and environment variables are configured."
          );
        }
      } finally {
        if (!cancelled) setCheckingAuth(false);
      }
    }
    checkSession();
    return () => {
      cancelled = true;
    };
  }, [loadSettings]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          action: "login",
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Login failed.");
        return;
      }
      setAuthenticated(true);
      setAdminEmail(data.email || loginEmail.trim());
      setLoginPassword("");
      showFeedback("", "");
      await loadSettings();
    } catch (_err) {
      setLoginError("Network error while logging in. Please try again.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "logout" }),
      });
    } finally {
      setAuthenticated(false);
      setAdminEmail("");
      setResumeHistory([]);
      setSelectedFile(null);
      showFeedback("", "");
    }
  };

  const handleSaveLinkedin = async (e) => {
    e.preventDefault();
    showFeedback("", "");
    setSavingLinkedin(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ linkedinUrl: linkedinUrl.trim() }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showFeedback("error", data.error || "Failed to update LinkedIn URL.");
        return;
      }
      applySettings(data);
      await refreshConfig();
      showFeedback(
        "success",
        "LinkedIn URL updated globally across your portfolio!"
      );
    } catch (_err) {
      showFeedback("error", "Network error while updating LinkedIn URL.");
    } finally {
      setSavingLinkedin(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    showFeedback("", "");
    if (!file) {
      setSelectedFile(null);
      return;
    }
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setSelectedFile(null);
      e.target.value = "";
      showFeedback("error", "Please select a valid PDF file (.pdf).");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setSelectedFile(null);
      e.target.value = "";
      showFeedback("error", "Resume file must be 4 MB or smaller.");
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadResume = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      showFeedback("error", "Please choose a PDF resume to upload.");
      return;
    }
    showFeedback("", "");
    setUploadingResume(true);
    try {
      const res = await fetch("/api/admin/resume", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/pdf",
          "X-Filename": encodeURIComponent(selectedFile.name),
        },
        body: selectedFile,
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showFeedback("error", data.error || "Failed to upload resume.");
        return;
      }
      applySettings(data.settings);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await refreshConfig();
      showFeedback(
        "success",
        `"${data.uploaded.filename}" uploaded and set as your live portfolio resume!`
      );
    } catch (_err) {
      showFeedback("error", "Network error while uploading resume.");
    } finally {
      setUploadingResume(false);
    }
  };

  const handleActivateResume = async (item) => {
    showFeedback("", "");
    setBusyResumeId(item.id);
    try {
      const res = await fetch("/api/admin/resume", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ id: item.id }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showFeedback("error", data.error || "Failed to activate resume.");
        return;
      }
      applySettings(data);
      await refreshConfig();
      showFeedback(
        "success",
        `"${item.filename}" is now your active live resume across the portfolio!`
      );
    } catch (_err) {
      showFeedback("error", "Network error while activating resume.");
    } finally {
      setBusyResumeId(null);
    }
  };

  const handleDeleteResume = async (item) => {
    const confirmed = window.confirm(
      `Delete "${item.filename}" from history permanently?${
        item.id === activeResumeId
          ? "\n\nThis is currently your live resume. The next newest resume (or default bundled PDF) will become active."
          : ""
      }`
    );
    if (!confirmed) return;

    showFeedback("", "");
    setBusyResumeId(item.id);
    try {
      const res = await fetch(
        `/api/admin/resume?id=${encodeURIComponent(item.id)}`,
        {
          method: "DELETE",
          credentials: "same-origin",
        }
      );
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showFeedback("error", data.error || "Failed to delete resume.");
        return;
      }
      applySettings(data);
      await refreshConfig();
      showFeedback("success", `"${item.filename}" deleted from history.`);
    } catch (_err) {
      showFeedback("error", "Network error while deleting resume.");
    } finally {
      setBusyResumeId(null);
    }
  };

  if (checkingAuth) {
    return (
      <div className="admin-page">
        <div className="admin-login-wrapper">
          <p className="admin-subtitle">Checking session...</p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="admin-page">
        <div className="admin-container admin-login-wrapper">
          <div className="admin-card admin-login-card">
            <h1 className="admin-title" style={{ marginBottom: 6 }}>
              <FaLock className="purple" style={{ marginRight: 8, fontSize: "1.3rem" }} />
              Admin Login
            </h1>
            <p className="admin-section-desc">
              Sign in with your email and password to manage your live resume,
              resume history, and LinkedIn URL.
            </p>

            {!authConfigured && (
              <div className="admin-alert admin-alert-warning">
                Authentication environment variables are not set yet. Configure{" "}
                <span className="admin-code">ADMIN_EMAIL</span>,{" "}
                <span className="admin-code">ADMIN_PASSWORD</span> (or{" "}
                <span className="admin-code">ADMIN_PASSWORD_HASH</span>), and{" "}
                <span className="admin-code">AUTH_SECRET</span> in Vercel.
              </div>
            )}

            {loginError && (
              <div className="admin-alert admin-alert-error">{loginError}</div>
            )}

            <form onSubmit={handleLogin}>
              <div className="admin-form-group">
                <label className="admin-label" htmlFor="admin-email">
                  Email Address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  className="admin-input"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label" htmlFor="admin-password">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  className="admin-input"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                />
              </div>

              <button
                type="submit"
                className="admin-btn-primary"
                style={{ width: "100%", marginTop: 6 }}
                disabled={loginLoading || !authConfigured}
              >
                {loginLoading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <div style={{ textAlign: "center" }}>
              <Link to="/" className="admin-back-link">
                <FaArrowLeft /> Back to Portfolio
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-container">
        <header className="admin-header">
          <div style={{ textAlign: "left" }}>
            <h1 className="admin-title">Portfolio Admin Dashboard</h1>
            <p className="admin-subtitle">Signed in as {adminEmail}</p>
          </div>
          <div className="admin-btn-group">
            <Link to="/" className="admin-btn-secondary">
              <FaArrowLeft /> View Portfolio
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="admin-btn-secondary"
            >
              <FaSignOutAlt /> Logout
            </button>
          </div>
        </header>

        {!storageConfigured && (
          <div className="admin-alert admin-alert-warning">
            GitHub storage is not connected yet. Add{" "}
            <span className="admin-code">GITHUB_TOKEN</span> (with Contents
            read/write access) in your Vercel Environment Variables to store
            config and resumes in{" "}
            <span className="admin-code">portfolio-data/</span> on{" "}
            <span className="admin-code">main</span>.
          </div>
        )}

        {feedback.message && (
          <div
            className={`admin-alert ${
              feedback.type === "error"
                ? "admin-alert-error"
                : "admin-alert-success"
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* LinkedIn URL Card */}
        <section className="admin-card">
          <h2 className="admin-section-title">
            <FaLinkedinIn className="purple" /> LinkedIn URL
          </h2>
          <p className="admin-section-desc">
            Updating this URL immediately updates every LinkedIn link across
            your portfolio.
          </p>

          <form onSubmit={handleSaveLinkedin}>
            <div className="admin-form-group">
              <label className="admin-label" htmlFor="linkedin-url-input">
                LinkedIn Profile URL
              </label>
              <input
                id="linkedin-url-input"
                type="url"
                className="admin-input"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://www.linkedin.com/in/your-profile/"
                required
              />
            </div>

            <div className="admin-btn-group">
              <button
                type="submit"
                className="admin-btn-primary"
                disabled={savingLinkedin || !storageConfigured}
              >
                {savingLinkedin ? "Saving..." : "Update LinkedIn URL"}
              </button>
            </div>
          </form>

          {savedLinkedinUrl && (
            <div className="admin-current-link">
              Currently live:{" "}
              <a
                href={savedLinkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {savedLinkedinUrl}
              </a>
            </div>
          )}
        </section>

        {/* Upload Resume Card */}
        <section className="admin-card">
          <h2 className="admin-section-title">
            <FaUpload className="purple" /> Upload New Resume
          </h2>
          <p className="admin-section-desc">
            Upload a PDF resume (max 4 MB). It will be saved to history and
            immediately set as the active resume downloaded everywhere on your
            portfolio.
          </p>

          <form onSubmit={handleUploadResume}>
            <div className="admin-form-group">
              <label className="admin-label" htmlFor="resume-file-input">
                Select Resume PDF
              </label>
              <input
                ref={fileInputRef}
                id="resume-file-input"
                type="file"
                accept="application/pdf,.pdf"
                className="admin-input admin-input-file"
                onChange={handleFileChange}
              />
              {selectedFile && (
                <div className="admin-file-meta">
                  Selected: <strong>{selectedFile.name}</strong> (
                  {formatBytes(selectedFile.size)})
                </div>
              )}
            </div>

            <button
              type="submit"
              className="admin-btn-primary"
              disabled={uploadingResume || !selectedFile || !storageConfigured}
            >
              <FaUpload />
              {uploadingResume ? "Uploading..." : "Upload & Set Live"}
            </button>
          </form>
        </section>

        {/* Resume History Card */}
        <section className="admin-card">
          <h2 className="admin-section-title">
            <FaHistory className="purple" /> Resume History ({resumeHistory.length})
          </h2>
          <p className="admin-section-desc">
            All uploaded resumes till now. Download any version, switch an older
            version back to live, or delete unused files.
          </p>

          {resumeHistory.length === 0 ? (
            <div className="admin-empty">
              No resumes uploaded yet via the dashboard. Your portfolio is
              currently serving the default bundled resume PDF.
            </div>
          ) : (
            <div className="admin-history-list">
              {resumeHistory.map((item) => {
                const isActive = item.id === activeResumeId;
                const isBusy = busyResumeId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`admin-history-item ${isActive ? "is-active" : ""}`}
                  >
                    <div className="admin-history-info">
                      <div className="admin-history-name">
                        <FaFilePdf className="purple" />
                        <span>{item.filename}</span>
                        {isActive && (
                          <span className="admin-badge-live">Live</span>
                        )}
                      </div>
                      <div className="admin-history-meta">
                        Uploaded {formatDate(item.uploadedAt)} &bull;{" "}
                        {formatBytes(item.size)}
                      </div>
                    </div>

                    <div className="admin-btn-group">
                      <a
                        href={`/api/admin/resume?id=${encodeURIComponent(
                          item.id
                        )}`}
                        className="admin-btn-secondary"
                      >
                        <FaDownload /> Download
                      </a>

                      {!isActive && (
                        <button
                          type="button"
                          className="admin-btn-secondary"
                          disabled={isBusy}
                          onClick={() => handleActivateResume(item)}
                        >
                          <FaCheckCircle /> Set Live
                        </button>
                      )}

                      <button
                        type="button"
                        className="admin-btn-danger"
                        disabled={isBusy}
                        onClick={() => handleDeleteResume(item)}
                      >
                        <FaTrash /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Projects Manager Card */}
        <ProjectsManager
          projects={projects}
          storageConfigured={storageConfigured}
          onSettingsUpdated={handleProjectsSettingsUpdated}
          onAuthExpired={() => setAuthenticated(false)}
          showFeedback={showFeedback}
        />
      </div>
    </div>
  );
}

export default AdminDashboard;

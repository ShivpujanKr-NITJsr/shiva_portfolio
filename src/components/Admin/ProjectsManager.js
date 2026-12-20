import React, { useEffect, useRef, useState } from "react";
import {
  FaArrowDown,
  FaArrowUp,
  FaEdit,
  FaEye,
  FaEyeSlash,
  FaGooglePlay,
  FaImage,
  FaPlus,
  FaProjectDiagram,
  FaSave,
  FaTimes,
  FaTrash,
  FaUpload,
  FaVideo,
} from "react-icons/fa";
import { BsGithub } from "react-icons/bs";
import { SiNpm } from "react-icons/si";
import { CgWebsite } from "react-icons/cg";
import {
  BUNDLED_IMAGE_OPTIONS,
  BUNDLED_PROJECT_IMAGES,
  LINK_TYPE_OPTIONS,
  getVideoEmbedInfo,
  resolveProjectImageSrc,
  resolveProjectVideoSrc,
} from "../../data/defaultProjects";

const MAX_MEDIA_BYTES = 4 * 1024 * 1024; // 4 MB

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function createEmptyLink(type = "github") {
  const option = LINK_TYPE_OPTIONS.find((o) => o.value === type);
  return {
    type,
    label: option ? option.defaultText : "View Link",
    url: "",
  };
}

function createEmptyForm() {
  return {
    id: null,
    title: "",
    description: "",
    mediaMode: "upload", // "upload" | "url" | "bundled" | "video-upload" | "video-url" | "none"
    imageKey: "",
    imagePath: "",
    imageSha: "",
    imageUrl: "",
    videoPath: "",
    videoSha: "",
    videoUrl: "",
    videoPlayMode: "loop", // "loop" | "click"
    visible: true,
    position: "top",
    links: [createEmptyLink("github")],
  };
}

function renderSmallLinkIcon(type) {
  switch (type) {
    case "github":
      return <BsGithub />;
    case "npm":
      return <SiNpm />;
    case "playstore":
      return <FaGooglePlay />;
    case "demo":
      return <CgWebsite />;
    case "live":
    case "custom":
    default:
      return null;
  }
}

function ProjectsManager({
  projects = [],
  storageConfigured,
  onSettingsUpdated,
  onAuthExpired,
  showFeedback,
}) {
  const formRef = useRef(null);
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const imagePreviewRef = useRef("");
  const videoPreviewRef = useRef("");

  const [orderedProjects, setOrderedProjects] = useState(projects);
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(createEmptyForm());
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState("");
  const [mediaError, setMediaError] = useState("");
  const [savingProject, setSavingProject] = useState(false);
  const [busyProjectId, setBusyProjectId] = useState(null);

  useEffect(() => {
    setOrderedProjects(projects);
    setOrderDirty(false);
  }, [projects]);

  useEffect(() => {
    imagePreviewRef.current = imagePreview;
  }, [imagePreview]);

  useEffect(() => {
    videoPreviewRef.current = videoPreview;
  }, [videoPreview]);

  // Only revoke blob URLs when component unmounts (not on every preview state update).
  useEffect(() => {
    return () => {
      if (imagePreviewRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreviewRef.current);
      }
      if (videoPreviewRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(videoPreviewRef.current);
      }
    };
  }, []);

  const clearPreviews = () => {
    if (imagePreviewRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreviewRef.current);
    }
    if (videoPreviewRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(videoPreviewRef.current);
    }
    setImagePreview("");
    setVideoPreview("");
    setImageFile(null);
    setVideoFile(null);
    setMediaError("");
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (videoInputRef.current) videoInputRef.current.value = "";
  };

  const resetForm = () => {
    clearPreviews();
    setForm(createEmptyForm());
    setFormOpen(false);
  };

  const openAddForm = () => {
    clearPreviews();
    setForm(createEmptyForm());
    setFormOpen(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const openEditForm = (project) => {
    clearPreviews();

    let mediaMode = "none";
    if (project.mediaType === "video") {
      if (project.videoPath) mediaMode = "video-upload";
      else if (project.videoUrl) mediaMode = "video-url";
    } else {
      if (project.imagePath) mediaMode = "upload";
      else if (project.imageUrl) mediaMode = "url";
      else if (project.imageKey) mediaMode = "bundled";
    }

    setImagePreview(resolveProjectImageSrc(project));
    setVideoPreview(resolveProjectVideoSrc(project));
    setForm({
      id: project.id,
      title: project.title || "",
      description: project.description || "",
      mediaMode,
      imageKey: project.imageKey || "",
      imagePath: project.imagePath || "",
      imageSha: project.imageSha || "",
      imageUrl: project.imageUrl || "",
      videoPath: project.videoPath || "",
      videoSha: project.videoSha || "",
      videoUrl: project.videoUrl || "",
      videoPlayMode: project.videoPlayMode === "click" ? "click" : "loop",
      visible: project.visible !== false,
      position: "top",
      links:
        Array.isArray(project.links) && project.links.length > 0
          ? project.links.map((l) => ({
              type: l.type || "custom",
              label: l.label || "",
              url: l.url || "",
            }))
          : [],
    });
    setFormOpen(true);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const handleImageFileSelect = (e) => {
    const file = e.target.files?.[0];
    setMediaError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      const msg =
        "Please select a valid image file (PNG, JPG, GIF, or WebP).";
      setMediaError(msg);
      showFeedback("error", msg);
      e.target.value = "";
      return;
    }
    if (file.size > MAX_MEDIA_BYTES) {
      const msg = `Selected image is ${formatFileSize(
        file.size
      )}. Direct upload limit on Vercel is 4 MB — compress it or use "Image URL".`;
      setMediaError(msg);
      showFeedback("error", msg);
      e.target.value = "";
      return;
    }
    if (imagePreviewRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreviewRef.current);
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleVideoFileSelect = (e) => {
    const file = e.target.files?.[0];
    setMediaError("");
    if (!file) return;
    const isVideoType =
      file.type === "video/mp4" ||
      file.type === "video/webm" ||
      file.type === "video/quicktime" ||
      /\.(mp4|webm|mov)$/i.test(file.name);
    if (!isVideoType) {
      const msg = `Unsupported file "${file.name}". Please select an MP4, WebM, or MOV video file.`;
      setMediaError(msg);
      showFeedback("error", msg);
      e.target.value = "";
      return;
    }
    if (file.size > MAX_MEDIA_BYTES) {
      const msg = `Selected video "${file.name}" is ${formatFileSize(
        file.size
      )}, which exceeds Vercel's 4 MB direct upload limit. Please compress it under 4 MB OR switch to "Video URL" (YouTube, Vimeo, Cloudinary, or direct .mp4 link) — no size limit there!`;
      setMediaError(msg);
      showFeedback("error", msg);
      e.target.value = "";
      return;
    }
    if (videoPreviewRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(videoPreviewRef.current);
    }
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const handleLinkChange = (idx, field, value) => {
    setForm((prev) => {
      const nextLinks = [...prev.links];
      const current = { ...nextLinks[idx], [field]: value };
      if (field === "type") {
        const prevDefault =
          LINK_TYPE_OPTIONS.find((o) => o.value === nextLinks[idx].type)
            ?.defaultText || "";
        const nextDefault =
          LINK_TYPE_OPTIONS.find((o) => o.value === value)?.defaultText || "";
        if (!current.label || current.label === prevDefault) {
          current.label = nextDefault;
        }
      }
      nextLinks[idx] = current;
      return { ...prev, links: nextLinks };
    });
  };

  const handleAddLinkRow = () => {
    setForm((prev) => ({
      ...prev,
      links: [...prev.links, createEmptyLink("live")],
    }));
  };

  const handleRemoveLinkRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      links: prev.links.filter((_, i) => i !== idx),
    }));
  };

  const readResponseJson = async (res) => {
    const text = await res.text();
    try {
      return text ? JSON.parse(text) : {};
    } catch (_err) {
      return {
        error:
          res.status === 413
            ? "File is too large for Vercel's 4.5 MB limit. Compress it under 4 MB or use a Video/Image URL."
            : text.slice(0, 180) || `Server error (${res.status})`,
      };
    }
  };

  const handleSaveProject = async (e) => {
    e.preventDefault();
    showFeedback("", "");
    setMediaError("");
    setSavingProject(true);
    try {
      let finalMediaType = "image";
      let finalImageKey = "";
      let finalImagePath = "";
      let finalImageSha = "";
      let finalImageUrl = "";
      let finalVideoPath = "";
      let finalVideoSha = "";
      let finalVideoUrl = "";

      if (form.mediaMode === "upload") {
        if (imageFile) {
          const uploadRes = await fetch("/api/admin/project-media?kind=image", {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": imageFile.type || "application/octet-stream",
              "X-Filename": encodeURIComponent(imageFile.name),
            },
            body: imageFile,
          });
          if (uploadRes.status === 401) {
            onAuthExpired();
            return;
          }
          const uploadData = await readResponseJson(uploadRes);
          if (!uploadRes.ok) {
            const msg = uploadData.error || "Failed to upload project image.";
            setMediaError(msg);
            showFeedback("error", msg);
            return;
          }
          finalImagePath = uploadData.imagePath;
          finalImageSha = uploadData.imageSha || "";
        } else if (form.imagePath) {
          finalImagePath = form.imagePath;
          finalImageSha = form.imageSha || "";
        }
      } else if (form.mediaMode === "url") {
        finalImageUrl = form.imageUrl.trim();
      } else if (form.mediaMode === "bundled") {
        finalImageKey = form.imageKey;
      } else if (form.mediaMode === "video-upload") {
        finalMediaType = "video";
        if (videoFile) {
          const uploadRes = await fetch("/api/admin/project-media?kind=video", {
            method: "POST",
            credentials: "same-origin",
            headers: {
              "Content-Type": videoFile.type || "video/mp4",
              "X-Filename": encodeURIComponent(videoFile.name),
            },
            body: videoFile,
          });
          if (uploadRes.status === 401) {
            onAuthExpired();
            return;
          }
          const uploadData = await readResponseJson(uploadRes);
          if (!uploadRes.ok) {
            const msg = uploadData.error || "Failed to upload project video.";
            setMediaError(msg);
            showFeedback("error", msg);
            return;
          }
          finalVideoPath = uploadData.videoPath;
          finalVideoSha = uploadData.videoSha || "";
        } else if (form.videoPath) {
          finalVideoPath = form.videoPath;
          finalVideoSha = form.videoSha || "";
        }
      } else if (form.mediaMode === "video-url") {
        finalMediaType = "video";
        finalVideoUrl = form.videoUrl.trim();
      }

      const payload = {
        ...(form.id ? { id: form.id } : { position: form.position }),
        title: form.title.trim(),
        description: form.description.trim(),
        mediaType: finalMediaType,
        imageKey: finalImageKey,
        imagePath: finalImagePath,
        imageSha: finalImageSha,
        imageUrl: finalImageUrl,
        videoPath: finalVideoPath,
        videoSha: finalVideoSha,
        videoUrl: finalVideoUrl,
        videoPlayMode: form.videoPlayMode,
        visible: Boolean(form.visible),
        links: form.links
          .filter((l) => String(l.url || "").trim() !== "")
          .map((l) => ({
            type: l.type,
            label: String(l.label || "").trim(),
            url: String(l.url || "").trim(),
          })),
      };

      const res = await fetch("/api/admin/projects", {
        method: form.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showFeedback("error", data.error || "Failed to save project.");
        return;
      }

      await onSettingsUpdated(data);
      showFeedback(
        "success",
        form.id
          ? `Project "${payload.title}" updated!`
          : `Project "${payload.title}" added!`
      );
      resetForm();
    } catch (_err) {
      showFeedback("error", "Network error while saving project.");
    } finally {
      setSavingProject(false);
    }
  };

  const handleMove = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderedProjects.length) return;
    const next = [...orderedProjects];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    setOrderedProjects(next);
    setOrderDirty(true);
  };

  const handleSaveOrder = async () => {
    showFeedback("", "");
    setSavingOrder(true);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          orderedIds: orderedProjects.map((p) => p.id),
        }),
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showFeedback("error", data.error || "Failed to save project order.");
        return;
      }
      await onSettingsUpdated(data);
      setOrderDirty(false);
      showFeedback("success", "Project display order saved and updated live!");
    } catch (_err) {
      showFeedback("error", "Network error while saving project order.");
    } finally {
      setSavingOrder(false);
    }
  };

  const handleToggleVisibility = async (project) => {
    showFeedback("", "");
    setBusyProjectId(project.id);
    try {
      const res = await fetch("/api/admin/projects", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          id: project.id,
          visible: project.visible === false,
        }),
      });
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showFeedback("error", data.error || "Failed to update visibility.");
        return;
      }
      await onSettingsUpdated(data);
      showFeedback(
        "success",
        project.visible === false
          ? `"${project.title}" is now LIVE on your portfolio!`
          : `"${project.title}" moved to hidden history.`
      );
    } catch (_err) {
      showFeedback("error", "Network error while updating visibility.");
    } finally {
      setBusyProjectId(null);
    }
  };

  const handleDeleteProject = async (project) => {
    const confirmed = window.confirm(
      `Permanently delete project "${project.title}"?${
        project.imagePath || project.videoPath
          ? "\n\nIts uploaded media file will also be deleted from portfolio-data/projects/."
          : ""
      }`
    );
    if (!confirmed) return;

    showFeedback("", "");
    setBusyProjectId(project.id);
    try {
      const res = await fetch(
        `/api/admin/projects?id=${encodeURIComponent(project.id)}`,
        {
          method: "DELETE",
          credentials: "same-origin",
        }
      );
      if (res.status === 401) {
        onAuthExpired();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showFeedback("error", data.error || "Failed to delete project.");
        return;
      }
      await onSettingsUpdated(data);
      if (form.id === project.id) {
        resetForm();
      }
      showFeedback("success", `"${project.title}" deleted permanently.`);
    } catch (_err) {
      showFeedback("error", "Network error while deleting project.");
    } finally {
      setBusyProjectId(null);
    }
  };

  const isVideoMode =
    form.mediaMode === "video-upload" || form.mediaMode === "video-url";
  const currentBundledPreview =
    form.mediaMode === "bundled" && form.imageKey
      ? BUNDLED_PROJECT_IMAGES[form.imageKey]
      : "";
  const effectiveImagePreview =
    form.mediaMode === "url"
      ? form.imageUrl
      : form.mediaMode === "bundled"
      ? currentBundledPreview
      : form.mediaMode === "upload"
      ? imagePreview
      : "";
  const effectiveVideoPreview =
    form.mediaMode === "video-url"
      ? form.videoUrl
      : form.mediaMode === "video-upload"
      ? videoPreview
      : "";
  const effectiveVideoEmbed = effectiveVideoPreview
    ? getVideoEmbedInfo(effectiveVideoPreview)
    : null;

  return (
    <section className="admin-card">
      <div className="admin-projects-header">
        <div>
          <h2 className="admin-section-title">
            <FaProjectDiagram className="purple" /> Projects Manager ({orderedProjects.length})
          </h2>
          <p className="admin-section-desc" style={{ marginBottom: 0 }}>
            All portfolio projects in display order (#1 shows first). Add, edit,
            toggle Live/Hidden, attach multiple links (GitHub, Live, npm, Play
            Store, Demo, Custom), or reorder them anytime.
          </p>
        </div>

        <div className="admin-btn-group">
          {orderDirty && (
            <button
              type="button"
              className="admin-btn-primary"
              disabled={savingOrder || !storageConfigured}
              onClick={handleSaveOrder}
            >
              <FaSave /> {savingOrder ? "Saving Order..." : "Save Order"}
            </button>
          )}
          <button
            type="button"
            className="admin-btn-primary"
            disabled={!storageConfigured}
            onClick={openAddForm}
          >
            <FaPlus /> Add Project
          </button>
        </div>
      </div>

      {orderDirty && (
        <div className="admin-alert admin-alert-warning" style={{ marginTop: 16 }}>
          You rearranged project order. Click <strong>Save Order</strong> to
          apply it to your live portfolio.
        </div>
      )}

      {formOpen && (
        <form
          ref={formRef}
          className="admin-project-form"
          onSubmit={handleSaveProject}
        >
          <div className="admin-project-form-head">
            <h3>{form.id ? "Edit Project" : "Add New Project"}</h3>
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={resetForm}
            >
              <FaTimes /> Cancel
            </button>
          </div>

          <div className="admin-form-group">
            <label className="admin-label" htmlFor="project-title">
              Project Title *
            </label>
            <input
              id="project-title"
              type="text"
              className="admin-input"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Yojan Vite Plugin"
              required
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label" htmlFor="project-desc">
              Description *
            </label>
            <textarea
              id="project-desc"
              rows={4}
              className="admin-input admin-textarea"
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Describe what the project does, tech stack, and highlights..."
              required
            />
          </div>

          {/* Media Selection (Image or Video) */}
          <div className="admin-form-group">
            <label className="admin-label">
              {isVideoMode ? (
                <FaVideo style={{ marginRight: 6 }} />
              ) : (
                <FaImage style={{ marginRight: 6 }} />
              )}
              Project Media (Image or Video)
            </label>
            <div className="admin-radio-row">
              {[
                { id: "upload", label: "Upload Image" },
                { id: "url", label: "Image URL" },
                { id: "bundled", label: "Built-in Image" },
                { id: "video-upload", label: "Upload Video" },
                { id: "video-url", label: "Video URL" },
                { id: "none", label: "No Media" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`admin-tab-btn ${
                    form.mediaMode === opt.id ? "is-selected" : ""
                  }`}
                  onClick={() => {
                    setMediaError("");
                    setForm((p) => ({ ...p, mediaMode: opt.id }));
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {form.mediaMode === "upload" && (
              <div style={{ marginTop: 10 }}>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="admin-input admin-input-file"
                  onChange={handleImageFileSelect}
                />
                {imageFile && (
                  <div className="admin-alert admin-alert-success" style={{ marginTop: 10, marginBottom: 0 }}>
                    <FaUpload style={{ marginRight: 6 }} />
                    Image selected: <strong>{imageFile.name}</strong> (
                    {formatFileSize(imageFile.size)}). Click{" "}
                    <strong>{form.id ? "Save Changes" : "Add Project"}</strong>{" "}
                    below to upload and save it live!
                  </div>
                )}
                {!imageFile && form.imagePath && (
                  <div className="admin-file-meta">
                    Keeping existing uploaded image: {form.imagePath}
                  </div>
                )}
              </div>
            )}

            {form.mediaMode === "url" && (
              <input
                type="url"
                className="admin-input"
                style={{ marginTop: 10 }}
                value={form.imageUrl}
                onChange={(e) =>
                  setForm((p) => ({ ...p, imageUrl: e.target.value }))
                }
                placeholder="https://example.com/screenshot.png"
              />
            )}

            {form.mediaMode === "bundled" && (
              <select
                className="admin-input"
                style={{ marginTop: 10 }}
                value={form.imageKey}
                onChange={(e) =>
                  setForm((p) => ({ ...p, imageKey: e.target.value }))
                }
              >
                <option value="">-- Select a built-in image --</option>
                {BUNDLED_IMAGE_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}

            {form.mediaMode === "video-upload" && (
              <div style={{ marginTop: 10 }}>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                  className="admin-input admin-input-file"
                  onChange={handleVideoFileSelect}
                />
                <div className="admin-subtitle" style={{ textAlign: "left", marginTop: 6 }}>
                  Supports MP4, WebM, or MOV up to 4 MB. For larger videos, use{" "}
                  <strong>Video URL</strong> (direct MP4/WebM link, YouTube, or Vimeo).
                </div>
                {videoFile && (
                  <div className="admin-alert admin-alert-success" style={{ marginTop: 10, marginBottom: 0 }}>
                    <FaUpload style={{ marginRight: 6 }} />
                    Video selected: <strong>{videoFile.name}</strong> (
                    {formatFileSize(videoFile.size)}). Click{" "}
                    <strong>{form.id ? "Save Changes" : "Add Project"}</strong>{" "}
                    below to upload and save it live!
                  </div>
                )}
                {!videoFile && form.videoPath && (
                  <div className="admin-file-meta">
                    Keeping existing uploaded video: {form.videoPath}
                  </div>
                )}
              </div>
            )}

            {mediaError && (
              <div
                className="admin-alert admin-alert-error"
                style={{ marginTop: 10, marginBottom: 0 }}
              >
                {mediaError}
              </div>
            )}

            {form.mediaMode === "video-url" && (
              <input
                type="url"
                className="admin-input"
                style={{ marginTop: 10 }}
                value={form.videoUrl}
                onChange={(e) =>
                  setForm((p) => ({ ...p, videoUrl: e.target.value }))
                }
                placeholder="https://... (direct .mp4/.webm, YouTube, or Vimeo URL)"
              />
            )}

            {/* Video Playback Behavior — ONLY shown for videos */}
            {isVideoMode && (
              <div className="admin-video-mode-box">
                <label className="admin-label" style={{ marginBottom: 8 }}>
                  Video Playback Style (video only)
                </label>
                <div className="admin-radio-row">
                  <button
                    type="button"
                    className={`admin-tab-btn ${
                      form.videoPlayMode === "loop" ? "is-selected" : ""
                    }`}
                    onClick={() =>
                      setForm((p) => ({ ...p, videoPlayMode: "loop" }))
                    }
                  >
                    Run in Loop (Muted Autoplay)
                  </button>
                  <button
                    type="button"
                    className={`admin-tab-btn ${
                      form.videoPlayMode === "click" ? "is-selected" : ""
                    }`}
                    onClick={() =>
                      setForm((p) => ({ ...p, videoPlayMode: "click" }))
                    }
                  >
                    Watch on Click (Play Overlay + Controls)
                  </button>
                </div>
              </div>
            )}

            {!isVideoMode && effectiveImagePreview && (
              <div className="admin-img-preview">
                <img src={effectiveImagePreview} alt="Project preview" />
              </div>
            )}

            {isVideoMode && effectiveVideoPreview && (
              <div className="admin-img-preview">
                {effectiveVideoEmbed ? (
                  effectiveVideoEmbed.thumbUrl ? (
                    <img
                      src={effectiveVideoEmbed.thumbUrl}
                      alt="Video thumbnail preview"
                    />
                  ) : (
                    <div className="admin-empty" style={{ padding: 14 }}>
                      Video URL ready: {effectiveVideoEmbed.provider}
                    </div>
                  )
                ) : (
                  <video
                    key={effectiveVideoPreview}
                    src={effectiveVideoPreview}
                    muted={form.videoPlayMode === "loop"}
                    loop={form.videoPlayMode === "loop"}
                    autoPlay={form.videoPlayMode === "loop"}
                    controls={form.videoPlayMode === "click"}
                    playsInline
                    style={{ width: "100%", display: "block", maxHeight: 160 }}
                  />
                )}
              </div>
            )}
          </div>

          {/* Links Section */}
          <div className="admin-form-group">
            <div className="admin-links-head">
              <label className="admin-label" style={{ marginBottom: 0 }}>
                Project Links (choose icon style per link)
              </label>
              <button
                type="button"
                className="admin-btn-secondary"
                onClick={handleAddLinkRow}
              >
                <FaPlus /> Add Link
              </button>
            </div>

            {form.links.length === 0 ? (
              <p className="admin-subtitle" style={{ textAlign: "left" }}>
                No links added yet. Click &ldquo;Add Link&rdquo; to add GitHub,
                Live, npm, Play Store, Demo, or custom links.
              </p>
            ) : (
              <div className="admin-link-rows">
                {form.links.map((link, idx) => (
                  <div key={idx} className="admin-link-row">
                    <select
                      className="admin-input admin-link-type"
                      value={link.type}
                      onChange={(e) =>
                        handleLinkChange(idx, "type", e.target.value)
                      }
                    >
                      {LINK_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      className="admin-input admin-link-label"
                      value={link.label}
                      onChange={(e) =>
                        handleLinkChange(idx, "label", e.target.value)
                      }
                      placeholder="Button text"
                    />

                    <input
                      type="url"
                      className="admin-input admin-link-url"
                      value={link.url}
                      onChange={(e) =>
                        handleLinkChange(idx, "url", e.target.value)
                      }
                      placeholder="https://..."
                    />

                    <button
                      type="button"
                      className="admin-btn-danger"
                      title="Remove link"
                      onClick={() => handleRemoveLinkRow(idx)}
                    >
                      <FaTrash />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="admin-form-options">
            <label className="admin-checkbox-label">
              <input
                type="checkbox"
                checked={form.visible}
                onChange={(e) =>
                  setForm((p) => ({ ...p, visible: e.target.checked }))
                }
              />
              Show live on portfolio (uncheck to keep only in admin history)
            </label>

            {!form.id && (
              <select
                className="admin-input"
                style={{ maxWidth: 200 }}
                value={form.position}
                onChange={(e) =>
                  setForm((p) => ({ ...p, position: e.target.value }))
                }
              >
                <option value="top">Insert at Top (#1)</option>
                <option value="bottom">Insert at Bottom</option>
              </select>
            )}
          </div>

          <div className="admin-btn-group" style={{ marginTop: 18 }}>
            <button
              type="submit"
              className="admin-btn-primary"
              disabled={savingProject || !storageConfigured}
            >
              <FaSave />{" "}
              {savingProject
                ? "Saving..."
                : form.id
                ? "Save Changes"
                : "Add Project"}
            </button>
            <button
              type="button"
              className="admin-btn-secondary"
              onClick={resetForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Projects History & Order List */}
      <div className="admin-history-list" style={{ marginTop: 20 }}>
        {orderedProjects.length === 0 ? (
          <div className="admin-empty">
            No projects in history yet. Click &ldquo;Add Project&rdquo; above to
            add one.
          </div>
        ) : (
          orderedProjects.map((project, index) => {
            const isVideo =
              project.mediaType === "video" &&
              Boolean(project.videoPath || project.videoUrl);
            const videoSrc = isVideo ? resolveProjectVideoSrc(project) : "";
            const videoEmbed = isVideo ? getVideoEmbedInfo(videoSrc) : null;
            const thumb = resolveProjectImageSrc(project);
            const isVisible = project.visible !== false;
            const isBusy = busyProjectId === project.id;
            return (
              <div
                key={project.id}
                className={`admin-history-item admin-project-item ${
                  isVisible ? "is-active" : "is-hidden"
                }`}
              >
                <div className="admin-order-controls">
                  <span className="admin-order-badge">#{index + 1}</span>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    title="Move up"
                    disabled={index === 0}
                    onClick={() => handleMove(index, -1)}
                  >
                    <FaArrowUp />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    title="Move down"
                    disabled={index === orderedProjects.length - 1}
                    onClick={() => handleMove(index, 1)}
                  >
                    <FaArrowDown />
                  </button>
                </div>

                {isVideo ? (
                  videoEmbed?.thumbUrl ? (
                    <img
                      src={videoEmbed.thumbUrl}
                      alt={project.title}
                      className="admin-project-thumb"
                    />
                  ) : (
                    <div className="admin-project-thumb admin-project-thumb-empty">
                      <FaVideo />
                    </div>
                  )
                ) : thumb ? (
                  <img
                    src={thumb}
                    alt={project.title}
                    className="admin-project-thumb"
                  />
                ) : (
                  <div className="admin-project-thumb admin-project-thumb-empty">
                    <FaImage />
                  </div>
                )}

                <div className="admin-history-info">
                  <div className="admin-history-name">
                    <span>{project.title}</span>
                    <span
                      className={
                        isVisible ? "admin-badge-live" : "admin-badge-hidden"
                      }
                    >
                      {isVisible ? "Live" : "Hidden"}
                    </span>
                    {isVideo && (
                      <span className="admin-badge-video">
                        <FaVideo />{" "}
                        {project.videoPlayMode === "click"
                          ? "Video • Click"
                          : "Video • Loop"}
                      </span>
                    )}
                  </div>
                  <div className="admin-project-desc-preview">
                    {project.description}
                  </div>
                  {Array.isArray(project.links) && project.links.length > 0 && (
                    <div className="admin-project-link-pills">
                      {project.links.map((link, idx) => {
                        const icon = renderSmallLinkIcon(link.type);
                        return (
                          <a
                            key={`${link.type}-${idx}`}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="admin-link-pill"
                          >
                            {icon}
                            <span>{link.label || link.type}</span>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="admin-btn-group">
                  <button
                    type="button"
                    className="admin-btn-secondary"
                    disabled={isBusy || !storageConfigured}
                    onClick={() => handleToggleVisibility(project)}
                  >
                    {isVisible ? <FaEyeSlash /> : <FaEye />}{" "}
                    {isVisible ? "Hide" : "Show Live"}
                  </button>

                  <button
                    type="button"
                    className="admin-btn-secondary"
                    disabled={isBusy || !storageConfigured}
                    onClick={() => openEditForm(project)}
                  >
                    <FaEdit /> Edit
                  </button>

                  <button
                    type="button"
                    className="admin-btn-danger"
                    disabled={isBusy || !storageConfigured}
                    onClick={() => handleDeleteProject(project)}
                  >
                    <FaTrash /> Delete
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

export default ProjectsManager;

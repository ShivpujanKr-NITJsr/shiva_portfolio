import React, { useEffect, useState } from "react";
import Card from "react-bootstrap/Card";
import Button from "react-bootstrap/Button";
import { CgWebsite } from "react-icons/cg";
import { BsGithub } from "react-icons/bs";
import { SiNpm } from "react-icons/si";
import { FaGooglePlay, FaPlay, FaTimes } from "react-icons/fa";
import { getVideoEmbedInfo } from "../../data/defaultProjects";

function renderLinkIcon(type) {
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

function getDefaultLabel(type) {
  switch (type) {
    case "github":
      return "GitHub";
    case "npm":
      return "npm";
    case "playstore":
      return "Play Store";
    case "demo":
      return "Demo";
    case "live":
      return "Live";
    default:
      return "View Link";
  }
}

function ProjectCards({
  mediaType = "image",
  imgPath,
  videoSrc,
  videoPlayMode = "loop",
  title,
  description,
  links = [],
}) {
  const [modalOpen, setModalOpen] = useState(false);

  const isVideo = mediaType === "video" && Boolean(videoSrc);
  const embedInfo = isVideo ? getVideoEmbedInfo(videoSrc) : null;

  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  const renderMedia = () => {
    // Plain image only (no click-to-watch overlay for images)
    if (!isVideo) {
      return imgPath ? (
        <Card.Img variant="top" src={imgPath} alt={title || "project-img"} />
      ) : (
        <div className="project-no-img">
          <span>{title || "Project"}</span>
        </div>
      );
    }

    // Video running in silent loop directly on the card
    if (videoPlayMode === "loop") {
      if (embedInfo) {
        return (
          <div className="project-media-wrapper">
            <iframe
              src={embedInfo.loopEmbedUrl}
              title={title || "project-video"}
              className="project-card-video-frame"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          </div>
        );
      }
      return (
        <div className="project-media-wrapper">
          <video
            src={videoSrc}
            className="project-card-video"
            autoPlay
            loop
            muted
            playsInline
          />
        </div>
      );
    }

    // Video watch-on-click mode (opens player modal when clicked)
    return (
      <button
        type="button"
        className="project-video-trigger"
        onClick={() => setModalOpen(true)}
        aria-label={`Watch video for ${title || "project"}`}
      >
        {embedInfo ? (
          embedInfo.thumbUrl ? (
            <img
              src={embedInfo.thumbUrl}
              alt={title || "project-video-preview"}
              className="project-card-video"
            />
          ) : (
            <div className="project-no-img">
              <span>{title || "Video"}</span>
            </div>
          )
        ) : (
          <video
            src={videoSrc}
            className="project-card-video"
            muted
            playsInline
            preload="metadata"
          />
        )}
        <span className="project-play-overlay">
          <span className="project-play-circle">
            <FaPlay />
          </span>
          <span className="project-play-label">Click to watch</span>
        </span>
      </button>
    );
  };

  return (
    <>
      <Card className="project-card-view">
        {renderMedia()}

        <Card.Body className="d-flex flex-column">
          <Card.Title>{title}</Card.Title>
          <Card.Text style={{ textAlign: "justify" }}>{description}</Card.Text>

          {links.length > 0 && (
            <div className="project-links-row">
              {links.map((link, idx) => {
                const icon = renderLinkIcon(link.type);
                return (
                  <Button
                    key={`${link.type}-${idx}-${link.url}`}
                    variant="primary"
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {icon && (
                      <>
                        {icon}
                        &nbsp;
                      </>
                    )}
                    {link.label || getDefaultLabel(link.type)}
                  </Button>
                );
              })}
            </div>
          )}
        </Card.Body>
      </Card>

      {isVideo && modalOpen && (
        <div
          className="project-video-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={title || "Project video"}
          onClick={() => setModalOpen(false)}
        >
          <div
            className="project-video-modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="project-video-modal-header">
              <span>{title}</span>
              <button
                type="button"
                className="project-video-modal-close"
                onClick={() => setModalOpen(false)}
                aria-label="Close video"
              >
                <FaTimes />
              </button>
            </div>
            <div className="project-video-modal-body">
              {embedInfo ? (
                <iframe
                  src={embedInfo.embedUrl}
                  title={title || "project-video"}
                  className="project-modal-iframe"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={videoSrc}
                  className="project-modal-video"
                  controls
                  autoPlay
                  playsInline
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ProjectCards;

import React from "react";
import { Container, Row, Col } from "react-bootstrap";
import ProjectCard from "./ProjectCards";
import Particle from "../Particle";
import { usePortfolioConfig } from "../../context/PortfolioConfigContext";
import {
  resolveProjectImageSrc,
  resolveProjectVideoSrc,
} from "../../data/defaultProjects";
import "./projects.css";

function Projects() {
  const { projects } = usePortfolioConfig();

  return (
    <Container fluid className="project-section">
      <Particle />
      <Container>
        <h1 className="project-heading" id="projects">
          My Works, <strong className="purple">Projects </strong>
        </h1>
        <p style={{ color: "white" }}>
          Here are a few projects I've worked on.
        </p>
        <Row style={{ justifyContent: "center", paddingBottom: "10px" }}>
          {(projects || []).map((project) => (
            <Col md={4} className="project-card" key={project.id}>
              <ProjectCard
                mediaType={project.mediaType || "image"}
                imgPath={resolveProjectImageSrc(project)}
                videoSrc={resolveProjectVideoSrc(project)}
                videoPlayMode={project.videoPlayMode || "loop"}
                title={project.title}
                description={project.description}
                links={project.links || []}
              />
            </Col>
          ))}
        </Row>
      </Container>
    </Container>
  );
}

export default Projects;

import React, { useState, useEffect } from "react";
import Navbar from "react-bootstrap/Navbar";
import Nav from "react-bootstrap/Nav";
import Container from "react-bootstrap/Container";
import { FaBriefcase, FaUser, FaCode, FaFileAlt, FaEnvelope } from 'react-icons/fa';

import { usePortfolioConfig } from "../../context/PortfolioConfigContext";
import Logo from "../SKLogo/logo";

import "./navbar.css"

// import "../../style.css"

function NavBar() {
  const [expand, setExpand] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { resumeUrl, resumeFilename } = usePortfolioConfig();

  const handleDownloadResume = () => {
    const link = document.createElement('a');
    link.href = resumeUrl;
    link.download = resumeFilename || 'resume.pdf';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const scrollToSection = (id) => {
    const section = document.getElementById(id);
    if (section) {
      section.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const scrollHandler = () => {
      setScrolled(window.scrollY > 100);
    };
    window.addEventListener('scroll', scrollHandler);
    return () => {
      window.removeEventListener('scroll', scrollHandler);
    };
  }, []);

  return (
    <Navbar
      expanded={expand}
      fixed="top"
      expand="md"
      className={scrolled ? "sticky" : "navbar"}
    >
      <Container >
      <Navbar.Brand className="d-flex" onClick={()=>scrollToSection('home')}>
          
          <Logo />
          {/* <img src={svgDataUrl} width={100} height={100}/> */}
        </Navbar.Brand>
        <Navbar.Toggle
          aria-controls="responsive-navbar-nav"
          onClick={() => setExpand(!expand)}
        >
          <span></span>
          <span></span>
          <span></span>
        </Navbar.Toggle>
        <Navbar.Collapse id="responsive-navbar-nav">
          <Nav className="ms-auto" defaultActiveKey="#home">
            <Nav.Link onClick={() => scrollToSection('about-myself')}>
              <FaUser style={{ marginBottom: "2px" }} /> About
            </Nav.Link>
            <Nav.Link onClick={() => scrollToSection('works-container')}>
              <FaBriefcase style={{ marginBottom: "2px" }} /> Work
            </Nav.Link>
            <Nav.Link onClick={() => scrollToSection('projects')}>
              <FaCode style={{ marginBottom: "2px" }} /> Projects
            </Nav.Link>
            <Nav.Link onClick={handleDownloadResume}>
              <FaFileAlt style={{ marginBottom: "2px" }} /> Resume
            </Nav.Link>
            <Nav.Link  onClick={() => scrollToSection('Contact-page')}>
              <FaEnvelope style={{ marginBottom: "2px" }} /> Contacts
            </Nav.Link>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default NavBar;

import React from "react";
import { Container, Row, Col } from "react-bootstrap";
import myImg from "../../Assets/avatar.svg";
import Tilt from "react-parallax-tilt";

const About = () => {
  return (
    <Container fluid className="home-about-section" id="about-myself" style={{height:"100vh",display:"flex",justifyContent:"center",alignItems:"center"}}>
      <Container>
        <Row className="align-items-center"> {/* Add class to vertically center content */}
          <Col md={8} className="home-about-description">
            <h1 style={{ fontSize: "2.6em" }}>
              About <span className="purple"> MYSELF </span> 
            </h1>
            <p className="home-about-body">
              I am a Software Engineer with experience in building scalable
              backend systems, full-stack applications, and distributed software
              solutions.
              <br />
              <br />
              My technical expertise spans{" "}
              <i>
                <b className="purple">
                  Golang, MERN Stack, Java, Spring Boot, and Hyperledger Fabric
                </b>
              </i>
              , along with NestJS, Next.js, TypeScript, React Native, AWS, and
              Android development.
              <br />
              <br />
              I enjoy solving complex engineering challenges, exploring system
              internals, and building reliable, maintainable, high-performance
              software.&nbsp;
              <i>
                <b className="purple">Your vision, my code—let's build something impactful!</b>
              </i>
            </p>
          </Col>
          <Col md={4} className="myAvtar">
            <div className="d-flex justify-content-center"> {/* Align image in center */}
              <Tilt>
                <img src={myImg} className="img-fluid" alt="avatar" />
              </Tilt>
            </div>
          </Col>
        </Row>
      </Container>
    </Container>
  );
}

export default About;

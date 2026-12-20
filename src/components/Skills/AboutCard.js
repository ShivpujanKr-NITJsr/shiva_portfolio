import React from "react";
import Card from "react-bootstrap/Card";
import { ImPointRight } from "react-icons/im";

function AboutCard() {
  return (
    <Card className="quote-card-view">
      <Card.Body>
        <blockquote className="blockquote mb-0">
          <p style={{ textAlign: "justify" }}>
            Hi Everyone, I am <span className="purple">Shivpujan Kumar </span>
            from <span className="purple"> Jharkhand, India.</span>
            <br />
            I am currently employed as an AI Engineer / Full Stack Developer at{" "}
            <span className="purple">AnventoLabs (Anvento IT Pvt. Ltd.)</span>.
            <br />
            Previously worked at <span className="purple">GBTech Service</span>{" "}
            building scalable web &amp; mobile applications in healthcare and
            enterprise compliance.
            <br />
            I have done B.Tech from <span className="purple">NIT Jamshedpur</span>.
            <br />
            My core stack spans <span className="purple">Golang</span>,{" "}
            <span className="purple">MERN Stack</span>,{" "}
            <span className="purple">Java &amp; Spring Boot</span>, and{" "}
            <span className="purple">Hyperledger Fabric</span>.
            <br />
            <br />
            Apart from coding, some other activities that I love to do!
          </p>
          <ul>
            <li className="about-activity">
            <ImPointRight /> Writing quotes,Shayari and Poems
            </li>
            <li className="about-activity">
              <ImPointRight /> Learning New Technology
            </li>
            <li className="about-activity">
              <ImPointRight /> Embrace the thrill of adventure and embark on unforgettable journeys.
            </li>
          </ul>

          <p style={{ color: "rgb(155 126 172)" }}>
            "Strive to build things that make a difference!"{" "}
          </p>
          <footer className="blockquote-footer">Shivpujan</footer>
        </blockquote>
      </Card.Body>
    </Card>
  );
}

export default AboutCard;

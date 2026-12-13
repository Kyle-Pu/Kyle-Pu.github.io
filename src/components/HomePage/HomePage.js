import React, { useRef } from 'react'
import "./HomePage.css"

const SOCIAL_LINKS = [
  { href: "https://github.com/kyle-pu", src: require("../../imgs/GitHub-Logo.png"), alt: "GitHub Icon" },
  { href: "https://linkedin.com/in/kyle-pu", src: require("../../imgs/linkedin-logo-512x512.png"), alt: "LinkedIn Icon" },
  { href: "https://twitter.com/SciencePu", src: require("../../imgs/Twitter social icons - circle - blue.png"), alt: "Twitter Icon" },
  { href: "https://scholar.google.com/citations?user=1nlDj9UAAAAJ&hl=en", src: require("../../imgs/63222-google-scholar-doctor-science-university-philosophy-computer.png"), alt: "Google Scholar Icon" },
]

// macOS Dock-style magnification
const MAX_SCALE = 1.7; // How big an icon gets directly under the cursor
const INFLUENCE_RANGE = 90; // How far (px) the magnification reaches

function  HomePage() {
  const iconRefs = useRef([]);

  const handleMouseMove = (event) => {
    iconRefs.current.forEach((anchor) => {
      if (!anchor) return;

      const img = anchor.querySelector(".IconLink");
      if (!img) return;

      const rect = anchor.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const distance = Math.abs(event.clientX - center);
      const influence = Math.max(0, 1 - distance / INFLUENCE_RANGE);
      const scale = 1 + (MAX_SCALE - 1) * influence;

      img.style.transform = `translateY(${(scale - 1) * -20}px) scale(${scale})`;
    });
  };

  const resetIcons = () => {
    iconRefs.current.forEach((anchor) => {
      const img = anchor && anchor.querySelector(".IconLink");
      if (img) img.style.transform = "translateY(0) scale(1)";
    });
  };

  return (
    <div className="Container HomePage">
      <div className="Picture">
        <img className="pfp" src={require("../../imgs/pfp_home.png")} alt="Kyle Pu"/>
        {/*<p className="EasterEgg">I Love Taking Pictures, But Not Selfies</p>*/}
        {/*<p className="EasterEgg">Selfie on a Balcony in NYC I Wish I Owned</p>*/}
      </div>
      <div className="Caption">
        <p>CS, Bioinformatics @ UCLA Alum</p>
        <div
          className="IconRow"
          onMouseMove={handleMouseMove}
          onMouseLeave={resetIcons}
        >
          {SOCIAL_LINKS.map((link, index) => (
            <a
              key={link.href}
              className="IconLinkAnchor"
              href={link.href}
              target="_blank"
              rel="noreferrer"
              ref={(el) => (iconRefs.current[index] = el)}
            >
              <img className="IconLink" src={link.src} alt={link.alt} />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

export default HomePage;

import Link from "next/link";
import { useEffect, useState } from "react";
import { LINKS, RESUME_URL } from "../config/links";
import { openContactEmail } from "../utils/contact";

function StrasbourgClock() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Paris",
      timeZoneName: "short",
    });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return <span suppressHydrationWarning>{time || " "}</span>;
}

export function Navbar({ isDarkMode, toggleDarkMode }) {
  return (
    <header className="topbar">
      <Link href="/" className="topbar-mark" aria-label="Rayane Tayache, home">
        R<span>T</span>
      </Link>
      <nav className="topbar-nav" aria-label="Primary">
        <Link href="/#research">Research</Link>
        <Link href="/#projects">Projects</Link>
        <Link href="/#contact">Contact</Link>
        <a href={RESUME_URL} target="_blank" rel="noreferrer">
          CV
        </a>
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleDarkMode}
          aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
          aria-pressed={isDarkMode}
        >
          <span aria-hidden="true">{isDarkMode ? "☼" : "☾"}</span>
        </button>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="wrap">
        <p className="label">§ Contact</p>
        <h2 className="footer-title">
          Let&rsquo;s talk research,
          <br />
          internships, or <em>Kyoto food</em>.
        </h2>
        <div className="footer-actions">
          <button type="button" className="btn btn-solid" onClick={openContactEmail}>
            Send an email
          </button>
          <a className="btn" href={LINKS.calendly} target="_blank" rel="noreferrer">
            Book 30 minutes
          </a>
        </div>
        <div className="footer-grid">
          <ul className="footer-links">
            <li><a href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a></li>
            <li><a href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
            <li><a href={LINKS.medium} target="_blank" rel="noreferrer">Medium</a></li>
            <li><a href={LINKS.instagram} target="_blank" rel="noreferrer">Instagram</a></li>
            <li><Link href="/bucketlist">List 100</Link></li>
          </ul>
          <div className="colophon mono">
            <p>Strasbourg, FR · <StrasbourgClock /></p>
            <p>Set in Newsreader, Inter Tight &amp; JetBrains Mono.</p>
            <p>Designed and developed by Rayane Tayache, © {new Date().getFullYear()}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

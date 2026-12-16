import Link from "next/link";
import { links } from "../data/profile";
import { RESUME_URL } from "../config/links";
import { openContactEmail } from "../utils/contact";

export default function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="wrap grid">
        <p className="label mono footer__label">Contact</p>
        <div className="footer__lead">
          <p className="footer__ask">
            Open to chat about research, internship and fellowship opportunities.
          </p>
          <button type="button" className="footer__mail" onClick={openContactEmail}>
            Write an email<span className="arrow" aria-hidden="true">→</span>
          </button>
          <a className="footer__mail footer__mail--alt" href={links.calendly} target="_blank" rel="noreferrer">
            Schedule a chat<span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
        <ul className="footer__links mono">
          <li><a href={links.github} target="_blank" rel="noreferrer">GitHub</a></li>
          <li><a href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
          <li><a href={links.medium} target="_blank" rel="noreferrer">Medium</a></li>
          <li><a href={links.instagram} target="_blank" rel="noreferrer">Instagram</a></li>
          <li><a href={RESUME_URL} target="_blank" rel="noreferrer">Curriculum vitae</a></li>
          <li><Link href="/bucketlist">List 100</Link></li>
        </ul>
        <p className="footer__credit mono">Developed and designed by Rayane Tayache, © 2026</p>
      </div>
    </footer>
  );
}

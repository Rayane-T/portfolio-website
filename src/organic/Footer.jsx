import Link from "next/link";
import { profile } from "../data/profile";
import { openContactEmail } from "../utils/contact";

export default function Footer() {
  const { links } = profile;
  return (
    <footer className="contact" id="contact">
      <div className="contact-card">
        <svg className="contact-blob" viewBox="0 0 200 200" aria-hidden="true">
          <path d="M44.7,-58.5C57.3,-50.2,66.6,-36.4,71.1,-20.9C75.6,-5.4,75.3,11.8,68.5,25.6C61.7,39.4,48.4,49.8,33.9,57.6C19.4,65.4,3.7,70.6,-12.9,69.7C-29.5,68.8,-47,61.8,-58.3,49.1C-69.6,36.4,-74.7,18.2,-73.3,1.4C-71.9,-15.4,-64,-30.8,-52.6,-39.6C-41.2,-48.4,-26.3,-50.6,-11.9,-58.4C2.5,-66.2,32.1,-66.8,44.7,-58.5Z" transform="translate(100 100)" />
        </svg>
        <p className="eyebrow">Get in touch</p>
        <h2 className="contact-title">
          Let&rsquo;s talk research, <em>game theory</em>, or where to eat in Kyoto.
        </h2>
        <p className="contact-lede">
          I&rsquo;m open to chat about research, internship and fellowship opportunities for 2026.
        </p>
        <div className="contact-actions">
          <button type="button" className="btn btn-solid" onClick={openContactEmail}>
            Send an email
          </button>
          <a className="btn btn-soft" href={links.calendly} target="_blank" rel="noreferrer">
            Schedule a chat
          </a>
        </div>
        <ul className="contact-links">
          <li><a href={links.github} target="_blank" rel="noreferrer">GitHub</a></li>
          <li><a href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
          <li><a href={links.medium} target="_blank" rel="noreferrer">Medium</a></li>
          <li><a href={links.instagram} target="_blank" rel="noreferrer">Instagram</a></li>
          <li><Link href="/bucketlist">Bucket list</Link></li>
        </ul>
      </div>
      <p className="colophon">Developed and designed by Rayane Tayache, &copy; 2026</p>
    </footer>
  );
}

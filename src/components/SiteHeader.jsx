import React from "react";
import Link from "next/link";

export default function SiteHeader({ isDarkMode, toggleDarkMode }) {
  return (
    <header className="site-header">
      <Link href="/" className="site-name">
        Rayane Tayache
      </Link>
      <nav aria-label="Sections">
        <Link href="/#experience">Experience</Link>
        <Link href="/#projects">Projects</Link>
        <Link href="/#service">Service</Link>
        <button
          type="button"
          className="linklike theme-toggle"
          onClick={toggleDarkMode}
          aria-pressed={isDarkMode}
        >
          {isDarkMode ? "Light" : "Dark"}
        </button>
      </nav>
    </header>
  );
}

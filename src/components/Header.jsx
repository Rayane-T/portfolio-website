import Link from "next/link";

export default function Header({ isDarkMode, toggleDarkMode, home = true }) {
  const href = (id) => (home ? `#${id}` : `/#${id}`);
  return (
    <header className="site-header">
      <div className="wrap grid">
        <Link href="/" className="site-header__mark">
          Rayane Tayache
        </Link>
        <span className="site-header__role mono">Data Science / NLP research</span>
        <nav className="site-header__nav" aria-label="Sections">
          <a href={href("research")}>Research</a>
          <a href={href("experience")}>Experience</a>
          <a href={href("projects")}>Projects</a>
          <a href={href("contact")}>Contact</a>
        </nav>
        <button
          type="button"
          className="invert mono"
          onClick={toggleDarkMode}
          aria-pressed={isDarkMode}
          aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
        >
          <span className="invert__swatch" aria-hidden="true" />
          {isDarkMode ? "Positive" : "Negative"}
        </button>
      </div>
    </header>
  );
}

import Link from "next/link";

export default function Nav({ isDarkMode, toggleDarkMode, home = true }) {
  const href = (id) => (home ? `#${id}` : `/#${id}`);
  return (
    <header className="nav-wrap">
      <nav className="nav" aria-label="Main">
        <Link href="/" className="nav-mark" aria-label="Rayane Tayache, home">
          <span className="nav-dot" aria-hidden="true" />
          RT
        </Link>
        <div className="nav-links">
          <a href={href("about")}>About</a>
          <a href={href("research")}>Research</a>
          <a href={href("projects")}>Projects</a>
          <a href={href("contact")}>Contact</a>
        </div>
        <button
          type="button"
          className="mode"
          onClick={toggleDarkMode}
          aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
          aria-pressed={isDarkMode}
        >
          <span className="mode-knob" aria-hidden="true" />
        </button>
      </nav>
    </header>
  );
}

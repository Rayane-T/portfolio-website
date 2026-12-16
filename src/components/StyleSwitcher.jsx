import Link from "next/link";
import { useRouter } from "next/router";

// Temporary: lets the four design directions be compared on one deploy preview.
export const STYLES = [
  { href: "/", label: "Paper", hint: "Editorial serif, compass-needle field" },
  { href: "/v2", label: "Swiss", hint: "Bold grid, spring lattice" },
  { href: "/v3", label: "Orbit", hint: "Dark observatory, gravity" },
  { href: "/v4", label: "Notebook", hint: "Lab notebook, ASCII ripples" },
];

export default function StyleSwitcher() {
  const { pathname } = useRouter();
  return (
    <nav className="style-switcher" aria-label="Design direction">
      <span className="style-switcher-label">Style</span>
      {STYLES.map((s, i) => (
        <Link
          key={s.href}
          href={s.href}
          title={s.hint}
          className={pathname === s.href ? "is-current" : undefined}
          aria-current={pathname === s.href ? "page" : undefined}
        >
          <span className="style-switcher-num">{i + 1}</span>
          <span className="style-switcher-name">{s.label}</span>
        </Link>
      ))}
    </nav>
  );
}

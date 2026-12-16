import Link from "next/link";

export default function Footer() {
  return (
    <footer className="footer">
      <span>Developed and designed by Rayane Tayache, © 2026</span>
      <span className="footer-meta">
        48.58°N 7.75°E · <Link href="/bucketlist">List 100 →</Link>
      </span>
    </footer>
  );
}

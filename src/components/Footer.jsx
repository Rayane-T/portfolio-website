import Link from "next/link";

export default function Footer() {
  return (
    <footer className="footer">
      <p>
        © 2026 Rayane Tayache · <Link href="/bucketlist">List 100</Link> ·{" "}
        <a href="https://github.com/Rayane-T/portfolio-website">Source</a>
      </p>
    </footer>
  );
}

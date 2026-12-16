import Link from "next/link";

export default function Footer() {
  return (
    <footer className="footer">
      <p>
        &copy; {new Date().getFullYear()} Rayane Tayache &middot; Strasbourg &middot;{" "}
        <a href="https://github.com/Rayane-T/portfolio-website" target="_blank" rel="noreferrer">
          source
        </a>{" "}
        &middot; <Link href="/bucketlist">List 100</Link>
      </p>
    </footer>
  );
}

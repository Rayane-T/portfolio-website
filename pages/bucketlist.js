import Head from "next/head";
import Link from "next/link";
import Header from "../src/components/Header";
import Footer from "../src/components/Footer";
import { bucketList } from "../src/data/profile";

const STATUS = { "✓": "done", "✗": "open", "~": "ongoing" };

export default function BucketList() {
  const [score, total] = bucketList.progress.split("/").map(Number);
  const pct = (score / total) * 100;
  return (
    <>
      <Head>
        <title>List 100 · Rayane Tayache</title>
      </Head>
      <Header />
      <main className="page">
        <Link href="/" className="back mono">← back</Link>
        <p className="mono dim">APPENDIX A.</p>
        <h1 className="page-title">List 100</h1>
        <p className="page-lede">
          Things I want to do before I die. Please let me know if you have any recommendation.
        </p>
        <div className="progress" aria-label={`Progress ${bucketList.progress}`}>
          <div className="progress-bar"><span style={{ width: `${pct}%` }} /></div>
          <p className="mono dim">
            Progress as of {bucketList.asOf}: {bucketList.progress}
          </p>
        </div>
        <ol className="bucket">
          {bucketList.items.map(([s, text], i) => (
            <li key={text} className={`bucket-${STATUS[s]}`}>
              <span className="mono dim">{String(i + 1).padStart(2, "0")}</span>
              <span className="mono bucket-s" aria-label={STATUS[s]}>{s}</span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </main>
      <Footer />
    </>
  );
}

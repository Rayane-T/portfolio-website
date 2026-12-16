import Head from "next/head";
import Link from "next/link";
import { bucketList } from "../src/data/bucketlist";

const marks = { done: "✓", todo: "✗", ongoing: "~" };

export default function BucketList() {
  return (
    <>
      <Head>
        <title>List 100 · Rayane Tayache</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <main className="page">
        <p className="back">
          <Link href="/">← Rayane Tayache</Link>
        </p>
        <h1 className="list-title">List 100</h1>
        <p>
          Things I want to do before I die. Please let me know if you have any recommendation.
        </p>
        <p className="muted">Progress as of Apr 8, 2023: 4.25/65.</p>
        <ol className="bucket">
          {bucketList.map((item) => (
            <li key={item.text} className={item.status}>
              <span className="mark" aria-label={item.status}>{marks[item.status]}</span>
              {item.text}
            </li>
          ))}
        </ol>
        <footer className="foot">
          <span>© 2026 Rayane Tayache</span>
          <Link href="/">Home</Link>
        </footer>
      </main>
    </>
  );
}

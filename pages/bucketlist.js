import Head from "next/head";
import Link from "next/link";
import Footer from "../src/components/Footer";
import { bucketList } from "../src/data/bucketlist";

const marks = { done: "✓", todo: "✗", ongoing: "~" };

export default function BucketList() {
  return (
    <>
      <Head>
        <title>List 100 | Rayane Tayache</title>
      </Head>
      <main className="page">
        <p className="back">
          <Link href="/">← Rayane Tayache</Link>
        </p>
        <h1>List 100</h1>
        <p>
          Things I want to do before I die. Please let me know if you have any recommendation.
        </p>
        <p className="muted">Progress as of Apr 8, 2023: 4.25/65.</p>
        <ol className="bucket">
          {bucketList.map((item) => (
            <li key={item.text} className={`bucket--${item.status}`}>
              <span className="mark" aria-hidden="true">
                {marks[item.status]}
              </span>{" "}
              {item.text}
            </li>
          ))}
        </ol>
        <Footer />
      </main>
    </>
  );
}

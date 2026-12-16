import Head from "next/head";
import Link from "next/link";
import BouncyBall from "../src/components/BouncyBall";
import { bucketList } from "../src/data/bucketlist";

const MARK = { yes: "✓", no: "✗", ongoing: "~" };

export default function BucketList() {
  return (
    <>
      <Head>
        <title>List 100 | Rayane Tayache</title>
      </Head>
      <BouncyBall />
      <main className="page">
        <p className="back">
          <Link href="/">&larr; Rayane Tayache</Link>
        </p>
        <h1>
          <span data-solid data-ball-start>List 100</span>
        </h1>
        <p data-solid>
          Things I want to do before I die. Please let me know if you have any recommendation.
          Progress as of Apr 8, 2023: 4.25/65.
        </p>
        <ol className="bucket">
          {bucketList.map((item) => (
            <li key={item.text} className={`bucket-${item.done}`} data-solid>
              <span className="bucket-mark" aria-label={item.done === "yes" ? "done" : item.done === "ongoing" ? "ongoing" : "not yet"}>
                {MARK[item.done]}
              </span>{" "}
              {item.text}
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}

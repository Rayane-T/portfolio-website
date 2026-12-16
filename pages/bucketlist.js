import Head from "next/head";
import Link from "next/link";
import Footer from "../src/components/Footer";
import { bucketList } from "../src/data/bucketlist";

export default function BucketList() {
  const done = bucketList.filter((i) => i.status === "done").length;
  return (
    <>
      <Head>
        <title>List 100 · Rayane Tayache</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <main className="page">
        <p className="back">
          <Link href="/">&larr; Rayane Tayache</Link>
        </p>
        <h1>List 100</h1>
        <p>
          Things I want to do before I die. Please let me know if you have any recommendation. ({done} of{" "}
          {bucketList.length} done.)
        </p>
        <ol className="bucket">
          {bucketList.map((item) => (
            <li key={item.text} className={item.status === "done" ? "is-done" : ""}>
              {item.text}
              {item.status === "done" ? " ✓" : item.status === "ongoing" ? " (in progress)" : ""}
            </li>
          ))}
        </ol>
      </main>
      <Footer />
    </>
  );
}

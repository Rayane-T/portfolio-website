import Head from "next/head";
import { Navbar, Footer } from "../src/components/Layout";
import { bucketList } from "../src/data/bucketlist";

const MARK = { done: "✓", todo: "○", ongoing: "~" };

export default function BucketList({ isDarkMode, toggleDarkMode }) {
  const done = bucketList.filter((i) => i.status === "done").length;
  return (
    <>
      <Head>
        <title>List 100 · Rayane Tayache</title>
      </Head>
      <Navbar isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />
      <main className="wrap list-page">
        <p className="label">
          <span className="label-num">A</span> Appendix
        </p>
        <h1 className="page-title">
          List <em>100</em>
        </h1>
        <p className="page-lede">
          Things I want to do before I die. Please let me know if you have any recommendation.
        </p>
        <p className="mono list-progress">
          {done} / {bucketList.length} done
          <span className="list-bar" aria-hidden="true">
            <span style={{ width: `${(done / bucketList.length) * 100}%` }} />
          </span>
        </p>
        <ol className="bucket">
          {bucketList.map((item, i) => (
            <li key={item.text} className={`bucket-item is-${item.status}`}>
              <span className="mono bucket-num">{String(i + 1).padStart(2, "0")}</span>
              <span className="bucket-mark" aria-label={item.status}>
                {MARK[item.status]}
              </span>
              <span className="bucket-text">{item.text}</span>
            </li>
          ))}
        </ol>
      </main>
      <Footer />
    </>
  );
}

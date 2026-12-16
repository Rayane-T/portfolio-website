import Head from "next/head";
import Header from "../src/components/Header";
import Footer from "../src/components/Footer";
import GridField from "../src/components/GridField";
import { bucketList } from "../src/data/profile";

const MARK = { done: "✓", todo: "✗", ongoing: "~" };

export default function BucketList({ isDarkMode, toggleDarkMode }) {
  const done = bucketList.filter(([s]) => s === "done").length;
  return (
    <>
      <Head>
        <title>List 100 · Rayane Tayache</title>
      </Head>
      <GridField />
      <Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} home={false} />
      <main>
        <section className="section section--first">
          <div className="wrap grid">
            <div className="section__head">
              <span className="section__index mono">L100</span>
              <h1 className="section__title section__title--xl">List 100</h1>
            </div>
            <div className="section__body">
              <p className="lede">
                Things I want to do before I die. Please let me know if you have any recommendation.
              </p>
              <p className="mono muted">
                Progress as of Apr 8, 2023: 4.25/65 · {done} ticked
              </p>
              <ol className="bucket">
                {bucketList.map(([status, text], i) => (
                  <li key={text} className={`bucket__item is-${status}`}>
                    <span className="mono bucket__n">{String(i + 1).padStart(2, "0")}</span>
                    <span className="bucket__mark" aria-label={status}>
                      {MARK[status]}
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

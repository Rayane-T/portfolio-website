import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import portrait from "../src/image/aWGznyT0.jpeg";
import PaperPlane from "../src/components/PaperPlane";
import { projectCards, workCards, leadershipCards } from "../src/data/cards";
import { openContactEmail } from "../src/utils/contact";

const RESEARCH = new Set(["ICube Laboratory", "CNRS - National Centre for Scientific Research"]);
const research = workCards.filter((w) => RESEARCH.has(w.company));
const otherWork = workCards.filter((w) => !RESEARCH.has(w.company));

const external = { target: "_blank", rel: "noreferrer" };

function Entry({ title, org, period, children }) {
  return (
    <li className="entry">
      <div className="entry-head">
        <span>
          <strong>{title}</strong>
          {org ? <>, {org}</> : null}
        </span>
        {period ? <span className="period">{period}</span> : null}
      </div>
      {children}
    </li>
  );
}

export default function Home() {
  return (
    <>
      <Head>
        <title>Rayane Tayache</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main className="page">
        <header className="intro">
          <div className="intro-text">
            <h1>Rayane Tayache</h1>
            <p className="role">
              MSc student in Data Science, University of Strasbourg
              <br />
              NLP research project at{" "}
              <a href="https://icube.unistra.fr" {...external}>
                ICube Laboratory
              </a>
            </p>

            <p>
              I&rsquo;m a first-year Master&rsquo;s student in Data Science at the{" "}
              <a href="https://en.unistra.fr/" {...external}>
                University of Strasbourg
              </a>
              , planning to graduate in June 2027. I&rsquo;m currently working on early text
              classification at ICube Laboratory until May 2026. Before that I interned as an ML
              researcher at the CNRS and completed a semester exchange at the Indian Institute of
              Technology Bombay.
            </p>
            <p>
              I&rsquo;m open to chat about research, internship and fellowship opportunities for
              2026. I love talking about game theory applications, books and food options in the
              Kyoto area, and I&rsquo;m a sucker for adventurous activity recommendations. Outside
              of school I run 10Ks, go alpine and cross-country skiing, and play chess.
            </p>

            <p className="links">
              <button type="button" className="link-button" onClick={openContactEmail}>
                Email
              </button>
              <span aria-hidden="true"> / </span>
              <a href="/resume.pdf" {...external}>CV</a>
              <span aria-hidden="true"> / </span>
              <a href="https://github.com/Rayane-T" {...external}>GitHub</a>
              <span aria-hidden="true"> / </span>
              <a href="https://www.linkedin.com/in/rayanetayache/" {...external}>LinkedIn</a>
              <span aria-hidden="true"> / </span>
              <a href="https://medium.com/@rayane.tayache" {...external}>Medium</a>
              <span aria-hidden="true"> / </span>
              <a href="https://calendly.com/rayane-tayache/30min" {...external}>Schedule a chat</a>
            </p>
          </div>

          <aside className="intro-aside">
            <Image
              src={portrait}
              alt="Portrait of Rayane Tayache"
              className="portrait"
              width={180}
              height={180}
              priority
            />
            <PaperPlane />
          </aside>
        </header>

        <section aria-labelledby="interests">
          <h2 id="interests">Research interests</h2>
          <p>Natural language processing, time series forecasting, and financial markets.</p>
        </section>

        <section aria-labelledby="research">
          <h2 id="research">Research experience</h2>
          <ul className="entries">
            {research.map((w) => (
              <Entry key={w.title} title={w.company} org={w.title} period={w.period}>
                <p>{w.description}</p>
                <p className="tags">{w.tags.join(" · ")}</p>
              </Entry>
            ))}
          </ul>
        </section>

        <section aria-labelledby="education">
          <h2 id="education">Education</h2>
          <ul className="entries">
            <Entry title="MSc in Data Science" org="University of Strasbourg" period="expected 2027" />
            <Entry title="BSc in Computer Science" org="University of Strasbourg" period="2025">
              <p>Including a semester exchange at the Indian Institute of Technology Bombay.</p>
            </Entry>
          </ul>
        </section>

        <section aria-labelledby="projects">
          <h2 id="projects">Projects</h2>
          <ul className="entries">
            {projectCards.map((p) => (
              <li className="entry" key={p.title}>
                <p>
                  <strong>{p.title}</strong>. {p.description}{" "}
                  <span className="refs">
                    <a href={p.href} {...external}>[code]</a>
                    {p.external ? (
                      <>
                        {" "}
                        <a href={p.external} {...external}>[demo]</a>
                      </>
                    ) : null}
                  </span>
                </p>
                <p className="tags">{p.tags.join(" · ")}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="experience">
          <h2 id="experience">Other experience</h2>
          <ul className="entries">
            {otherWork.map((w) => (
              <Entry key={w.title} title={w.title} org={w.company} period={w.period}>
                {w.description ? <p>{w.description}</p> : null}
              </Entry>
            ))}
          </ul>
        </section>

        <section aria-labelledby="service">
          <h2 id="service">Service and outreach</h2>
          <ul className="entries">
            {leadershipCards.map((l) => (
              <Entry key={l.title} title={l.title} org={l.company} period={l.period}>
                <p>{l.description}</p>
              </Entry>
            ))}
          </ul>
        </section>

        <section aria-labelledby="certifications">
          <h2 id="certifications">Certifications</h2>
          <ul className="entries">
            <Entry title="TOEIC (ETS)" org="955/990, C1 level equivalent" />
          </ul>
        </section>

        <section aria-labelledby="misc">
          <h2 id="misc">Miscellaneous</h2>
          <p>
            <Link href="/bucketlist">List 100</Link>: things I want to do before I die.
            Recommendations welcome.
          </p>
        </section>

        <footer className="footer">
          <p>
            &copy; 2026 Rayane Tayache.{" "}
            <a href="https://github.com/Rayane-T/portfolio-website" {...external}>Source</a>.
          </p>
          <p>
            Fig.&nbsp;1 flies on a two-dimensional glider model: lift, drag, stall, and a tail that
            keeps nudging the nose back to its favourite angle of attack. No paper was harmed.
          </p>
        </footer>
      </main>
    </>
  );
}

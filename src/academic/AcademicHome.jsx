import Image from "next/image";
import Link from "next/link";
import portrait from "../image/aWGznyT0.jpeg";
import EmbeddingMap from "./EmbeddingMap";
import { projectCards, workCards, leadershipCards } from "../data/cards";
import { RESUME_URL } from "../config/links";
import { openContactEmail } from "../utils/contact";
import s from "./academic.module.css";

const ext = { target: "_blank", rel: "noreferrer" };

export default function AcademicHome({ isDarkMode, toggleDarkMode }) {
  return (
    <div className={s.page}>
      <main className={s.main}>
        <header className={s.header}>
          <div className={s.portrait}>
            <Image src={portrait} alt="Portrait of Rayane Tayache" priority sizes="120px" />
          </div>

          <div className={s.intro}>
            <h1 className={s.name}>Rayane Tayache</h1>
            <p className={s.role}>
              MSc student in Data Science, <a href="https://en.unistra.fr/" {...ext}>University of Strasbourg</a>
              <br />
              Research project in NLP at <a href="https://icube.unistra.fr" {...ext}>ICube Laboratory</a>
            </p>
            <p className={s.links}>
              <button type="button" onClick={openContactEmail}>Email</button>
              <a href={RESUME_URL} {...ext}>CV</a>
              <a href="https://github.com/Rayane-T" {...ext}>GitHub</a>
              <a href="https://www.linkedin.com/in/rayanetayache/" {...ext}>LinkedIn</a>
              <a href="https://medium.com/@rayane.tayache" {...ext}>Medium</a>
              <a href="https://calendly.com/rayane-tayache/30min" {...ext}>Schedule a chat</a>
            </p>
          </div>

          <button
            type="button"
            className={s.theme}
            onClick={toggleDarkMode}
            aria-pressed={isDarkMode}
          >
            {isDarkMode ? "Light" : "Dark"}
          </button>
        </header>

        <figure className={s.map}>
          <EmbeddingMap className={s.mapCanvas} />
          <figcaption className={s.caption}>
            <b>Fig. 1.</b> A 2-D embedding of the author&rsquo;s projects, experience and interests
            (n&nbsp;=&nbsp;27; dimensionality reduced by hand, no reviewers consulted).{" "}
            <span className={s.hoverHint}>Your cursor is the query vector <i>q</i>; its k&nbsp;=&nbsp;3 nearest neighbours are retrieved and pulled toward it.</span>
            <span className={s.touchHint}>Tap the map to place the query vector <i>q</i>; its k&nbsp;=&nbsp;3 nearest neighbours are retrieved and pulled toward it.</span>
          </figcaption>
        </figure>

        <section className={s.section} aria-labelledby="about">
          <h2 id="about">About</h2>
          <p>
            I&rsquo;m a first-year Master&rsquo;s student in Data Science at the University of Strasbourg,
            graduating in June 2027. I&rsquo;m currently working on <em>early text classification</em> at
            ICube Laboratory until May 2026. Before that I was an ML research intern at the CNRS and did a
            semester exchange at the Indian Institute of Technology Bombay.
          </p>
          <p>
            I&rsquo;m open to chat about research, internship and fellowship opportunities for 2026. I also
            love talking about game theory applications, books, and food options in the Kyoto area, and
            I&rsquo;m a sucker for adventurous activity recommendations. Outside of school I run 10k&rsquo;s,
            ski (alpine and cross-country) and play chess.
          </p>
          <p className={s.interests}>
            <span>Interests:</span> Natural Language Processing · Time Series Forecasting · Financial Markets
          </p>
        </section>

        <section className={s.section} aria-labelledby="education">
          <h2 id="education">Education</h2>
          <ul className={s.entries}>
            <li>
              <div className={s.what}>
                <strong>MSc, Data Science</strong>, University of Strasbourg
              </div>
              <div className={s.when}>expected 2027</div>
            </li>
            <li>
              <div className={s.what}>
                <strong>BSc, Computer Science</strong>, University of Strasbourg
                <div className={s.note}>Semester exchange at IIT Bombay</div>
              </div>
              <div className={s.when}>2025</div>
            </li>
          </ul>
        </section>

        <section className={s.section} aria-labelledby="experience">
          <h2 id="experience">Research &amp; experience</h2>
          <ul className={s.entries}>
            {workCards.map((w) => (
              <li key={w.title + w.company}>
                <div className={s.what}>
                  <strong>{w.title}</strong>, {w.company}
                  {w.description && <div className={s.note}>{w.description}</div>}
                </div>
                <div className={s.when}>{w.period.replace(" - ", " – ")}</div>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.section} aria-labelledby="projects">
          <h2 id="projects">Projects</h2>
          <ol className={s.projects}>
            {projectCards.map((p) => (
              <li key={p.title}>
                <strong>{p.title}</strong>. {p.description}{" "}
                <span className={s.tags}>{p.tags.join(", ")}</span>{" "}
                <span className={s.refs}>
                  [<a href={p.href} {...ext}>code</a>]
                  {p.external && (
                    <>
                      {" "}[<a href={p.external} {...ext}>demo</a>]
                    </>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className={s.section} aria-labelledby="service">
          <h2 id="service">Service &amp; leadership</h2>
          <ul className={s.entries}>
            {leadershipCards.map((l) => (
              <li key={l.title}>
                <div className={s.what}>
                  <strong>{l.title}</strong>, {l.company}
                  <div className={s.note}>{l.description}</div>
                </div>
                <div className={s.when}>{l.period}</div>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.section} aria-labelledby="certifications">
          <h2 id="certifications">Certifications</h2>
          <ul className={s.entries}>
            <li>
              <div className={s.what}>
                <strong>TOEIC (ETS)</strong>, C1 level equivalent
              </div>
              <div className={s.when}>955 / 990</div>
            </li>
          </ul>
        </section>

        <footer className={s.footer}>
          <span>© 2026 Rayane Tayache</span>
          <span>
            <a href="https://www.instagram.com/flemzzer/" {...ext}>Instagram</a> ·{" "}
            <Link href="/bucketlist">Bucket list</Link>
          </span>
        </footer>
      </main>
    </div>
  );
}

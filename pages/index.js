import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import portrait from "../src/image/aWGznyT0.jpeg";
import GravityName from "../src/components/GravityName";
import { projectCards, workCards, leadershipCards } from "../src/data/cards";
import { RESUME_URL } from "../src/config/links";
import { openContactEmail } from "../src/utils/contact";

const ext = { target: "_blank", rel: "noreferrer" };

export default function Home() {
  return (
    <>
      <Head>
        <title>Rayane Tayache</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main className="page">
        <header className="masthead">
          <div className="masthead-text">
            <GravityName text="Rayane Tayache" />
            <p className="role">
              MSc student in Data Science,{" "}
              <a href="https://en.unistra.fr/" {...ext}>University of Strasbourg</a>
              <br />
              NLP research project,{" "}
              <a href="https://icube.unistra.fr" {...ext}>ICube Laboratory</a>
            </p>
            <p className="links">
              <button type="button" className="linklike" onClick={openContactEmail}>Email</button>
              <a href={RESUME_URL} {...ext}>CV</a>
              <a href="https://github.com/Rayane-T" {...ext}>GitHub</a>
              <a href="https://www.linkedin.com/in/rayanetayache/" {...ext}>LinkedIn</a>
              <a href="https://medium.com/@rayane.tayache" {...ext}>Medium</a>
              <a href="https://calendly.com/rayane-tayache/30min" {...ext}>Schedule a chat</a>
            </p>
          </div>
          <Image
            src={portrait}
            alt="Portrait of Rayane Tayache"
            className="portrait"
            width={132}
            height={132}
            priority
          />
        </header>

        <section id="about">
          <h2>About</h2>
          <p>
            I&rsquo;m a first-year Master&rsquo;s student in Data Science at the University of
            Strasbourg, planning on graduating by June 2027. I&rsquo;m currently working on
            Early Text Classification at ICube Laboratory until May 2026. I previously interned
            as an ML Researcher at the CNRS and completed a semester exchange at the Indian
            Institute of Technology, Bombay.
          </p>
          <p>
            I&rsquo;m open to chat about research, internship and fellowship opportunities. I
            love talking about game theory applications, books and food options in the Kyoto
            area, and I&rsquo;m a sucker for adventurous activity recommendations. Outside of
            school, I enjoy running 10k&rsquo;s, alpine and cross-country skiing, and playing
            chess.
          </p>
          <p className="interests">
            <span className="label">Interests</span>
            Natural Language Processing · Time Series Forecasting · Financial Markets
          </p>
        </section>

        <section id="experience">
          <h2>Research &amp; experience</h2>
          <ul className="entries">
            {workCards.map((w) => (
              <li key={w.title + w.company}>
                <span className="when">{w.period.replace(" - ", " – ")}</span>
                <div>
                  <strong>{w.title}</strong>, {w.company}
                  {w.description && <div className="desc">{w.description}</div>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="projects">
          <h2>Projects</h2>
          <ol className="projects">
            {projectCards.map((p) => (
              <li key={p.title}>
                <strong>{p.title}.</strong> {p.description}{" "}
                <span className="refs">
                  <a href={p.href} {...ext}>[code]</a>
                  {p.external && <a href={p.external} {...ext}>[demo]</a>}
                </span>
                <div className="tags">{p.tags.join(", ")}</div>
              </li>
            ))}
          </ol>
        </section>

        <section id="education">
          <h2>Education</h2>
          <ul className="entries">
            <li>
              <span className="when">Expected 2027</span>
              <div>
                <strong>MSc, Data Science</strong>, University of Strasbourg
              </div>
            </li>
            <li>
              <span className="when">2025</span>
              <div>
                <strong>BSc, Computer Science</strong>, University of Strasbourg
                <div className="desc">Semester exchange at IIT Bombay</div>
              </div>
            </li>
            <li>
              <span className="when">Certification</span>
              <div>
                <strong>TOEIC (ETS)</strong>, 955/990, C1 level equivalent
              </div>
            </li>
          </ul>
        </section>

        <section id="service">
          <h2>Service</h2>
          <ul className="entries">
            {leadershipCards.map((l) => (
              <li key={l.title}>
                <span className="when">{l.period}</span>
                <div>
                  <strong>{l.title}</strong>, {l.company}
                  <div className="desc">{l.description}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <footer className="foot">
          <span>© 2026 Rayane Tayache</span>
          <Link href="/bucketlist">List 100</Link>
        </footer>
      </main>
    </>
  );
}

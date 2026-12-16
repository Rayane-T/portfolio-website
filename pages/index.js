import Head from "next/head";
import Image from "next/image";
import Header from "../src/components/Header";
import Footer from "../src/components/Footer";
import GridField from "../src/components/GridField";
import SpringType from "../src/components/SpringType";
import portrait from "../src/image/aWGznyT0.jpeg";
import { profile } from "../src/data/profile";
import { projectCards, workCards, leadershipCards } from "../src/data/cards";
import { RESUME_URL } from "../src/config/links";

const pad = (n) => String(n).padStart(2, "0");
const host = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

function Section({ id, index, title, children }) {
  return (
    <section className="section" id={id} aria-labelledby={`${id}-title`}>
      <div className="wrap grid">
        <div className="section__head">
          <span className="section__index mono">{pad(index)}</span>
          <h2 className="section__title" id={`${id}-title`}>
            {title}
          </h2>
        </div>
        <div className="section__body">{children}</div>
      </div>
    </section>
  );
}

export default function Home({ isDarkMode, toggleDarkMode }) {
  const { current } = profile;

  return (
    <>
      <Head>
        <title>Rayane Tayache · Data Science & NLP research</title>
        <meta
          name="description"
          content="Rayane Tayache, MSc Data Science student at the University of Strasbourg, working on Early Text Classification at ICube Laboratory."
        />
      </Head>
      <GridField />
      <Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />

      <main>
        {/* ─── Hero ─────────────────────────────────────────── */}
        <section className="hero">
          <div className="wrap grid hero__meta mono">
            <p>
              <span className="label">Now</span>
              {current.title}
              <br />
              <a href={current.labUrl} target="_blank" rel="noreferrer">
                {current.lab}
              </a>
              , until {current.until}
            </p>
            <p>
              <span className="label">Study</span>
              {profile.role}
              <br />
              <a href={profile.institutionUrl} target="_blank" rel="noreferrer">
                {profile.institution}
              </a>
              , {profile.graduation}
            </p>
            <p>
              <span className="label">Fields</span>
              {profile.interests.join(", ")}
            </p>
            <p className="hero__status">
              <span className="dot" aria-hidden="true" />
              Open to research, internship and fellowship opportunities
            </p>
          </div>

          <h1 className="wrap hero__name">
            <SpringType lines={["Rayane", "Tayache"]} />
          </h1>

          <div className="wrap grid hero__foot mono">
            <span className="hero__hint">
              <span className="hint-mouse">Move the cursor through the name</span>
              <span className="hint-touch">Drag a finger through the name</span>
            </span>
            <a href="#about">Scroll ↓</a>
          </div>
        </section>

        {/* ─── About ────────────────────────────────────────── */}
        <Section id="about" index={1} title="About">
          <div className="about">
            <figure className="about__portrait">
              <Image src={portrait} alt="Portrait of Rayane Tayache" placeholder="blur" sizes="(max-width: 800px) 50vw, 25vw" />
              <figcaption className="mono">Fig. 1 · R. Tayache</figcaption>
            </figure>
            <div className="about__text">
              <p className="lede">
                I&rsquo;m a first year Master student in Data Science at the University of Strasbourg,
                planning on graduating by June 2027.
              </p>
              <p>
                I&rsquo;m currently working on Early Text Classification at ICube Laboratory until May
                2026. I previously interned as a ML Researcher at the CNRS and completed a semester
                exchange at the Indian Institute of Technology, Bombay. I&rsquo;m open to chat about
                research, internship and fellowship opportunities for 2026.
              </p>
              <p>
                Outside of school, I enjoy running 10k&rsquo;s, alpine &amp; cross-country skiing and
                playing chess. I love talking about game theory applications, books and food options in
                the Kyoto area, and I am a sucker for all sorts of adventurous activity recommendations.
              </p>
              <a className="btn" href={RESUME_URL} target="_blank" rel="noreferrer">
                Download CV <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </Section>

        {/* ─── Research ─────────────────────────────────────── */}
        <Section id="research" index={2} title="Research">
          <div className="research">
            <article className="research__card research__card--current">
              <p className="label mono">Current · Jan–May 2026</p>
              <h3>{current.title}</h3>
              <p>
                Research project at{" "}
                <a href={current.labUrl} target="_blank" rel="noreferrer">
                  {current.lab}
                </a>
                , University of Strasbourg.
              </p>
              <ul className="tags mono">
                {workCards[0].tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </article>
            <article className="research__card">
              <p className="label mono">Previous · May–Jul 2023</p>
              <h3>3D Human Body Reconstruction for Real-Time Clothed Animation</h3>
              <p>ML Research Intern at the CNRS, National Centre for Scientific Research.</p>
              <ul className="tags mono">
                {workCards[2].tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </article>
            <div className="research__fields">
              <p className="label mono">Fields of interest</p>
              <ol>
                {profile.interests.map((f, i) => (
                  <li key={f}>
                    <span className="mono">{String.fromCharCode(65 + i)}</span>
                    {f}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Section>

        {/* ─── Education ────────────────────────────────────── */}
        <Section id="education" index={3} title="Education">
          <ul className="rows">
            {profile.education.map((e) => (
              <li className="row row--edu" key={e.degree}>
                <span className="row__year mono">’{e.year.slice(2)}</span>
                <span className="row__main">{e.degree}</span>
                <span className="row__sub">{e.school}</span>
                <span className="row__note mono">{e.note}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* ─── Experience ───────────────────────────────────── */}
        <Section id="experience" index={4} title="Experience">
          <ul className="rows">
            {workCards.map((w) => (
              <li className="row" key={w.title + w.company}>
                <span className="row__year mono">{w.period}</span>
                <span className="row__main">
                  {w.title}
                  <em>{w.company}</em>
                </span>
                <span className="row__sub">{w.description || "—"}</span>
                <ul className="tags mono row__tags">
                  {w.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Section>

        {/* ─── Projects ─────────────────────────────────────── */}
        <Section id="projects" index={5} title="Projects">
          <ol className="index">
            {projectCards.map((p, i) => (
              <li className="index__item" key={p.title}>
                <a href={p.href} target="_blank" rel="noreferrer" className="index__link">
                  <span className="index__n mono">{pad(i + 1)}</span>
                  <span className="index__title">{p.title}</span>
                  <span className="index__desc">{p.description}</span>
                  <span className="index__tags mono">{p.tags.join(" / ")}</span>
                  <span className="index__host mono">{host(p.href)} ↗</span>
                </a>
                {p.external ? (
                  <a className="index__live mono" href={p.external} target="_blank" rel="noreferrer">
                    Live / demo ↗
                  </a>
                ) : null}
              </li>
            ))}
          </ol>
        </Section>

        {/* ─── Service ──────────────────────────────────────── */}
        <Section id="service" index={6} title="Service">
          <ul className="rows">
            {leadershipCards.map((l) => (
              <li className="row" key={l.title}>
                <span className="row__year mono">{l.period}</span>
                <span className="row__main">
                  {l.title}
                  <em>{l.company}</em>
                </span>
                <span className="row__sub">{l.description}</span>
                <ul className="tags mono row__tags">
                  {l.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Section>

        {/* ─── Certifications ───────────────────────────────── */}
        <Section id="certifications" index={7} title="Certification">
          {profile.certifications.map((c) => (
            <div className="cert" key={c.name}>
              <span className="cert__score">{c.score.split("/")[0]}</span>
              <span className="cert__of mono">/ {c.score.split("/")[1]}</span>
              <span className="cert__name">
                {c.name}
                <em>{c.level}</em>
              </span>
            </div>
          ))}
        </Section>
      </main>

      <Footer />
    </>
  );
}

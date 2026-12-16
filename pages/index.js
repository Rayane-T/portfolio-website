import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import FieldCanvas from "../src/components/FieldCanvas";
import StyleSwitcher from "../src/components/StyleSwitcher";
import { Navbar, Footer } from "../src/components/Layout";
import { projectCards, workCards, leadershipCards } from "../src/data/cards";
import { certifications, education, interests, pastimes, projectAreas } from "../src/data/profile";
import { LINKS, RESUME_URL } from "../src/config/links";
import { openContactEmail } from "../src/utils/contact";
import portrait from "../src/image/aWGznyT0.jpeg";

const SECTIONS = [
  { id: "about", label: "About" },
  { id: "research", label: "Research & experience" },
  { id: "projects", label: "Selected projects" },
  { id: "education", label: "Education" },
  { id: "service", label: "Service" },
  { id: "elsewhere", label: "Elsewhere" },
];

function useActiveSection(ids) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ids]);
  return active;
}

function Section({ id, n, title, children }) {
  return (
    <section id={id} className="section" aria-labelledby={`${id}-title`}>
      <p className="label">
        <span className="label-num">{String(n).padStart(2, "0")}</span> {title}
      </p>
      <h2 id={`${id}-title`} className="sr-only">
        {title}
      </h2>
      {children}
    </section>
  );
}

function ExtLink({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="ref-link">
      [{children}]
    </a>
  );
}

const sectionIds = SECTIONS.map((s) => s.id);

export default function Home({ isDarkMode, toggleDarkMode }) {
  const active = useActiveSection(sectionIds);
  const [current, setCurrent] = useState(1);
  const onCurrentChange = useCallback((I) => setCurrent(I), []);

  let projectIndex = 0;

  return (
    <>
      <Head>
        <title>Rayane Tayache · Data Science &amp; NLP Research</title>
        <meta
          name="description"
          content="Rayane Tayache, MSc Data Science student at the University of Strasbourg, working on Early Text Classification at ICube Laboratory."
        />
      </Head>

      <Navbar isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />

      <main>
        <section className="hero">
          <FieldCanvas onCurrentChange={onCurrentChange} />
          <div className="hero-inner wrap">
            <p className="label hero-kicker">
              Data Science · NLP · Strasbourg
            </p>
            <h1 className="hero-name">
              Rayane
              <br />
              <em>Tayache</em>
            </h1>
            <p className="hero-lede">
              MSc Data Science student at the{" "}
              <a href={LINKS.unistra} target="_blank" rel="noreferrer">University of Strasbourg</a>, working on{" "}
              <span className="hl">Early Text Classification</span> at{" "}
              <a href={LINKS.icube} target="_blank" rel="noreferrer">ICube Laboratory</a>. Previously an ML
              research intern at the CNRS.
            </p>
            <div className="hero-actions">
              <a href={RESUME_URL} target="_blank" rel="noreferrer" className="btn btn-solid">
                Download CV
              </a>
              <button type="button" className="btn" onClick={openContactEmail}>
                Email
              </button>
              <a href={LINKS.github} target="_blank" rel="noreferrer" className="btn btn-ghost">
                GitHub ↗
              </a>
              <a href={LINKS.linkedin} target="_blank" rel="noreferrer" className="btn btn-ghost">
                LinkedIn ↗
              </a>
            </div>
          </div>
          <p className="hero-caption mono">
            <strong>Fig. 1</strong> Compass needles around a wire carrying current{" "}
            {current > 0 ? "out of" : "into"} the page, at your cursor. |B| = μ₀I / 2πr.{" "}
            <span className="hide-touch">Click to reverse I.</span>
          </p>
        </section>

        <div className="wrap body-grid">
          <aside className="toc" aria-label="On this page">
            <ol>
              {SECTIONS.map((s, i) => (
                <li key={s.id} className={active === s.id ? "is-active" : ""}>
                  <a href={`#${s.id}`}>
                    <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                    {s.label}
                  </a>
                </li>
              ))}
            </ol>
          </aside>

          <div className="content">
            <Section id="about" n={1} title="About">
              <div className="about-grid">
                <div className="prose">
                  <p className="dropcap">
                    Hey, my name is Rayane Tayache and I&rsquo;m a first-year Master student in Data Science at
                    the University of Strasbourg, planning on graduating by June 2027.
                  </p>
                  <p>
                    I&rsquo;m currently working on Early Text Classification at ICube Laboratory until May 2026.
                    I previously interned as an ML Researcher at the CNRS and completed a semester exchange at the
                    Indian Institute of Technology, Bombay. I&rsquo;m open to chat about research, internship and
                    fellowship opportunities for 2026.
                  </p>
                  <p>
                    I love talking about game theory applications, books, and food options in the Kyoto area. I am
                    also a sucker for all sorts of adventurous activity recommendations, so feel free to{" "}
                    <button type="button" className="inline-link" onClick={openContactEmail}>
                      email me
                    </button>{" "}
                    or{" "}
                    <a href={LINKS.calendly} target="_blank" rel="noreferrer">
                      set up some time in my schedule
                    </a>
                    .
                  </p>
                </div>
                <figure className="portrait">
                  <Image src={portrait} alt="Portrait of Rayane Tayache" priority sizes="220px" />
                  <figcaption className="mono">Fig. 2 · The author.</figcaption>
                </figure>
              </div>

              <div className="keywords">
                <p className="mono keywords-title">Research interests</p>
                <ul>
                  {interests.map((k) => (
                    <li key={k}>{k}</li>
                  ))}
                </ul>
              </div>
            </Section>

            <Section id="research" n={2} title="Research & experience">
              <ol className="timeline">
                {workCards.map((w) => (
                  <li key={w.title + w.company} className="timeline-item">
                    <span className="timeline-period mono">{w.period.replace(" - ", " – ")}</span>
                    <div>
                      <h3 className="item-title">{w.title}</h3>
                      <p className="item-org">{w.company}</p>
                      {w.description ? <p className="item-desc">{w.description}</p> : null}
                      <ul className="tags mono">
                        {w.tags.map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  </li>
                ))}
              </ol>
            </Section>

            <Section id="projects" n={3} title="Selected projects">
              {projectAreas.map((area) => (
                <div key={area.id} className="project-group">
                  <h3 className="group-title">{area.label}</h3>
                  <ol className="refs">
                    {projectCards
                      .filter((p) => p.area === area.id)
                      .map((p) => {
                        projectIndex += 1;
                        return (
                          <li key={p.title} className="ref">
                            <span className="ref-num mono">[P{projectIndex}]</span>
                            <div>
                              <p className="ref-title">
                                <a href={p.href} target="_blank" rel="noreferrer">
                                  {p.title}
                                </a>
                              </p>
                              <p className="ref-desc">{p.description}</p>
                              <p className="ref-meta mono">
                                {p.tags.join(" · ")}
                                <span className="ref-links">
                                  <ExtLink href={p.href}>code</ExtLink>
                                  {p.external ? <ExtLink href={p.external}>demo</ExtLink> : null}
                                </span>
                              </p>
                            </div>
                          </li>
                        );
                      })}
                  </ol>
                </div>
              ))}
            </Section>

            <Section id="education" n={4} title="Education">
              <ol className="timeline">
                {education.map((e) => (
                  <li key={e.degree} className="timeline-item">
                    <span className="timeline-period mono">Class of {e.year}</span>
                    <div>
                      <h3 className="item-title">{e.degree}</h3>
                      <p className="item-org">{e.school}</p>
                      <p className="item-desc">{e.note}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="cert">
                <p className="mono keywords-title">Certifications</p>
                {certifications.map((c) => (
                  <div key={c.name} className="cert-row">
                    <span className="item-title">{c.name}</span>
                    <span className="item-org">{c.level}</span>
                    <span className="cert-score mono">{c.score}</span>
                  </div>
                ))}
              </div>
            </Section>

            <Section id="service" n={5} title="Service & leadership">
              <ol className="timeline">
                {leadershipCards.map((l) => (
                  <li key={l.title} className="timeline-item">
                    <span className="timeline-period mono">{l.period}</span>
                    <div>
                      <h3 className="item-title">{l.title}</h3>
                      <p className="item-org">{l.company}</p>
                      <p className="item-desc">{l.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Section>

            <Section id="elsewhere" n={6} title="Elsewhere">
              <div className="prose">
                <p>
                  Outside of school, I enjoy{" "}
                  {pastimes.map((p, i) => (
                    <span key={p}>
                      {i > 0 ? (i === pastimes.length - 1 ? " and " : ", ") : ""}
                      {p.toLowerCase()}
                    </span>
                  ))}
                  . I also keep a running list of things I want to do before I die, and I&rsquo;m always happy to
                  get recommendations for it.
                </p>
                <p>
                  <Link href="/bucketlist" className="arrow-link">
                    Read the List 100 →
                  </Link>
                </p>
              </div>
            </Section>
          </div>
        </div>
      </main>

      <Footer />
      <StyleSwitcher />
    </>
  );
}

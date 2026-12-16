import { useMemo, useRef, useState } from "react";
import Head from "next/head";
import Image from "next/image";
import dynamic from "next/dynamic";
import Header from "../src/components/Header";
import Footer from "../src/components/Footer";
import Section from "../src/components/Section";
import portrait from "../src/image/aWGznyT0.jpeg";
import { projectCards, workCards, leadershipCards } from "../src/data/cards";
import { links, interests, education, research, certifications } from "../src/data/profile";
import { RESUME_URL } from "../src/config/links";
import { openContactEmail } from "../src/utils/contact";

const FieldCanvas = dynamic(() => import("../src/components/FieldCanvas"), { ssr: false });

const FIELDS = {
  ml: "AI / ML",
  sys: "Systems",
  web: "Web",
};

function fieldOf(project) {
  const t = project.tags.join(" ");
  if (/AI|LLM|Deep Learning|NumPy/.test(t)) return "ml";
  if (/React|Next\.js/.test(t)) return "web";
  return "sys";
}

function Arrow() {
  return <span className="arrow" aria-hidden="true">↗</span>;
}

function Hero() {
  const hudRef = useRef(null);
  return (
    <section className="hero" aria-label="Introduction">
      <FieldCanvas hudRef={hudRef} />
      <div className="hero-grid">
        <div className="hero-copy">
          <p className="kicker">
            <span className="dot" aria-hidden="true" /> NLP Research Project @{" "}
            <a href={links.icube} target="_blank" rel="noreferrer">ICube Laboratory</a>
          </p>
          <h1 className="hero-name">
            Rayane
            <br />
            Tayache
          </h1>
          <p className="hero-lede">
            Master student in Data Science at the University of Strasbourg, working on early
            text classification. Previously an ML researcher at the CNRS and an exchange
            student at IIT Bombay.
          </p>
          <div className="hero-actions">
            <a className="btn btn-solid" href={RESUME_URL} target="_blank" rel="noreferrer">
              Download CV <Arrow />
            </a>
            <button type="button" className="btn" onClick={openContactEmail}>
              Email
            </button>
            <a className="btn" href={links.calendly} target="_blank" rel="noreferrer">
              Book 30 min <Arrow />
            </a>
          </div>
        </div>

        <aside className="hud" ref={hudRef} aria-hidden="true">
          <div className="hud-title">
            <span>FIG. 0</span>
            <span>lattice / gravitational well</span>
          </div>
          <dl>
            <dt>probe</dt>
            <dd>
              x <b data-k="x">+0.000</b> y <b data-k="y">+0.000</b>
            </dd>
            <dt>|Δ|max</dt>
            <dd><b data-k="d">0.0</b> px</dd>
            <dt>⟨E_k⟩</dt>
            <dd><b data-k="e">0.000</b></dd>
            <dt>pulses</dt>
            <dd><b data-k="n">0</b></dd>
            <dt>t</dt>
            <dd><b data-k="t">0.0</b> s</dd>
          </dl>
          <p className="hud-hint">move to bend the field · click to emit a pulse</p>
        </aside>
      </div>
      <a className="hero-scroll" href="#abstract">
        <span>↓</span> §01 Abstract
      </a>
    </section>
  );
}

function Abstract() {
  return (
    <Section id="abstract" n="01" title="Abstract">
      <div className="abstract">
        <div className="abstract-text">
          <p className="lead">
            Hey, my name is Rayane Tayache and I’m a first year Master student in Data Science at
            the{" "}
            <a href={links.unistra} target="_blank" rel="noreferrer">University of Strasbourg</a>,
            planning on graduating by June 2027.
          </p>
          <p>
            I’m currently working on Early Text Classification at ICube Laboratory until May 2026.
            I previously interned as an ML Researcher at the CNRS and completed a semester exchange
            at the Indian Institute of Technology, Bombay. I’m open to chat about research,
            internship and fellowship opportunities.
          </p>
          <p>
            Outside of school, I enjoy running 10k’s, alpine &amp; cross-country skiing and
            playing chess.
          </p>

          <dl className="meta">
            <dt>Keywords</dt>
            <dd>
              {interests.map((k) => (
                <span key={k} className="chip">{k}</span>
              ))}
            </dd>
            <dt>Education</dt>
            <dd>
              <ul className="edu">
                {education.map((e) => (
                  <li key={e.degree}>
                    <span className="edu-deg">
                      {e.degree} <span className="mono dim">{e.year}</span>
                    </span>
                    <span className="dim">
                      {e.school} · {e.note}
                    </span>
                  </li>
                ))}
              </ul>
            </dd>
          </dl>
        </div>

        <figure className="plate">
          <div className="plate-frame">
            <Image
              src={portrait}
              alt="Portrait of Rayane Tayache"
              sizes="(max-width: 900px) 60vw, 280px"
              placeholder="blur"
            />
            <span className="crop tl" /><span className="crop tr" />
            <span className="crop bl" /><span className="crop br" />
          </div>
          <figcaption>
            <span className="mono">PLATE 1.</span> R. Tayache, Strasbourg.
          </figcaption>
        </figure>
      </div>
    </Section>
  );
}

function Research() {
  return (
    <Section
      id="research"
      n="02"
      title="Research"
      aside="Lab work in NLP and machine learning."
    >
      <ol className="papers">
        {research.map((r) => (
          <li key={r.id} className="paper">
            <span className="paper-id mono">[{r.id}]</span>
            <div>
              <h3>{r.title}</h3>
              <p className="paper-venue">
                {r.role},{" "}
                {r.href ? (
                  <a href={r.href} target="_blank" rel="noreferrer">{r.org}</a>
                ) : (
                  r.org
                )}
              </p>
              <p className="paper-tags mono">
                {r.tags.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </p>
            </div>
            <span className="paper-date mono">{r.period}</span>
          </li>
        ))}
      </ol>
    </Section>
  );
}

function Projects() {
  const [filter, setFilter] = useState("all");
  const rows = useMemo(
    () =>
      projectCards
        .map((p, i) => ({ ...p, n: String(i + 1).padStart(2, "0"), field: fieldOf(p) }))
        .filter((p) => filter === "all" || p.field === filter),
    [filter]
  );
  const counts = useMemo(() => {
    const c = { all: projectCards.length };
    projectCards.forEach((p) => (c[fieldOf(p)] = (c[fieldOf(p)] || 0) + 1));
    return c;
  }, []);

  return (
    <Section
      id="projects"
      n="03"
      title="Projects"
      aside="A bunch of projects from the past couple of years. Some even have demos."
    >
      <div className="filters" role="group" aria-label="Filter projects">
        {[["all", "All"], ...Object.entries(FIELDS)].map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={`filter ${filter === k ? "is-on" : ""}`}
            aria-pressed={filter === k}
            onClick={() => setFilter(k)}
          >
            {label} <span className="mono dim">{counts[k] || 0}</span>
          </button>
        ))}
      </div>

      <div className="table" role="table" aria-label="Projects">
        <div className="tr th" role="row">
          <span role="columnheader">No.</span>
          <span role="columnheader">Project</span>
          <span role="columnheader">Stack</span>
          <span role="columnheader">Links</span>
        </div>
        {rows.map((p) => (
          <div className="tr" role="row" key={p.title}>
            <span className="mono dim" role="cell">{p.n}</span>
            <span role="cell" className="td-main">
              <a className="td-title" href={p.href} target="_blank" rel="noreferrer">
                {p.title}
              </a>
              <span className="td-desc">{p.description}</span>
            </span>
            <span role="cell" className="mono td-tags">
              {p.tags.join(" · ")}
            </span>
            <span role="cell" className="td-links mono">
              <a href={p.href} target="_blank" rel="noreferrer">code<Arrow /></a>
              {p.external && (
                <a href={p.external} target="_blank" rel="noreferrer">demo<Arrow /></a>
              )}
            </span>
          </div>
        ))}
      </div>
    </Section>
  );
}

function LogGroup({ label, items }) {
  return (
    <div className="log-group">
      <h3 className="log-label mono">{label}</h3>
      <ul className="log">
        {items.map((w) => (
          <li key={w.title + w.company}>
            <span className="log-date mono">{w.period}</span>
            <div>
              <p className="log-role">
                {w.title} <span className="dim">· {w.company}</span>
              </p>
              {w.description && <p className="log-desc">{w.description}</p>}
              <p className="log-tags mono">{w.tags.join(" · ")}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Record() {
  return (
    <Section
      id="record"
      n="04"
      title="Record"
      aside="Where I’ve worked, what I organised, and what I’ve certified."
    >
      <LogGroup label="Experience" items={workCards} />
      <LogGroup label="Leadership" items={leadershipCards} />
      <div className="log-group">
        <h3 className="log-label mono">Certifications</h3>
        <ul className="log">
          {certifications.map((c) => (
            <li key={c.name}>
              <span className="log-date mono">{c.score}</span>
              <div>
                <p className="log-role">
                  {c.name} <span className="dim">· {c.level}</span>
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

function Contact() {
  return (
    <Section id="contact" n="05" title="Contact">
      <p className="contact-big">
        I love talking about game theory applications, books, and food options in the Kyoto
        area. I’m also a sucker for adventurous activity recommendations.
      </p>
      <p className="contact-sub">
        Hit me up via email or set up some time in my schedule.
      </p>
      <ul className="contact-links mono">
        <li>
          <button type="button" onClick={openContactEmail}>email<Arrow /></button>
        </li>
        <li><a href={links.calendly} target="_blank" rel="noreferrer">schedule a chat<Arrow /></a></li>
        <li><a href={links.github} target="_blank" rel="noreferrer">github<Arrow /></a></li>
        <li><a href={links.linkedin} target="_blank" rel="noreferrer">linkedin<Arrow /></a></li>
        <li><a href={links.medium} target="_blank" rel="noreferrer">medium<Arrow /></a></li>
        <li><a href={links.instagram} target="_blank" rel="noreferrer">instagram<Arrow /></a></li>
      </ul>
    </Section>
  );
}

export default function Home() {
  return (
    <>
      <Head>
        <title>Rayane Tayache · Data Science &amp; NLP</title>
        <meta
          name="description"
          content="Rayane Tayache, MSc Data Science student at the University of Strasbourg working on early text classification at ICube Laboratory."
        />
      </Head>
      <Header />
      <main>
        <Hero />
        <Abstract />
        <Research />
        <Projects />
        <Record />
        <Contact />
      </main>
      <Footer />
    </>
  );
}

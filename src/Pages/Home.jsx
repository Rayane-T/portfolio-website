import Shell from "../organic/Shell";
import JellyPortrait from "../organic/JellyPortrait";
import portrait from "../image/aWGznyT0.jpeg";
import { profile } from "../data/profile";
import { projectCards, workCards, leadershipCards } from "../data/cards";
import { RESUME_URL } from "../config/links";

const research = workCards.filter((w) => /research/i.test(w.title));
const otherWork = workCards.filter((w) => !/research/i.test(w.title));
const featured = projectCards.slice(0, 5);
const more = projectCards.slice(5);
const tints = ["peach", "sage", "butter", "lilac", "peach"];

function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 12 12 4M6 4h6v6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Home({ isDarkMode, toggleDarkMode }) {
  const { links } = profile;
  return (
    <Shell isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} home>
      {/* Hero */}
      <section className="hero" aria-labelledby="hero-name">
        <div className="hero-text">
          <p className="eyebrow">
            <span className="pulse" aria-hidden="true" /> {profile.role} &middot;{" "}
            <a href={profile.lab.href} target="_blank" rel="noreferrer">{profile.lab.name}</a>
          </p>
          <h1 id="hero-name" className="display">
            Rayane <span className="soft-italic">Tayache</span>
          </h1>
          <p className="hero-lede">
            Master&rsquo;s student in Data Science at the University of Strasbourg, working on{" "}
            <mark>Early Text Classification</mark> at ICube Laboratory.
          </p>
          <div className="hero-actions">
            <a href={RESUME_URL} target="_blank" rel="noreferrer" className="btn btn-solid">
              Download CV
            </a>
            <a href={links.calendly} target="_blank" rel="noreferrer" className="btn btn-soft">
              Book 30 minutes
            </a>
          </div>
          <ul className="hero-links" aria-label="Elsewhere">
            <li><a href={links.github} target="_blank" rel="noreferrer">GitHub</a></li>
            <li><a href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
            <li><a href={links.medium} target="_blank" rel="noreferrer">Medium</a></li>
          </ul>
        </div>
        <figure className="hero-figure">
          <JellyPortrait src={portrait.src} alt="Portrait of Rayane Tayache" />
          <figcaption className="poke">poke me, gently</figcaption>
        </figure>
      </section>

      {/* About */}
      <section className="section about" id="about" aria-labelledby="about-title">
        <div className="section-head">
          <p className="eyebrow">01 &mdash; About</p>
          <h2 id="about-title" className="h2">A little about me</h2>
        </div>
        <div className="about-grid">
          <div className="prose">
            <p>
              Hey, my name is Rayane Tayache and I&rsquo;m a first year Master student in Data Science at{" "}
              <a href={links.university} target="_blank" rel="noreferrer">University of Strasbourg</a>,
              planning on graduating by June 2027. Outside of school, I enjoy running 10k&rsquo;s,
              alpine &amp; cross-country skiing and playing chess.
            </p>
            <p>
              I&rsquo;m currently working on Early Text Classification at ICube Laboratory until May 2026
              and I previously interned as a ML Researcher at the CNRS and completed a semester exchange
              at the Indian Institute of Technology, Bombay. I&rsquo;m open to chat about research,
              internship and fellowship opportunities for 2026.
            </p>
            <p>
              I love talking about game theory applications, books and about food options in the Kyoto
              area. I am also a sucker for all sorts of adventurous activities recommendation, so feel
              free to hit me up via email or set up some time in my schedule.
            </p>
          </div>
          <aside className="about-side">
            <div className="pebble pebble-sage">
              <h3 className="h3">Research interests</h3>
              <ul className="chips">
                {profile.interests.map((i) => (
                  <li key={i} className="chip">{i}</li>
                ))}
              </ul>
            </div>
            <div className="pebble pebble-butter">
              <h3 className="h3">Education</h3>
              <ul className="edu">
                {profile.education.map((e) => (
                  <li key={e.degree}>
                    <span className="edu-degree">{e.degree} <span className="muted">{e.year}</span></span>
                    <span className="edu-school">{e.school}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>

      {/* Research & experience */}
      <section className="section" id="research" aria-labelledby="research-title">
        <div className="section-head">
          <p className="eyebrow">02 &mdash; Research</p>
          <h2 id="research-title" className="h2">Research &amp; experience</h2>
        </div>
        <ol className="research">
          {research.map((r, i) => (
            <li key={r.title + r.company} className={`research-item tint-${i === 0 ? "peach" : "sage"}`}>
              <div className="research-when">
                {i === 0 && <span className="now">Now</span>}
                <span>{r.period}</span>
              </div>
              <div>
                <h3 className="h3">{r.title}</h3>
                <p className="research-org">{r.company}</p>
                {r.description && <p className="research-desc">{r.description}</p>}
                <ul className="tags">
                  {r.tags.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </div>
            </li>
          ))}
        </ol>

        <div className="two-col">
          <div>
            <h3 className="sub">Also</h3>
            <ul className="list">
              {otherWork.map((w) => (
                <li key={w.title + w.company}>
                  <div>
                    <span className="list-title">{w.title}</span>
                    <span className="list-org">{w.company}</span>
                    {w.description && <span className="list-desc">{w.description}</span>}
                  </div>
                  <span className="list-when">{w.period}</span>
                </li>
              ))}
            </ul>
          </div>
          <div id="leadership">
            <h3 className="sub">Leadership &amp; community</h3>
            <ul className="list">
              {leadershipCards.map((l) => (
                <li key={l.title}>
                  <div>
                    <span className="list-title">{l.title}</span>
                    <span className="list-org">{l.company}</span>
                    <span className="list-desc">{l.description}</span>
                  </div>
                  <span className="list-when">{l.period}</span>
                </li>
              ))}
            </ul>
            <h3 className="sub">Certifications</h3>
            <ul className="list">
              {profile.certifications.map((c) => (
                <li key={c.name}>
                  <div>
                    <span className="list-title">{c.name}</span>
                    <span className="list-org">{c.level}</span>
                  </div>
                  <span className="list-when score">{c.score}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Projects */}
      <section className="section" id="projects" aria-labelledby="projects-title">
        <div className="section-head">
          <p className="eyebrow">03 &mdash; Projects</p>
          <h2 id="projects-title" className="h2">Things I&rsquo;ve built &amp; studied</h2>
        </div>
        <ul className="cards">
          {featured.map((p, i) => (
            <li key={p.title} className={`card tint-${tints[i % tints.length]}${i === 0 ? " card-wide" : ""}`}>
              <a href={p.href} target="_blank" rel="noreferrer" className="card-link">
                <span className="card-blob" aria-hidden="true" />
                <h3 className="h3">{p.title} <Arrow /></h3>
                <p>{p.description}</p>
                <ul className="tags">
                  {p.tags.map((t) => <li key={t}>{t}</li>)}
                </ul>
              </a>
            </li>
          ))}
        </ul>

        <h3 className="sub">More from the workshop</h3>
        <ul className="more">
          {more.map((p) => (
            <li key={p.title}>
              <a href={p.href} target="_blank" rel="noreferrer">
                <span className="more-title">{p.title}</span>
                <span className="more-desc">{p.description}</span>
                <span className="more-tags">{p.tags.join(" · ")}</span>
                <Arrow />
              </a>
              {p.external && (
                <a className="more-demo" href={p.external} target="_blank" rel="noreferrer">demo</a>
              )}
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}

import React from "react";
import Image from "next/image";
import Link from "next/link";
import portrait from "../image/aWGznyT0.jpeg";
import NewtonsCradle from "../components/NewtonsCradle";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import { projectCards, workCards, leadershipCards } from "../data/cards";
import { RESUME_URL } from "../config/links";
import { openContactEmail } from "../utils/contact";

const interests = ["Natural Language Processing", "Time Series Forecasting", "Financial Markets"];

const education = [
  {
    degree: "MSc, Data Science",
    school: "University of Strasbourg",
    period: "expected June 2027",
  },
  {
    degree: "BSc, Computer Science",
    school: "University of Strasbourg, with a semester exchange at IIT Bombay",
    period: "2025",
  },
];

function Entry({ title, where, period, description, tags, href, external }) {
  return (
    <li className="entry">
      <div className="entry-head">
        <span className="entry-title">
          {href ? (
            <a href={href} target="_blank" rel="noreferrer">
              {title}
            </a>
          ) : (
            title
          )}
          {where ? <span className="entry-where">, {where}</span> : null}
        </span>
        {period ? <span className="entry-period">{period}</span> : null}
      </div>
      {description ? <p className="entry-desc">{description}</p> : null}
      {(tags && tags.length) || external ? (
        <p className="entry-meta">
          {tags ? tags.join(" · ") : null}
          {external ? (
            <>
              {tags ? " · " : null}
              <a href={external} target="_blank" rel="noreferrer">
                demo
              </a>
            </>
          ) : null}
        </p>
      ) : null}
    </li>
  );
}

export default function Home({ isDarkMode, toggleDarkMode }) {
  return (
    <div className="page">
      <SiteHeader isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />

      <main>
        <section className="intro" id="about">
          <div className="intro-head">
            <div className="intro-id">
              <Image src={portrait} alt="Portrait of Rayane Tayache" className="portrait" priority />
              <div>
                <h1>Rayane Tayache</h1>
                <p className="role">
                  MSc student in Data Science, University of Strasbourg
                  <br />
                  NLP research project at{" "}
                  <a href="https://icube.unistra.fr" target="_blank" rel="noreferrer">
                    ICube Laboratory
                  </a>
                </p>
              </div>
            </div>

            <p className="links">
              <button type="button" className="linklike" onClick={openContactEmail}>
                Email
              </button>
              <span aria-hidden="true"> / </span>
              <a href={RESUME_URL} target="_blank" rel="noreferrer">
                CV
              </a>
              <span aria-hidden="true"> / </span>
              <a href="https://github.com/Rayane-T" target="_blank" rel="noreferrer">
                GitHub
              </a>
              <span aria-hidden="true"> / </span>
              <a href="https://www.linkedin.com/in/rayanetayache/" target="_blank" rel="noreferrer">
                LinkedIn
              </a>
              <span aria-hidden="true"> / </span>
              <a href="https://medium.com/@rayane.tayache" target="_blank" rel="noreferrer">
                Medium
              </a>
              <span aria-hidden="true"> / </span>
              <a href="https://calendly.com/rayane-tayache/30min" target="_blank" rel="noreferrer">
                Schedule a chat
              </a>
            </p>
          </div>

          <NewtonsCradle />

          <div className="intro-body">
            <p>
              I&rsquo;m a first-year Master&rsquo;s student in Data Science at the{" "}
              <a href="https://en.unistra.fr/" target="_blank" rel="noreferrer">
                University of Strasbourg
              </a>
              , planning to graduate in June 2027. I&rsquo;m currently working on{" "}
              <strong>early text classification</strong> at ICube Laboratory until May 2026.
              Previously, I interned as an ML researcher at the CNRS and completed a semester
              exchange at the Indian Institute of Technology, Bombay.
            </p>
            <p>
              I&rsquo;m open to chat about research, internship and fellowship opportunities for
              2026.
            </p>
          </div>
        </section>

        <section id="interests">
          <h2>Research interests</h2>
          <p className="inline-list">{interests.join(" · ")}</p>
        </section>

        <section id="education">
          <h2>Education</h2>
          <ul className="entries">
            {education.map((e) => (
              <Entry key={e.degree} title={e.degree} where={e.school} period={e.period} />
            ))}
          </ul>
        </section>

        <section id="experience">
          <h2>Experience</h2>
          <ul className="entries">
            {workCards.map((w) => (
              <Entry
                key={w.title + w.company}
                title={w.title}
                where={w.company}
                period={w.period}
                description={w.description}
                tags={w.tags}
              />
            ))}
          </ul>
        </section>

        <section id="projects">
          <h2>Projects</h2>
          <ul className="entries">
            {projectCards.map((p) => (
              <Entry
                key={p.title}
                title={p.title}
                description={p.description}
                tags={p.tags}
                href={p.href}
                external={p.external}
              />
            ))}
          </ul>
        </section>

        <section id="service">
          <h2>Service &amp; volunteering</h2>
          <ul className="entries">
            {leadershipCards.map((l) => (
              <Entry
                key={l.title}
                title={l.title}
                where={l.company}
                period={l.period}
                description={l.description}
              />
            ))}
          </ul>
        </section>

        <section id="misc">
          <h2>Miscellaneous</h2>
          <p>
            Outside of school, I enjoy running 10k&rsquo;s, alpine and cross-country skiing, and
            playing chess. I love talking about game theory applications, books, and food options in
            the Kyoto area, and I&rsquo;m a sucker for adventurous activity recommendations. There
            is also a <Link href="/bucketlist">bucket list</Link>, if you have suggestions.
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

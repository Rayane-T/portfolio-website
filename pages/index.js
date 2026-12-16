import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import portrait from "../src/image/aWGznyT0.jpeg";
import BouncyBall from "../src/components/BouncyBall";
import { profile, education, certifications, pastimes } from "../src/data/profile";
import { projectCards, workCards, leadershipCards } from "../src/data/cards";
import { openContactEmail } from "../src/utils/contact";

const research = workCards.filter((w) =>
  /research/i.test(w.title)
);
const otherWork = workCards.filter((w) => !research.includes(w));

function Section({ id, title, children }) {
  return (
    <section id={id} className="section">
      <h2>
        <span data-solid>{title}</span>
      </h2>
      {children}
    </section>
  );
}

function Entry({ title, href, meta, period, children }) {
  return (
    <li className="entry" data-solid>
      <div className="entry-head">
        <span className="entry-title">
          {href ? (
            <a href={href} target="_blank" rel="noreferrer">
              {title}
            </a>
          ) : (
            title
          )}
          {meta ? <span className="entry-meta">, {meta}</span> : null}
        </span>
        {period ? <span className="entry-period">{period}</span> : null}
      </div>
      {children ? <div className="entry-body">{children}</div> : null}
    </li>
  );
}

export default function Home() {
  const { links } = profile;

  return (
    <>
      <Head>
        <title>Rayane Tayache</title>
        <meta
          name="description"
          content="Rayane Tayache, MSc student in Data Science at the University of Strasbourg working on Early Text Classification at ICube Laboratory."
        />
      </Head>

      <BouncyBall />

      <main className="page">
        <header className="header">
          <Image
            src={portrait}
            alt="Portrait of Rayane Tayache"
            className="portrait"
            width={132}
            height={132}
            priority
            data-solid
          />
          <div className="header-text">
            <h1>
              <span data-solid data-ball-start>
                {profile.name}
              </span>
            </h1>
            <p className="role" data-solid>
              {profile.role}
              <br />
              {profile.current.text}{" "}
              <a href={profile.current.labHref} target="_blank" rel="noreferrer">
                {profile.current.lab}
              </a>
            </p>
            <p className="links" data-solid>
              <button type="button" className="linklike" onClick={openContactEmail}>
                Email
              </button>
              <span aria-hidden="true"> / </span>
              <a href={links.cv} target="_blank" rel="noreferrer">CV</a>
              <span aria-hidden="true"> / </span>
              <a href={links.github} target="_blank" rel="noreferrer">GitHub</a>
              <span aria-hidden="true"> / </span>
              <a href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              <span aria-hidden="true"> / </span>
              <a href={links.medium} target="_blank" rel="noreferrer">Medium</a>
            </p>
          </div>
        </header>

        <Section id="about" title="About">
          <p data-solid>
            I&rsquo;m a first-year Master&rsquo;s student in Data Science at the{" "}
            <a href="https://en.unistra.fr/" target="_blank" rel="noreferrer">
              University of Strasbourg
            </a>
            , planning to graduate in June 2027. I&rsquo;m currently working on Early Text
            Classification at{" "}
            <a href={profile.current.labHref} target="_blank" rel="noreferrer">
              ICube Laboratory
            </a>{" "}
            until May 2026. Before that I interned as an ML researcher at the CNRS and spent
            a semester on exchange at the Indian Institute of Technology, Bombay.
          </p>
          <p data-solid>
            I&rsquo;m open to chat about research, internship and fellowship opportunities. Feel
            free to{" "}
            <button type="button" className="linklike" onClick={openContactEmail}>
              email me
            </button>{" "}
            or{" "}
            <a href={links.calendly} target="_blank" rel="noreferrer">
              book a slot in my calendar
            </a>
            .
          </p>
          <p className="interests" data-solid>
            <span className="label">Interests:</span> {profile.interests.join(" · ")}
          </p>
        </Section>

        <Section id="research" title="Research">
          <ul className="entries">
            {research.map((w) => (
              <Entry key={w.title} title={w.title} meta={w.company} period={w.period}>
                {w.description}
                <span className="tags">{w.tags.join(", ")}</span>
              </Entry>
            ))}
          </ul>
        </Section>

        <Section id="education" title="Education">
          <ul className="entries">
            {education.map((e) => (
              <Entry key={e.degree} title={e.degree} meta={e.school} period={e.period} />
            ))}
          </ul>
        </Section>

        <Section id="projects" title="Projects">
          <ul className="entries">
            {projectCards.map((p) => (
              <Entry key={p.title} title={p.title} href={p.href}>
                {p.description}
                {p.external ? (
                  <>
                    {" "}
                    <a href={p.external} target="_blank" rel="noreferrer">
                      [demo]
                    </a>
                  </>
                ) : null}
                <span className="tags">{p.tags.join(", ")}</span>
              </Entry>
            ))}
          </ul>
        </Section>

        <Section id="experience" title="Other experience">
          <ul className="entries">
            {otherWork.map((w) => (
              <Entry key={w.title} title={w.title} meta={w.company} period={w.period}>
                {w.description || null}
              </Entry>
            ))}
          </ul>
        </Section>

        <Section id="service" title="Service">
          <ul className="entries">
            {leadershipCards.map((l) => (
              <Entry key={l.title} title={l.title} meta={l.company} period={l.period}>
                {l.description}
              </Entry>
            ))}
          </ul>
        </Section>

        <Section id="certifications" title="Certifications">
          <ul className="entries">
            {certifications.map((c) => (
              <Entry key={c.name} title={c.name} meta={c.detail} period={c.score} />
            ))}
          </ul>
        </Section>

        <Section id="misc" title="Miscellaneous">
          <p data-solid>
            {pastimes} I also keep a <Link href="/bucketlist">bucket list</Link>; recommendations
            are welcome.
          </p>
        </Section>

        <footer className="footer" data-solid>
          <p>
            &copy; 2026 Rayane Tayache &middot;{" "}
            <a href={links.github + "/portfolio-website"} target="_blank" rel="noreferrer">
              source
            </a>
          </p>
          <p className="footnote">
            The red ball obeys Newtonian mechanics, approximately. You can pick it up and
            throw it.
          </p>
        </footer>
      </main>
    </>
  );
}

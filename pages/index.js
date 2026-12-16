import Head from "next/head";
import Link from "next/link";
import DiffusionPortrait from "../src/components/DiffusionPortrait";
import Footer from "../src/components/Footer";
import { projectCards, workCards, leadershipCards } from "../src/data/cards";
import { certifications, education, interests, pastimes, projectAreas } from "../src/data/profile";
import { LINKS, RESUME_URL } from "../src/config/links";
import { openContactEmail } from "../src/utils/contact";

const Ext = ({ href, children }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

export default function Home() {
  return (
    <>
      <Head>
        <title>Rayane Tayache</title>
        <meta
          name="description"
          content="Rayane Tayache, MSc Data Science student at the University of Strasbourg, working on Early Text Classification at ICube Laboratory."
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main className="page">
        <header className="intro">
          <div className="intro-head">
            <h1>Rayane Tayache</h1>
            <p className="role">
              MSc student in Data Science
              <br />
              <Ext href={LINKS.unistra}>University of Strasbourg</Ext>
            </p>
          </div>

          <div className="intro-body">
            <p>
              Hey, my name is Rayane Tayache and I&rsquo;m a first-year Master student in Data Science at the
              University of Strasbourg, planning on graduating by June 2027.
            </p>
            <p>
              I&rsquo;m currently working on <em>Early Text Classification</em> at{" "}
              <Ext href={LINKS.icube}>ICube Laboratory</Ext> until May 2026. I previously interned as an ML
              Researcher at the CNRS and completed a semester exchange at the Indian Institute of Technology,
              Bombay. I&rsquo;m open to chat about research, internship and fellowship opportunities for 2026.
            </p>
            <p>
              I love talking about game theory applications, books, and food options in the Kyoto area. I am also
              a sucker for all sorts of adventurous activity recommendations, so feel free to{" "}
              <button type="button" className="linklike" onClick={openContactEmail}>
                email me
              </button>{" "}
              or <Ext href={LINKS.calendly}>set up some time in my schedule</Ext>.
            </p>

            <p className="links">
              <button type="button" className="linklike" onClick={openContactEmail}>
                Email
              </button>
              {" / "}
              <Ext href={RESUME_URL}>CV</Ext>
              {" / "}
              <Ext href={LINKS.github}>GitHub</Ext>
              {" / "}
              <Ext href={LINKS.linkedin}>LinkedIn</Ext>
              {" / "}
              <Ext href={LINKS.medium}>Medium</Ext>
            </p>
          </div>

          <DiffusionPortrait />
        </header>

        <section id="research">
          <h2>Research</h2>
          <p>
            My interests are in {interests.slice(0, -1).join(", ").toLowerCase()} and{" "}
            {interests[interests.length - 1].toLowerCase()}.
          </p>
        </section>

        <section id="experience">
          <h2>Experience</h2>
          <ul className="dated">
            {workCards.map((w) => (
              <li key={w.title + w.company}>
                <span className="date">{w.period.replace(" - ", " – ")}</span>
                <span>
                  <strong>{w.title}</strong>, {w.company}
                  {w.description ? <span className="desc">{w.description.replace(/\.$/, "")}.</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section id="projects">
          <h2>Projects</h2>
          {projectAreas.map((area) => (
            <div key={area.id} className="group">
              <h3>{area.label}</h3>
              <ul className="plain">
                {projectCards
                  .filter((p) => p.area === area.id)
                  .map((p) => (
                    <li key={p.title}>
                      <strong>{p.title}</strong>. {p.description}{" "}
                      <span className="refs">
                        [<Ext href={p.href}>code</Ext>]
                        {p.external ? (
                          <>
                            {" "}
                            [<Ext href={p.external}>demo</Ext>]
                          </>
                        ) : null}
                      </span>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </section>

        <section id="education">
          <h2>Education</h2>
          <ul className="dated">
            {education.map((e) => (
              <li key={e.degree}>
                <span className="date">{`20${e.year.slice(1)}`}</span>
                <span>
                  <strong>{e.degree}</strong>, {e.school}
                  <span className="desc">{e.note}.</span>
                </span>
              </li>
            ))}
          </ul>
          {certifications.map((c) => (
            <p key={c.name} className="small">
              {c.name}: {c.score} ({c.level}).
            </p>
          ))}
        </section>

        <section id="service">
          <h2>Service</h2>
          <ul className="dated">
            {leadershipCards.map((l) => (
              <li key={l.title}>
                <span className="date">{l.period}</span>
                <span>
                  <strong>{l.title}</strong>, {l.company}
                  <span className="desc">{l.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section id="misc">
          <h2>Misc</h2>
          <p>
            Outside of school, I enjoy {pastimes.slice(0, -1).map((p) => p.toLowerCase()).join(", ")} and{" "}
            {pastimes[pastimes.length - 1].toLowerCase()}. I also keep a{" "}
            <Link href="/bucketlist">list of 100 things</Link> I want to do before I die; recommendations welcome.
          </p>
        </section>
      </main>

      <Footer />
    </>
  );
}

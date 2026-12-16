import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import DoublePendulum from "../src/components/DoublePendulum";
import EmailLink from "../src/components/EmailLink";
import Footer from "../src/components/Footer";
import { projectCards, workCards, leadershipCards } from "../src/data/cards";
import portrait from "../src/image/aWGznyT0.jpeg";

const education = [
  {
    degree: "MSc in Data Science",
    place: "University of Strasbourg",
    period: "Expected June 2027",
  },
  {
    degree: "BSc in Computer Science",
    place: "University of Strasbourg, with a semester exchange at IIT Bombay",
    period: "2025",
  },
];

const interests = ["Natural Language Processing", "Time Series Forecasting", "Financial Markets"];

function Entry({ period, title, where, children }) {
  return (
    <li className="entry">
      <span className="entry__when">{period}</span>
      <div className="entry__what">
        <span className="entry__title">{title}</span>
        {where && <span className="entry__where">, {where}</span>}
        {children}
      </div>
    </li>
  );
}

export default function Home() {
  return (
    <>
      <Head>
        <title>Rayane Tayache</title>
        <meta
          name="description"
          content="Rayane Tayache, MSc student in Data Science at the University of Strasbourg, working on early text classification at ICube Laboratory."
        />
      </Head>

      <main className="page">
        <header className="masthead">
          <div className="masthead__id">
            <Image src={portrait} alt="Portrait of Rayane Tayache" className="portrait" priority />
            <h1>Rayane Tayache</h1>
            <p className="role">
              MSc student in Data Science, <a href="https://en.unistra.fr/">University of Strasbourg</a>
              <br />
              NLP research project at <a href="https://icube.unistra.fr">ICube Laboratory</a>
            </p>
            <p className="links">
              <EmailLink /> · <a href="/resume.pdf">CV</a> ·{" "}
              <a href="https://github.com/Rayane-T">GitHub</a> ·{" "}
              <a href="https://www.linkedin.com/in/rayanetayache/">LinkedIn</a> ·{" "}
              <a href="https://medium.com/@rayane.tayache">Medium</a> ·{" "}
              <a href="https://calendly.com/rayane-tayache/30min">Book a chat</a>
            </p>
          </div>
          <DoublePendulum />
        </header>

        <section id="about">
          <h2>About</h2>
          <p>
            I&rsquo;m a first-year Master&rsquo;s student in Data Science at the University of
            Strasbourg, planning to graduate in June 2027. I&rsquo;m currently working on{" "}
            <strong>early text classification</strong> at ICube Laboratory until May 2026. I
            previously interned as an ML researcher at the CNRS and completed a semester exchange
            at the Indian Institute of Technology Bombay.
          </p>
          <p>
            I&rsquo;m open to chat about research, internship and fellowship opportunities for
            2026. I love talking about game theory applications, books, and food options in the
            Kyoto area, and I&rsquo;m a sucker for adventurous activity recommendations. Outside of
            school I run 10k&rsquo;s, go alpine and cross-country skiing, and play chess. Feel free
            to <EmailLink>write to me</EmailLink> or{" "}
            <a href="https://calendly.com/rayane-tayache/30min">set up some time</a>.
          </p>
        </section>

        <section id="interests">
          <h2>Research interests</h2>
          <p>{interests.join(" · ")}</p>
        </section>

        <section id="education">
          <h2>Education</h2>
          <ul className="entries">
            {education.map((e) => (
              <Entry key={e.degree} period={e.period} title={e.degree} where={e.place} />
            ))}
          </ul>
        </section>

        <section id="experience">
          <h2>Research &amp; experience</h2>
          <ul className="entries">
            {workCards.map((w) => (
              <Entry key={w.title + w.period} period={w.period} title={w.title} where={w.company}>
                {w.description && <p className="entry__desc">{w.description.replace(/\.$/, "")}.</p>}
              </Entry>
            ))}
          </ul>
        </section>

        <section id="projects">
          <h2>Selected projects</h2>
          <ol className="projects">
            {projectCards.map((p) => (
              <li key={p.title}>
                <span className="entry__title">{p.title}</span>. {p.description.replace(/\.$/, "")}.{" "}
                <span className="refs">
                  [<a href={p.href}>code</a>]
                  {p.external && (
                    <>
                      {" "}
                      [<a href={p.external}>demo</a>]
                    </>
                  )}
                </span>
                <span className="tags">{p.tags.join(", ")}</span>
              </li>
            ))}
          </ol>
        </section>

        <section id="service">
          <h2>Service &amp; leadership</h2>
          <ul className="entries">
            {leadershipCards.map((l) => (
              <Entry key={l.title} period={l.period} title={l.title} where={l.company}>
                <p className="entry__desc">{l.description}</p>
              </Entry>
            ))}
          </ul>
        </section>

        <section id="certifications">
          <h2>Certifications</h2>
          <ul className="entries">
            <Entry period="English" title="TOEIC (ETS)" where="955/990, C1 level equivalent" />
          </ul>
        </section>

        <section id="misc">
          <h2>Miscellaneous</h2>
          <p>
            A list of <Link href="/bucketlist">things I want to do before I die</Link>.
            Recommendations welcome.
          </p>
        </section>

        <Footer />
      </main>
    </>
  );
}

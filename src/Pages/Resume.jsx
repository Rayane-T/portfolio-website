import Shell from "../organic/Shell";
import { RESUME_URL, RESUME_EMBED_URL } from "../config/links";

export default function Resume({ isDarkMode, toggleDarkMode }) {
  return (
    <Shell isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} home={false}>
      <section className="section page-head">
        <p className="eyebrow">Curriculum vitae</p>
        <h1 className="display display-sm">Resume</h1>
        <p className="hero-lede">Open the latest version hosted on Google Drive.</p>
        <div className="hero-actions">
          <a href={RESUME_URL} target="_blank" rel="noreferrer" className="btn btn-solid">Open resume</a>
        </div>
      </section>
      {RESUME_EMBED_URL && (
        <section className="section">
          <div className="resume-frame">
            <iframe title="Resume preview" src={RESUME_EMBED_URL} allow="autoplay" />
          </div>
        </section>
      )}
    </Shell>
  );
}

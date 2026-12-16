export default function Section({ id, n, title, aside, children }) {
  return (
    <section id={id} className="section" aria-labelledby={`${id}-h`}>
      <div className="section-label">
        <span className="section-n">§{n}</span>
        <h2 id={`${id}-h`}>{title}</h2>
        {aside && <p className="section-aside">{aside}</p>}
      </div>
      <div className="section-body">{children}</div>
    </section>
  );
}

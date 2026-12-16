import Nav from "./Nav";
import Footer from "./Footer";

export default function Shell({ children, isDarkMode, toggleDarkMode, home }) {
  return (
    <div className="page">
      <div className="ambient" aria-hidden="true">
        <span className="amb amb-1" />
        <span className="amb amb-2" />
        <span className="amb amb-3" />
      </div>
      <a className="skip" href="#main">Skip to content</a>
      <Nav isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} home={home} />
      <main id="main">{children}</main>
      <Footer />
    </div>
  );
}

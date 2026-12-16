import { useEffect, useState } from "react";
import Link from "next/link";

const NAV = [
  ["01", "Abstract", "/#abstract"],
  ["02", "Research", "/#research"],
  ["03", "Projects", "/#projects"],
  ["04", "Record", "/#record"],
  ["05", "Contact", "/#contact"],
];

function useStrasbourgClock() {
  const [time, setTime] = useState("--:--");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return time;
}

export default function Header() {
  const time = useStrasbourgClock();
  return (
    <header className="topbar">
      <Link href="/" className="brand" aria-label="Rayane Tayache, home">
        <span className="brand-mark">RT</span>
        <span className="brand-sub">/ data science · nlp</span>
      </Link>
      <nav className="topnav" aria-label="Sections">
        {NAV.map(([n, label, href]) => (
          <Link key={n} href={href}>
            <span className="topnav-n">§{n}</span>
            <span className="topnav-l">{label}</span>
          </Link>
        ))}
      </nav>
      <div className="clock" title="Local time in Strasbourg">
        STR <span>{time}</span>
      </div>
    </header>
  );
}

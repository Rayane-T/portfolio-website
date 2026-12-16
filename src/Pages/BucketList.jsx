import Shell from "../organic/Shell";

// [status, item]: ✓ done, ✗ not yet, ~ ongoing
const ITEMS = [
  ["✓", "Live in another country"],
  ["✗", "Live on an island"],
  ["✗", "Ride a horse in Mongolia"],
  ["✗", "Atteign Body Prime"],
  ["✗", "Surf in Hawaii"],
  ["✗", "Scuba dive"],
  ["✗", "Run a marathon"],
  ["✗", "Do a Ö till ö"],
  ["✗", "Do an Iron Man"],
  ["✗", "Do a Norsemen"],
  ["✗", "Swim ten kilometers"],
  ["✓", "Be in a submarine"],
  ["✗", "Launch a hackathon"],
  ["✓", "Go on a trip overseas with friends"],
  ["✗", "Become a parent"],
  ["✗", "Learn Russian, Mandarin Chinese, Spanish and German (~25% done)"],
  ["✗", "Start a company"],
  ["✗", "Get a PhD (in CS, Neuroscience, or Psychology)"],
  ["✗", "Teach a university course"],
  ["✗", "Read 1000 books (~3% done)"],
  ["✗", "Spend at least a month in Western Africa"],
  ["✗", "Hitchhike across Africa"],
  ["✗", "Travel Eastern Europe"],
  ["✗", "Travel across India"],
  ["✗", "Do stand-up"],
  ["✗", "Zero gravity"],
  ["✗", "Learn to play a music instrument"],
  ["✗", "Learn to salsa"],
  ["✗", "See auroras"],
  ["✗", "Camp in a desert"],
  ["✗", "Sleep outside on the beach, under the sky"],
  ["✓", "Sleep in a castle"],
  ["✓", "Take a walk in the rain"],
  ["✗", "Create my own programming language"],
  ["✗", "Visit 100 countries (~8% done)"],
  ["✗", "Visit Sicily"],
  ["✗", "Visit Tokyo"],
  ["✗", "Visit Nordic countries"],
  ["✗", "Travel across south america"],
  ["✗", "Stay with an Amazonian tribe"],
  ["✗", "Visit Mecca"],
  ["✗", "See Kashmir"],
  ["✗", "Travel around Eastern Europe"],
  ["✗", "Eat sushi in Japan"],
  ["✗", "Drink vodka in Russia"],
  ["✗", "Sail around the Caribbean"],
  ["✗", "Visit South Omo valley, Ethiopia"],
  ["✗", "Go to South Pole or North Pole"],
  ["✗", "Climb Great Pyramid of Giza, Egypt"],
  ["✗", "Climb Great wall, China"],
  ["✗", "Hike Mont Blanc"],
  ["✗", "Hike to Everest base camp"],
  ["✗", "Reed Dance, Swaziland"],
  ["✗", "Ramadan in Morocco"],
  ["✗", "Carnival in Brazil"],
  ["✗", "Watch a Broadway show in New York"],
  ["✗", "Pashut Festival, Israel"],
  ["✗", "Laos new year"],
  ["✗", "Watch bullfight in Spain"],
  ["✗", "Speak at TEDx"],
  ["✓", "See a comet"],
  ["✗", "Meet Dalai Lama"],
  ["~", "Be awesome"],
  ["~", "Be kind"],
  ["~", "Succeed life"],
];

const label = { "✓": "done", "✗": "not yet", "~": "ongoing" };

export default function BucketList({ isDarkMode, toggleDarkMode }) {
  return (
    <Shell isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} home={false}>
      <section className="section page-head">
        <p className="eyebrow">Side quest</p>
        <h1 className="display display-sm">List 100</h1>
        <p className="hero-lede">
          Things I want to do before I die. Please let me know if you have any recommendation.
        </p>
        <p className="muted">Progress as of Apr 8, 2023: 4.25/65.</p>
      </section>
      <section className="section">
        <ol className="bucket">
          {ITEMS.map(([s, t]) => (
            <li key={t} className={`bucket-item is-${label[s].replace(" ", "-")}`}>
              <span className="bucket-mark" aria-label={label[s]}>{s}</span>
              {t}
            </li>
          ))}
        </ol>
      </section>
    </Shell>
  );
}

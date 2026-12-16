import Head from "next/head";
import Link from "next/link";

const ITEMS = [
  ["done", "Live in another country"],
  ["todo", "Live on an island"],
  ["todo", "Ride a horse in Mongolia"],
  ["todo", "Atteign Body Prime"],
  ["todo", "Surf in Hawaii"],
  ["todo", "Scuba dive"],
  ["todo", "Run a marathon"],
  ["todo", "Do a Ö till ö"],
  ["todo", "Do an Iron Man"],
  ["todo", "Do a Norsemen"],
  ["todo", "Swim ten kilometers"],
  ["done", "Be in a submarine"],
  ["todo", "Launch a hackathon"],
  ["done", "Go on a trip overseas with friends"],
  ["todo", "Become a parent"],
  ["todo", "Learn Russian, Mandarin Chinese, Spanish and German (~25% done)"],
  ["todo", "Start a company"],
  ["todo", "Get a PhD (in CS, Neuroscience, or Psychology)"],
  ["todo", "Teach a university course"],
  ["todo", "Read 1000 books (~3% done)"],
  ["todo", "Spend at least a month in Western Africa"],
  ["todo", "Hitchhike across Africa"],
  ["todo", "Travel Eastern Europe"],
  ["todo", "Travel across India"],
  ["todo", "Do stand-up"],
  ["todo", "Zero gravity"],
  ["todo", "Learn to play a music instrument"],
  ["todo", "Learn to salsa"],
  ["todo", "See auroras"],
  ["todo", "Camp in a desert"],
  ["todo", "Sleep outside on the beach, under the sky"],
  ["done", "Sleep in a castle"],
  ["done", "Take a walk in the rain"],
  ["todo", "Create my own programming language"],
  ["todo", "Visit 100 countries (~8% done)"],
  ["todo", "Visit Sicily"],
  ["todo", "Visit Tokyo"],
  ["todo", "Visit Nordic countries"],
  ["todo", "Travel across south america"],
  ["todo", "Stay with an Amazonian tribe"],
  ["todo", "Visit Mecca"],
  ["todo", "See Kashmir"],
  ["todo", "Travel around Eastern Europe"],
  ["todo", "Eat sushi in Japan"],
  ["todo", "Drink vodka in Russia"],
  ["todo", "Sail around the Caribbean"],
  ["todo", "Visit South Omo valley, Ethiopia"],
  ["todo", "Go to South Pole or North Pole"],
  ["todo", "Climb Great Pyramid of Giza, Egypt"],
  ["todo", "Climb Great wall, China"],
  ["todo", "Hike Mont Blanc"],
  ["todo", "Hike to Everest base camp"],
  ["todo", "Reed Dance, Swaziland"],
  ["todo", "Ramadan in Morocco"],
  ["todo", "Carnival in Brazil"],
  ["todo", "Watch a Broadway show in New York"],
  ["todo", "Pashut Festival, Israel"],
  ["todo", "Laos new year"],
  ["todo", "Watch bullfight in Spain"],
  ["todo", "Speak at TEDx"],
  ["done", "See a comet"],
  ["todo", "Meet Dalai Lama"],
  ["ongoing", "Be awesome"],
  ["ongoing", "Be kind"],
  ["ongoing", "Succeed life"],
];

const MARK = { done: "✓", todo: "✗", ongoing: "~" };

export default function BucketList() {
  return (
    <>
      <Head>
        <title>List 100 | Rayane Tayache</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <main className="page">
        <p className="back">
          <Link href="/">&larr; Rayane Tayache</Link>
        </p>
        <h1>List 100</h1>
        <p>Things I want to do before I die. Please let me know if you have any recommendation.</p>
        <p className="muted">Progress as of Apr 8, 2023: 4.25/65.</p>
        <ol className="bucket">
          {ITEMS.map(([status, text]) => (
            <li key={text} className={status}>
              <span className="mark" aria-label={status}>{MARK[status]}</span> {text}
            </li>
          ))}
        </ol>
      </main>
    </>
  );
}

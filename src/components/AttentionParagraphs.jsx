import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import s from "./AttentionParagraphs.module.css";

/*
 * A toy self-attention layer over the About Me paragraphs.
 *
 * Every word is a token. Hovering (or tapping) a token draws arcs to the
 * tokens it attends to, with line weight and highlight proportional to the
 * softmax weight. The "model" is hand-made: a few heads with simple scoring
 * rules that mimic head types seen in real transformers (topic, previous
 * token, attention sink) plus one that is only interested in food.
 */

// Same text and markup as the original About Me paragraphs.
const PARAGRAPHS = [
  {
    className: "hero--fp",
    segments: [
      "Hey, my name is ",
      { cls: "name", text: "Rayane Tayache" },
      " and I’m a first year Master student in Data Science at ",
      { href: "https://en.unistra.fr/", cls: "a-about", text: "University of Strasbourg" },
      " , planning on graduating by June 2027. Outside of school, I enjoy running 10k's, alpine & cross-country skiing and playing chess.",
    ],
  },
  {
    className: "hero--fp",
    segments: [
      "I'm currently working on Early Text Classification at ICube Laboratory until May 2026 and I previously interned as a ML Researcher at the CNRS and completed a semester exchange at the Indian Institute of Technology, Bombay. I'm open to chat about research, internship and fellowship opportunities for 2026.",
    ],
  },
  {
    className: "hero--sp",
    segments: [
      "I love talking about game theory applications, Books and about food options in the Kyoto area, I am also a sucker for all sorts of adventurous activities recommendation. - So feel free to hit me up via email or set-up some time in my schedule by clicking the calendar below!",
    ],
  },
];

const TOPICS = {
  self: "hey my name rayane tayache i i'm me am",
  research: "master student data science research ml researcher interned intern cnrs icube laboratory early text classification working internship fellowship opportunities theory applications",
  study: "first year master student university graduating semester exchange institute technology books school strasbourg",
  place: "strasbourg indian institute bombay kyoto area university exchange",
  time: "first year planning graduating june 2027 currently until may 2026 previously time schedule calendar",
  sport: "running 10k's alpine cross-country skiing playing chess adventurous activities outside enjoy",
  food: "food options kyoto love sucker",
  games: "game theory chess playing",
  social: "open chat talking love recommendation sucker hit email set-up schedule calendar feel free",
};

const STOP = new Set(
  "a an the at in of and to on was that for about also is it this as by with or & - via so some all sorts by".split(" ")
);

const PRONOUNS = new Set(["i", "i'm", "me", "my", "am"]);

const HEADS = [
  {
    id: "topic",
    label: "topic",
    layer: "L4·H2",
    note: "attends to words about the same thing, and sends every “I” back to the name.",
  },
  {
    id: "prev",
    label: "previous word",
    layer: "L0·H1",
    note: "mostly looks one word back, like the previous-token heads found in real models (Olsson et al., 2022).",
  },
  {
    id: "sink",
    label: "first word",
    layer: "L11·H0",
    note: "dumps its weight on the first word, a known habit called an attention sink (Xiao et al., 2023).",
  },
  {
    id: "food",
    label: "Kyoto",
    layer: "L7·H3",
    note: "has no interest in anything except food options in the Kyoto area. Under investigation.",
  },
];

const keyOf = (text) =>
  text
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^a-z0-9'\-]/g, "")
    .replace(/^'+|'+$/g, "");

function tokenize(paragraphs) {
  const tokens = [];
  const paras = paragraphs.map((paragraph) => {
    const parts = [];
    paragraph.segments.forEach((seg) => {
      const wrap = typeof seg === "string" ? null : seg;
      const text = wrap ? wrap.text : seg;
      text.split(/(\s+)/).forEach((piece) => {
        if (!piece) return;
        if (/^\s+$/.test(piece)) {
          parts.push(piece);
          return;
        }
        const t = { i: tokens.length, text: piece, wrap, key: keyOf(piece) };
        tokens.push(t);
        parts.push(t);
      });
    });
    return parts;
  });

  const topicNames = Object.keys(TOPICS);
  const sets = topicNames.map((n) => new Set(TOPICS[n].split(" ")));
  tokens.forEach((t) => {
    const v = sets.map((set) => (set.has(t.key) ? 1 : 0));
    const norm = Math.hypot(...v) || 1;
    t.vec = v.map((x) => x / norm);
    t.stop = STOP.has(t.key) || t.key.length === 0 || t.key === "-";
    t.food = sets[topicNames.indexOf("food")].has(t.key);
  });
  return { tokens, paras };
}

// Deterministic small noise so the same hover always gives the same picture.
function noise(i, j) {
  const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

function scores(head, tokens, i) {
  const q = tokens[i];
  return tokens.map((k, j) => {
    const d = Math.abs(i - j);
    switch (head) {
      case "prev":
        if (j === i - 1) return 4;
        if (j === i) return 1.4;
        if (j === i - 2) return 1;
        return -2 + 0.2 * noise(i, j);
      case "sink":
        if (j === 0) return 4.2;
        if (j === i) return 1.5;
        return 0.3 * noise(i, j) - (k.stop ? 0.5 : 0);
      case "food":
        if (k.food) return 3.2 + (k.key === "food" ? 0.6 : 0);
        return -1 + 0.3 * noise(i, j);
      default: {
        if (q.stop) {
          // Function words look at the nearest content words.
          return (k.stop ? -2 : 2) - 0.8 * Math.min(d, 8) + 0.3 * noise(i, j);
        }
        const dot = q.vec.reduce((acc, x, n) => acc + x * k.vec[n], 0);
        // Coreference: "I", "me", "my" look back at the name.
        const coref = PRONOUNS.has(q.key) && (k.key === "rayane" || k.key === "tayache") ? 3 : 0;
        return (
          (j === i ? 0 : 5 * dot) +
          coref +
          (k.stop ? -2.5 : 0.4) -
          0.03 * Math.min(d, 40) +
          0.5 * noise(i, j)
        );
      }
    }
  });
}

function softmax(xs) {
  const m = Math.max(...xs);
  const e = xs.map((x) => Math.exp(x - m));
  const z = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / z);
}

// Groups consecutive parts that share a wrapper (link or name span) so the
// wrapper is rendered once around its words, as in the original markup.
function groupRuns(parts) {
  const runs = [];
  parts.forEach((part) => {
    const wrap = typeof part === "string" ? null : part.wrap;
    const last = runs[runs.length - 1];
    if (last && (last.wrap === wrap || (typeof part === "string" && last.wrap))) {
      last.items.push(part);
    } else {
      runs.push({ wrap, items: [part] });
    }
  });
  // Whitespace that ended up as the last item of a wrapped run belongs outside it.
  const out = [];
  runs.forEach((run) => {
    const tail = [];
    while (run.wrap && typeof run.items[run.items.length - 1] === "string") tail.unshift(run.items.pop());
    out.push(run);
    if (tail.length) out.push({ wrap: null, items: tail });
  });
  return out;
}

const fmt = (w) => w.toFixed(2).replace(/^0/, "");
const clean = (text) => text.replace(/^[(“"]+|[.,;:)”"]+$/g, "");

export default function AttentionParagraphs() {
  const { tokens, paras } = useMemo(() => tokenize(PARAGRAPHS), []);
  const wrapRef = useRef(null);
  const spanRefs = useRef([]);
  const touched = useRef(false);
  const [active, setActive] = useState(null);
  const [head, setHead] = useState("topic");
  const [layout, setLayout] = useState(null);

  const weights = useMemo(() => {
    if (active == null) return null;
    return softmax(scores(head, tokens, active));
  }, [active, head, tokens]);

  const top = useMemo(() => {
    if (!weights) return [];
    return weights
      .map((w, j) => ({ j, w }))
      .filter((x) => x.j !== active && x.w > 0.03)
      .sort((a, b) => b.w - a.w)
      .slice(0, 5);
  }, [weights, active]);

  const measure = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap || active == null) {
      setLayout(null);
      return;
    }
    const base = wrap.getBoundingClientRect();
    const box = (j) => {
      const r = spanRefs.current[j].getBoundingClientRect();
      return { x: r.left - base.left + r.width / 2, top: r.top - base.top };
    };
    setLayout({ src: box(active), targets: top.map((t) => ({ ...t, ...box(t.j) })) });
  }, [active, top]);

  useLayoutEffect(measure, [measure]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  // A short demo on load so people see there is something to hover.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const chess = tokens.findIndex((t) => t.key === "chess");
    const id = setTimeout(() => {
      if (!touched.current) setActive(chess);
    }, 1200);
    return () => clearTimeout(id);
  }, [tokens]);

  const pick = (e) => {
    const el = e.target.closest("[data-t]");
    if (!el) return;
    touched.current = true;
    setActive(Number(el.dataset.t));
  };

  const max = top.length ? top[0].w : 1;
  const current = HEADS.find((h) => h.id === head);

  return (
    <figure className={s.attnFigure}>
      <div
        ref={wrapRef}
        className={s.attn}
        onPointerOver={(e) => e.pointerType === "mouse" && pick(e)}
        onClick={pick}
        onPointerLeave={(e) => {
          if (e.pointerType !== "mouse") return;
          touched.current = true;
          setActive(null);
        }}
      >
        <svg className={s.attnSvg} aria-hidden="true">
          {layout &&
            layout.targets.map((t, n) => {
              const a = layout.src;
              const sameLine = Math.abs(t.top - a.top) < 6;
              const dx = Math.abs(t.x - a.x);
              const y1 = a.top + 3;
              const y2 = t.top + 3;
              let d;
              if (sameLine) {
                const lift = Math.min(52, 10 + 0.28 * dx);
                d = `M${a.x},${y1} Q${(a.x + t.x) / 2},${y1 - lift} ${t.x},${y2}`;
              } else {
                const lift = 14 + Math.min(30, 0.06 * dx);
                d = `M${a.x},${y1} C${a.x},${y1 - lift} ${t.x},${y2 - lift} ${t.x},${y2}`;
              }
              const rel = t.w / max;
              return (
                <g key={`${head}-${active}-${t.j}`} style={{ "--d": `${n * 45}ms` }}>
                  <path
                    d={d}
                    pathLength="1"
                    className={s.arc}
                    style={{ strokeWidth: 0.8 + 3.2 * rel, opacity: 0.25 + 0.65 * rel }}
                  />
                  <circle cx={t.x} cy={y2} r={1.5 + 1.5 * rel} className={s.arcEnd} />
                  {n < 3 && (
                    <text x={t.x} y={y2 - 4} className={s.arcLabel} textAnchor="middle">
                      {fmt(t.w)}
                    </text>
                  )}
                </g>
              );
            })}
        </svg>

        {paras.map((parts, p) => (
          <p key={p} className={PARAGRAPHS[p].className}>
            {groupRuns(parts).map((run, r) => {
              const words = run.items.map((part, n) => {
                if (typeof part === "string") return <Fragment key={n}>{part}</Fragment>;
                const t = part;
                const hit = top.find((x) => x.j === t.i);
                const w = hit ? 0.25 + (0.75 * hit.w) / max : 0;
                const cls = [s.tok, t.i === active && s.tokActive].filter(Boolean).join(" ");
                return (
                  <span
                    key={n}
                    ref={(el) => (spanRefs.current[t.i] = el)}
                    data-t={t.i}
                    className={cls}
                    style={w > 0 ? { "--w": Math.min(1, w).toFixed(3) } : undefined}
                  >
                    {t.text}
                  </span>
                );
              });
              const wrap = run.wrap;
              if (!wrap) return <Fragment key={r}>{words}</Fragment>;
              if (wrap.href)
                return (
                  <a key={r} href={wrap.href} className={wrap.cls}>
                    {words}
                  </a>
                );
              return (
                <span key={r} className={wrap.cls}>
                  {words}
                </span>
              );
            })}
          </p>
        ))}
      </div>

      <figcaption className={s.attnCaption}>
        <b>Fig. 1.</b> Self-attention over the paragraphs above, head{" "}
        {HEADS.map((h, n) => (
          <Fragment key={h.id}>
            <button
              type="button"
              className={s.headBtn}
              aria-pressed={head === h.id}
              onClick={() => setHead(h.id)}
            >
              {h.label}
            </button>
            {n < HEADS.length - 1 ? " · " : ". "}
          </Fragment>
        ))}
        <span className={s.readout}>
          {active == null ? (
            <>
              <span className={s.hoverHint}>Hover any word to see where it looks.</span>
              <span className={s.touchHint}>Tap any word to see where it looks.</span>
            </>
          ) : (
            <>
              {current.layer}: “{clean(tokens[active].text)}” →{" "}
              {top.slice(0, 3).map((t, n) => (
                <Fragment key={t.j}>
                  {n > 0 && ", "}“{clean(tokens[t.j].text)}” {fmt(t.w)}
                </Fragment>
              ))}
              .
            </>
          )}
        </span>{" "}
        This head {current.note} Weights are softmax-normalised and, following{" "}
        <a href="https://aclanthology.org/N19-1357/" target="_blank" rel="noreferrer">
          Jain &amp; Wallace (2019)
        </a>
        , explain nothing.
      </figcaption>
    </figure>
  );
}

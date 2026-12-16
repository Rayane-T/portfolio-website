import { useCallback, useEffect, useRef, useState } from "react";
import { bucketList } from "../data/bucketlist";

// Figure 1: a tiny trigram language model, trained in the browser on the text of
// this page, writes one sentence at a time. Each step shows the most likely next
// tokens; the visitor sets the sampling temperature.
//
// p(w | a, b) = 0.6 · trigram + 0.3 · bigram + 0.1 · unigram   (linear interpolation)
// q(w) ∝ p(w)^(1/T)                                            (temperature)

const LAMBDA = [0.6, 0.3, 0.1];
const TOP_K = 6;
const MAX_TOKENS = 26;
const START = "<s>";
const END = ".";

const THINK_MS = 650;
const PICK_MS = 700;
const HOLD_MS = 3200;

const TOKEN_RE = /[A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9'’.\-/]*[A-Za-zÀ-ÿ0-9]|[A-Za-zÀ-ÿ0-9]|[.,]/g;

function tokenize(text) {
  return (text.match(TOKEN_RE) || []).map((t) => t.replace(/’/g, "'"));
}

// Reads the page itself (minus this figure and the footer) plus the bucket list,
// and counts n-grams.
function trainOnPage(root) {
  const blocks = Array.from(root.querySelectorAll("h1, p, li"))
    .filter((el) => !el.closest("[data-lm-figure], footer") && !el.querySelector("p, li"))
    .map((el) => {
      // keep the prose, drop keyword lists and dates
      const copy = el.cloneNode(true);
      copy.querySelectorAll(".tags, .entry-period, [aria-hidden]").forEach((n) => n.remove());
      copy.querySelectorAll(".entry-head").forEach((n) => n.append(". "));
      copy.querySelectorAll("br").forEach((n) => n.replaceWith(" "));
      return { text: copy.textContent, weight: 3 };
    })
    // the bucket list is long and terse; down-weight it so the model still sounds like a CV
    .concat(bucketList.map((b) => ({ text: b.text, weight: 1 })));
  const surface = new Map(); // lowercase -> { form: count }
  const uni = new Map();
  const bi = new Map();
  const tri = new Map();
  let total = 0;
  let tokens = 0;

  let weight = 1;
  const bump = (map, key, w) => {
    let row = map.get(key);
    if (!row) map.set(key, (row = new Map()));
    row.set(w, (row.get(w) || 0) + weight);
  };

  for (const block of blocks) {
    weight = block.weight;
    let toks = tokenize(block.text);
    if (toks.length < 2) continue;
    if (toks[toks.length - 1] !== END) toks.push(END);
    let a = START;
    let b = START;
    for (const raw of toks) {
      const w = raw === END || raw === "," ? raw : raw.toLowerCase();
      const forms = surface.get(w) || {};
      forms[raw] = (forms[raw] || 0) + 1;
      surface.set(w, forms);
      uni.set(w, (uni.get(w) || 0) + weight);
      total += weight;
      tokens += 1;
      bump(bi, b, w);
      bump(tri, a + " " + b, w);
      if (w === END) {
        a = START;
        b = START;
      } else {
        a = b;
        b = w;
      }
    }
  }

  const vocab = Array.from(uni.keys());
  const display = new Map();
  for (const [w, forms] of surface) {
    display.set(w, Object.entries(forms).sort((x, y) => y[1] - x[1])[0][0]);
  }
  return { vocab, uni, bi, tri, total, tokens, display };
}

// Interpolated distribution over the whole vocabulary for context (a, b).
function predict(model, a, b) {
  const t = model.tri.get(a + " " + b);
  const g = model.bi.get(b);
  let l3 = t ? LAMBDA[0] : 0;
  let l2 = g ? LAMBDA[1] : 0;
  let l1 = LAMBDA[2];
  const z = l3 + l2 + l1;
  l3 /= z;
  l2 /= z;
  l1 /= z;
  const sum = (row) => {
    let s = 0;
    row.forEach((c) => (s += c));
    return s;
  };
  const tn = t ? sum(t) : 1;
  const gn = g ? sum(g) : 1;
  const firstWord = a === START && b === START;
  return model.vocab.map((w) => {
    let p =
      (t ? l3 * ((t.get(w) || 0) / tn) : 0) +
      (g ? l2 * ((g.get(w) || 0) / gn) : 0) +
      l1 * (model.uni.get(w) / model.total);
    // a sentence that starts with a full stop or comma is too avant-garde even here
    if (firstWord && (w === END || w === ",")) p = 0;
    return p;
  });
}

function temper(p, T) {
  if (T <= 0.02) {
    let best = 0;
    for (let i = 1; i < p.length; i++) if (p[i] > p[best]) best = i;
    return p.map((_, i) => (i === best ? 1 : 0));
  }
  const logs = p.map((x) => (x > 0 ? Math.log(x) / T : -Infinity));
  const m = Math.max(...logs);
  const e = logs.map((l) => Math.exp(l - m));
  const z = e.reduce((s, x) => s + x, 0);
  return e.map((x) => x / z);
}

function entropyBits(q) {
  let h = 0;
  for (const x of q) if (x > 0) h -= x * Math.log2(x);
  return h;
}

function sample(q) {
  let r = Math.random();
  for (let i = 0; i < q.length; i++) {
    r -= q[i];
    if (r <= 0) return i;
  }
  return q.length - 1;
}

function render(model, toks) {
  let out = "";
  toks.forEach((w, i) => {
    let s = model.display.get(w) || w;
    if (i === 0) s = s.charAt(0).toUpperCase() + s.slice(1);
    out += (i === 0 || w === END || w === "," ? "" : " ") + s;
  });
  return out;
}

function label(model, w) {
  if (w === END) return "⟨.⟩";
  if (w === ",") return "⟨,⟩";
  return model.display.get(w) || w;
}

function describeT(T) {
  if (T <= 0.02) return "greedy";
  if (T < 0.5) return "boringly safe";
  if (T < 1.3) return "plausible";
  if (T < 2.2) return "creative";
  return "gibberish";
}

// slider position (0..100) <-> temperature; 0 is greedy, 50 is T = 1, 100 is T = 4
const toT = (s) => (s <= 0 ? 0 : Math.pow(4, (s - 50) / 50));
const toSlider = (T) => (T <= 0 ? 0 : 50 + 50 * (Math.log(T) / Math.log(4)));

export default function NextToken() {
  const figRef = useRef(null);
  const modelRef = useRef(null);
  const rawRef = useRef(null); // untempered p for the step on screen
  const ctxRef = useRef([START, START]);
  const tokensRef = useRef([]);
  const timerRef = useRef(null);
  const visibleRef = useRef(true);

  const [stats, setStats] = useState(null);
  const [slider, setSlider] = useState(Math.round(toSlider(0.8)));
  const T = toT(slider);
  const TRef = useRef(T);
  TRef.current = T;

  const [playing, setPlaying] = useState(true);
  const playingRef = useRef(true);
  playingRef.current = playing;

  const [text, setText] = useState("");
  const [bars, setBars] = useState([]);
  const [chosen, setChosen] = useState(null);
  const [H, setH] = useState(0);
  const [step, setStep] = useState(0);
  const [shownCtx, setShownCtx] = useState([]);

  const showBars = useCallback((picked) => {
    const model = modelRef.current;
    const raw = rawRef.current;
    if (!model || !raw) return;
    const q = temper(raw, TRef.current);
    const order = q.map((_, i) => i).sort((i, j) => q[j] - q[i]);
    const top = order.slice(0, TOP_K).map((i) => ({ w: model.vocab[i], p: q[i] }));
    if (picked != null && !top.some((b) => b.w === model.vocab[picked])) {
      top.push({ w: model.vocab[picked], p: q[picked], tail: true, rank: order.indexOf(picked) + 1 });
    }
    setBars(top);
    setH(entropyBits(q));
    return q;
  }, []);

  const think = useCallback(() => {
    const model = modelRef.current;
    const [a, b] = ctxRef.current;
    rawRef.current = predict(model, a, b);
    setChosen(null);
    showBars(null);
    setStep(tokensRef.current.length + 1);
    setShownCtx([a, b].filter((w) => w !== START));
  }, [showBars]);

  const pick = useCallback(() => {
    const model = modelRef.current;
    const q = temper(rawRef.current, TRef.current);
    const i = sample(q);
    const w = model.vocab[i];
    showBars(i);
    setChosen(w);
    tokensRef.current = [...tokensRef.current, w];
    setText(render(model, tokensRef.current));
    const [, b] = ctxRef.current;
    ctxRef.current = [b, w];
    return w === END || tokensRef.current.length >= MAX_TOKENS;
  }, [showBars]);

  const reset = useCallback(() => {
    tokensRef.current = [];
    ctxRef.current = [START, START];
    setText("");
    think();
  }, [think]);

  // one tick of the loop: think -> pick -> think -> pick ... -> hold -> reset
  const phaseRef = useRef("think");
  const tick = useCallback(() => {
    clearTimeout(timerRef.current);
    if (!playingRef.current || !visibleRef.current || !modelRef.current) return;
    const phase = phaseRef.current;
    if (phase === "think") {
      const done = pick();
      phaseRef.current = done ? "hold" : "picked";
      timerRef.current = setTimeout(tick, done ? HOLD_MS : PICK_MS);
    } else if (phase === "picked") {
      think();
      phaseRef.current = "think";
      timerRef.current = setTimeout(tick, THINK_MS);
    } else {
      reset();
      phaseRef.current = "think";
      timerRef.current = setTimeout(tick, THINK_MS);
    }
  }, [pick, think, reset]);

  const advanceOnce = () => {
    clearTimeout(timerRef.current);
    const phase = phaseRef.current;
    if (phase === "think") {
      phaseRef.current = pick() ? "hold" : "picked";
    } else if (phase === "picked") {
      think();
      phaseRef.current = "think";
    } else {
      reset();
      phaseRef.current = "think";
    }
  };

  // train once, after the page has rendered
  useEffect(() => {
    const main = figRef.current.closest("main") || document.body;
    const model = trainOnPage(main);
    modelRef.current = model;
    setStats({ tokens: model.tokens, types: model.vocab.length });
    reset();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setPlaying(false);
      playingRef.current = false;
    }
    phaseRef.current = "think";
    timerRef.current = setTimeout(tick, 900);

    const io = new IntersectionObserver(([e]) => {
      const was = visibleRef.current;
      visibleRef.current = e.isIntersecting && !document.hidden;
      if (!was && visibleRef.current) tick();
    });
    io.observe(figRef.current);
    const onVis = () => {
      visibleRef.current = !document.hidden;
      if (visibleRef.current) tick();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearTimeout(timerRef.current);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reset, tick]);

  // re-temper the bars on screen as the dial moves
  useEffect(() => {
    if (phaseRef.current === "think") showBars(null);
  }, [slider, showBars]);

  const mountedRef = useRef(false);
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (playing) tick();
    else clearTimeout(timerRef.current);
  }, [playing, tick]);

  const max = bars.length ? Math.max(...bars.map((b) => b.p)) : 1;

  return (
    <figure className="lm" data-lm-figure ref={figRef}>
      <div className="lm-panel">
        <p className="lm-out" aria-live="off">
          <span className="lm-prompt" aria-hidden="true">
            &gt;
          </span>{" "}
          {text}
          <span className={"lm-caret" + (playing ? "" : " is-still")} aria-hidden="true" />
        </p>

        <div className="lm-dist" role="img" aria-label="Probabilities of the most likely next tokens">
          <div className="lm-dist-head">
            <span>
              p(next&nbsp;token&nbsp;|&nbsp;
              {shownCtx.length ? shownCtx.map((w) => label(modelRef.current, w)).join(" ") : "⟨start⟩"})
            </span>
            <span>
              step {step} · H = {H.toFixed(2)} bits
            </span>
          </div>
          <ol className="lm-bars">
            {bars.map((b) => (
              <li
                key={b.w + (b.tail ? "-tail" : "")}
                className={"lm-row" + (b.w === chosen ? " is-chosen" : "") + (b.tail ? " is-tail" : "")}
              >
                <span className="lm-tok">{label(modelRef.current, b.w)}</span>
                <span className="lm-track">
                  <span className="lm-fill" style={{ width: `${Math.max(0.6, (b.p / max) * 100)}%` }} />
                </span>
                <span className="lm-p">
                  {b.p < 0.001 ? b.p.toExponential(0) : b.p.toFixed(3)}
                  {b.tail ? <span className="lm-rank"> (rank {b.rank})</span> : null}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="lm-controls">
          <label className="lm-dial">
            <span className="lm-dial-label">
              Temperature <i>T</i> = {T <= 0 ? "0 (argmax)" : T.toFixed(2)}{" "}
              <span className="lm-regime">· {describeT(T)}</span>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={slider}
              onChange={(e) => setSlider(Number(e.target.value))}
            />
            <span className="lm-ends" aria-hidden="true">
              <span>boringly safe</span>
              <span>gibberish</span>
            </span>
          </label>
          <div className="lm-buttons">
            <button type="button" onClick={() => setPlaying((p) => !p)}>
              {playing ? "Pause" : "Play"}
            </button>
            <button type="button" onClick={advanceOnce} disabled={playing}>
              Step
            </button>
            <button
              type="button"
              onClick={() => {
                reset();
                phaseRef.current = "think";
                if (playing) tick();
              }}
            >
              New sentence
            </button>
          </div>
        </div>
      </div>

      <figcaption>
        <b>Figure 1.</b> A trigram language model trained, in your browser, on the text of this
        page and of my <a href="/bucketlist">bucket list</a>
        {stats ? ` (${stats.tokens.toLocaleString("en")} tokens, ${stats.types} types)` : ""}
        , writes a sentence one token at a time. Bars show the most probable next tokens after
        temperature scaling, <i>q</i>(<i>w</i>) ∝ <i>p</i>(<i>w</i>)<sup>1/<i>T</i></sup>; the
        highlighted one was sampled. At low <i>T</i> the model loops on its favourite phrase with
        great confidence (cf. Holtzman et al., 2020); at high <i>T</i> it produces what reviewers call &ldquo;novel
        contributions&rdquo;. Generated text does not represent the views of the author, or of
        anyone.
      </figcaption>
    </figure>
  );
}

import { useEffect, useRef, useState } from "react";

// A small, hand-placed 2-D "embedding" of the author's projects, experience
// and interests. The cursor (or a finger) is a query vector q: its k nearest
// neighbours light up, show their similarity and get pulled toward it.
// When nobody is pointing, q wanders around the map on its own.

const K = 3;
const MIN_SIM = 0.15; // below this a "neighbour" is not worth retrieving

// Clusters: c = colour index (see --c0..--c5 in academic.module.css)
const CLUSTERS = [
  { name: "language", x: 0.06, y: 0.07 },
  { name: "deep learning", x: 0.06, y: 0.53 },
  { name: "games & search", x: 0.44, y: 0.04 },
  { name: "systems", x: 0.55, y: 0.6 },
  { name: "outdoors", x: 0.8, y: 0.04 },
  { name: "web", x: 0.81, y: 0.6 },
];

const POINTS = [
  // language
  { t: "Early text classification", c: 0, x: 0.1, y: 0.2 },
  { t: "NLP", c: 0, x: 0.25, y: 0.15 },
  { t: "LLM datasheet extraction", c: 0, x: 0.07, y: 0.33 },
  { t: "RAG", c: 0, x: 0.24, y: 0.29 },
  { t: "LLMs on multi-core clusters", c: 0, x: 0.25, y: 0.43 },
  // forecasting
  { t: "Time series forecasting", c: 1, x: 0.08, y: 0.68 },
  { t: "DL stock prediction", c: 1, x: 0.22, y: 0.76 },
  { t: "Financial markets", c: 1, x: 0.06, y: 0.86 },
  { t: "Credit default (XGBoost)", c: 1, x: 0.24, y: 0.92 },
  { t: "3D body reconstruction", c: 1, x: 0.2, y: 0.62 },
  // games & search
  { t: "SigmaZero", c: 2, x: 0.47, y: 0.17 },
  { t: "Chess", c: 2, x: 0.6, y: 0.13 },
  { t: "Game theory", c: 2, x: 0.62, y: 0.27 },
  { t: "A* path finding", c: 2, x: 0.47, y: 0.31 },
  { t: "Sky-scraper solver", c: 2, x: 0.56, y: 0.4 },
  // systems
  { t: "42 Berlin Piscine", c: 3, x: 0.47, y: 0.74 },
  { t: "AFSTAT compiler", c: 3, x: 0.6, y: 0.66 },
  { t: "Integer interpreter", c: 3, x: 0.5, y: 0.86 },
  { t: "P2P network simulation", c: 3, x: 0.62, y: 0.94 },
  // outdoors
  { t: "10k runs", c: 4, x: 0.82, y: 0.15 },
  { t: "Alpine skiing", c: 4, x: 0.92, y: 0.22, left: true },
  { t: "Cross-country skiing", c: 4, x: 0.84, y: 0.32 },
  { t: "Food in Kyoto", c: 4, x: 0.79, y: 0.47 },
  // web
  { t: "Track", c: 5, x: 0.83, y: 0.72 },
  { t: "RidOf", c: 5, x: 0.92, y: 0.8, left: true },
  { t: "This website", c: 5, x: 0.8, y: 0.88 },
  // the author, roughly in the middle of everything
  { t: "the author", c: -1, x: 0.4, y: 0.52, author: true },
];

function readColors(el) {
  const cs = getComputedStyle(el);
  const v = (n) => cs.getPropertyValue(n).trim();
  return {
    ink: v("--ink"),
    muted: v("--muted"),
    rule: v("--rule"),
    bg: v("--bg"),
    font: v("--font-serif") || "Georgia",
    c: [0, 1, 2, 3, 4, 5].map((i) => v(`--c${i}`)),
  };
}

function describe(nn) {
  if (!nn.length) return "";
  const [top] = nn;
  if (top.s < MIN_SIM) {
    return "No neighbours within reach. The query appears to be out of distribution.";
  }
  if (top.p.author && top.s > 0.97) {
    return "Nearest neighbour: the author (similarity 1.00). Reassuring.";
  }
  return (
    "k-NN(q) = " +
    nn.filter(({ s }) => s >= MIN_SIM).map(({ p, s }) => `${p.author ? "the author" : p.t} (${s.toFixed(2)})`).join(", ")
  );
}

export default function EmbeddingMap({ className }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [readout, setReadout] = useState("");

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let small = false;
    let colors = readColors(wrap);

    const pts = POINTS.map((p) => ({ p, x: 0, y: 0, vx: 0, vy: 0, hx: 0, hy: 0, glow: 0 }));
    const PAD = { l: 14, r: 14, t: 26, b: 16 };

    const layout = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = wrap.clientWidth;
      small = W < 560;
      H = Math.round(small ? W * 1.05 : Math.max(300, W * 0.46));
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const iw = W - PAD.l - PAD.r;
      const ih = H - PAD.t - PAD.b;
      for (const s of pts) {
        const hx = PAD.l + s.p.x * iw;
        const hy = PAD.t + s.p.y * ih;
        const first = s.hx === 0 && s.hy === 0;
        s.hx = hx;
        s.hy = hy;
        if (first || reduced) {
          s.x = hx;
          s.y = hy;
        }
      }
    };
    layout();

    // query vector
    const q = { x: W * 0.41, y: H * 0.53, tx: 0, ty: 0, active: false, lastActive: -Infinity };
    let nn = [];
    let lastText = "";

    const sigma = () => Math.min(W, H) * (small ? 0.2 : 0.17);

    const computeNN = () => {
      const s2 = 2 * sigma() ** 2;
      const scored = pts.map((s) => {
        const dx = s.hx - q.x;
        const dy = s.hy - q.y;
        return { s, p: s.p, d2: dx * dx + dy * dy, v: Math.exp(-(dx * dx + dy * dy) / s2) };
      });
      scored.sort((a, b) => a.d2 - b.d2);
      nn = scored.slice(0, K).map((o) => ({ st: o.s, p: o.p, s: o.v }));
      const text = describe(nn);
      if (text !== lastText) {
        lastText = text;
        setReadout(text);
      }
    };

    const label = (s, strong, sim) => {
      const { p } = s;
      const size = small ? 11 : 12.5;
      ctx.font = `${p.author || strong ? "600 " : ""}${p.author ? "italic " : ""}${size}px ${colors.font}, Georgia, serif`;
      ctx.fillStyle = strong ? colors.ink : colors.muted;
      ctx.textBaseline = "middle";
      const left = p.left || s.hx > W - 120;
      ctx.textAlign = left ? "right" : "left";
      const text = sim != null ? (left ? `${sim.toFixed(2)}  ${p.t}` : `${p.t}  ${sim.toFixed(2)}`) : p.t;
      const lx = s.x + (left ? -8 : 8);
      if (strong) {
        ctx.strokeStyle = colors.bg;
        ctx.lineWidth = 4;
        ctx.lineJoin = "round";
        ctx.strokeText(text, lx, s.y);
      }
      ctx.fillText(text, lx, s.y);
    };

    const draw = (now) => {
      ctx.clearRect(0, 0, W, H);

      // cluster names, like region labels on a map
      {
        ctx.font = `italic ${small ? 10.5 : 12}px ${colors.font}, Georgia, serif`;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        CLUSTERS.forEach((c, i) => {
          ctx.fillStyle = colors.c[i];
          ctx.globalAlpha = 0.75;
          ctx.fillText(c.name, PAD.l + c.x * (W - PAD.l - PAD.r), c.y * H);
        });
        ctx.globalAlpha = 1;
      }

      const near = new Map(nn.filter((n) => n.s >= MIN_SIM).map((n) => [n.st, n.s]));

      // edges from q to its neighbours
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      for (const n of nn) {
        if (n.s < MIN_SIM) continue;
        ctx.strokeStyle = colors.ink;
        ctx.globalAlpha = 0.25 + 0.6 * n.s;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(n.st.x, n.st.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // points
      for (const s of pts) {
        const col = s.p.author ? colors.ink : colors.c[s.p.c];
        const r = (s.p.author ? 4.5 : 3.2) + s.glow * 2.2;
        if (s.glow > 0.02) {
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.16 * s.glow;
          ctx.beginPath();
          ctx.arc(s.x, s.y, r + 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
        if (s.p.author) {
          ctx.strokeStyle = colors.bg;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(s.x, s.y, r - 1.8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      for (const s of pts) {
        if (!near.has(s) && (!small || s.p.author)) label(s, false);
      }
      for (const [s, sim] of near) label(s, true, sim);

      // the query itself: a small crosshair labelled q
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 6, 0, Math.PI * 2);
      ctx.moveTo(q.x - 11, q.y);
      ctx.lineTo(q.x - 3, q.y);
      ctx.moveTo(q.x + 3, q.y);
      ctx.lineTo(q.x + 11, q.y);
      ctx.moveTo(q.x, q.y - 11);
      ctx.lineTo(q.x, q.y - 3);
      ctx.moveTo(q.x, q.y + 3);
      ctx.lineTo(q.x, q.y + 11);
      ctx.stroke();
      ctx.font = `italic 600 ${small ? 12 : 13}px ${colors.font}, Georgia, serif`;
      ctx.fillStyle = colors.ink;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("q", q.x + 8, q.y - 8);
    };

    // physics: neighbours are pulled toward q, everything springs home
    const step = (dt, now) => {
      if (!q.active && now - q.lastActive > 1800) {
        // idle: q wanders along a slow Lissajous curve
        const t = now / 1000;
        q.tx = W * (0.5 + 0.38 * Math.sin(t * 0.23 + 1.1));
        q.ty = H * (0.52 + 0.36 * Math.sin(t * 0.37));
      }
      const follow = q.active ? 1 - Math.exp(-dt * 22) : 1 - Math.exp(-dt * 2.5);
      q.x += (q.tx - q.x) * follow;
      q.y += (q.ty - q.y) * follow;

      computeNN();
      const near = new Map(nn.map((n) => [n.st, n.s]));
      const t = now / 1000;
      pts.forEach((s, i) => {
        const sim = near.get(s) || 0;
        const pull = 0.3 * sim;
        const tx = s.hx + (q.x - s.hx) * pull + Math.sin(t * 0.7 + i * 1.7) * 1.5;
        const ty = s.hy + (q.y - s.hy) * pull + Math.cos(t * 0.6 + i * 2.3) * 1.5;
        // damped spring
        const k = 70;
        const c = 11;
        s.vx += (k * (tx - s.x) - c * s.vx) * dt;
        s.vy += (k * (ty - s.y) - c * s.vy) * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.glow += ((sim >= MIN_SIM ? sim : 0) - s.glow) * Math.min(1, dt * 8);
      });
    };

    let raf = 0;
    let last = 0;
    let visible = true;
    const frame = (now) => {
      raf = 0;
      const dt = Math.min(0.033, (now - (last || now)) / 1000);
      last = now;
      step(dt, now);
      draw(now);
      if (visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && !reduced) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    // reduced motion: no loop, q sits on the author and moves only when pointed
    const staticDraw = () => {
      computeNN();
      pts.forEach((s) => {
        s.x = s.hx;
        s.y = s.hy;
        s.glow = nn.some((n) => n.st === s && n.s >= MIN_SIM) ? 1 : 0;
      });
      draw(0);
    };

    const toLocal = (e) => {
      const b = canvas.getBoundingClientRect();
      return { x: e.clientX - b.left, y: e.clientY - b.top };
    };
    const onMove = (e) => {
      const { x, y } = toLocal(e);
      q.tx = x;
      q.ty = y;
      q.active = true;
      if (reduced) {
        q.x = x;
        q.y = y;
        staticDraw();
      }
    };
    const onLeave = () => {
      q.active = false;
      q.lastActive = performance.now();
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointercancel", onLeave);
    canvas.addEventListener("pointerup", (e) => {
      if (e.pointerType !== "mouse") onLeave();
    });

    const ro = new ResizeObserver(() => {
      const oldW = W;
      const oldH = H;
      layout();
      if (oldW && oldH) {
        q.x *= W / oldW;
        q.y *= H / oldH;
        q.tx *= W / oldW;
        q.ty *= H / oldH;
      }
      if (reduced) staticDraw();
    });
    ro.observe(wrap);

    const mo = new MutationObserver(() => {
      colors = readColors(wrap);
      if (reduced) staticDraw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);
    const onVis = () => !document.hidden && start();
    document.addEventListener("visibilitychange", onVis);

    q.tx = q.x;
    q.ty = q.y;
    if (reduced) staticDraw();
    else start();

    // fonts may arrive after the first frame
    document.fonts?.ready.then(() => {
      colors = readColors(wrap);
      if (reduced) staticDraw();
    });

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointercancel", onLeave);
    };
  }, []);

  return (
    <div ref={wrapRef} className={className}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A two-dimensional map of the author's projects and interests, grouped into clusters: language, forecasting, games and search, systems, outdoors and web. The pointer acts as a query and highlights its three nearest points."
      />
      <p aria-live="off" data-readout>
        {readout || " "}
      </p>
    </div>
  );
}

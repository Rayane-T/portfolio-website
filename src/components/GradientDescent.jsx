import { useCallback, useEffect, useRef, useState } from "react";

// Figure 1: a one-dimensional loss landscape. Clicking (or tapping) on it sets the
// initial parameter θ₀; a small ball then runs plain gradient descent,
//   θ ← θ − η · L′(θ)            (or the heavy-ball version with momentum β = 0.9),
// one discrete hop per iteration, leaving the iterates behind as dots.
// θ lives in [0, 1]; the curve is drawn so that the lowest point sits near the bottom.

const LR = {
  timid: 0.0006,
  textbook: 0.004,
  ambitious: 0.02,
};
const MOMENTUM = 0.9;
const MAX_ITERS = 200;
const TOL = 2e-5;

function gauss(x, mu, s) {
  const d = (x - mu) / s;
  return Math.exp(-0.5 * d * d);
}

// The landscape: a bowl with a shallow local minimum on the left, a plateau,
// a narrow global minimum on the right, and some ripples for realism.
function loss(x) {
  return (
    0.55 +
    1.6 * (x - 0.52) * (x - 0.52) -
    0.32 * gauss(x, 0.15, 0.055) -
    0.62 * gauss(x, 0.76, 0.05) +
    0.12 * gauss(x, 0.33, 0.06) +
    0.012 * Math.sin(46 * x)
  );
}

function grad(x) {
  const h = 1e-5;
  return (loss(x + h) - loss(x - h)) / (2 * h);
}

// precomputed range for drawing
const SAMPLES = 400;
let LMIN = Infinity;
let LMAX = -Infinity;
let GLOBAL_X = 0;
for (let i = 0; i <= SAMPLES; i++) {
  const x = i / SAMPLES;
  const l = loss(x);
  if (l < LMIN) {
    LMIN = l;
    GLOBAL_X = x;
  }
  if (l > LMAX) LMAX = l;
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function verdict(state) {
  const { status, iters, x } = state;
  if (status === "diverged") {
    return pick([
      `Diverged after ${iters} iterations. θ has left the figure and is not expected back.`,
      `Diverged after ${iters} iterations. The learning rate was, in hindsight, a choice.`,
      `Diverged after ${iters} iterations. We report this as a negative result.`,
    ]);
  }
  if (status === "budget" && Math.abs(state.v) > 0.004) {
    return pick([
      `Oscillated between the walls for ${MAX_ITERS} iterations without settling. Reported as “rich training dynamics”.`,
      `${MAX_ITERS} iterations of bouncing back and forth. The learning rate is, technically, a hyperparameter.`,
    ]);
  }
  if (status === "budget") {
    return pick([
      `Still descending after ${MAX_ITERS} iterations. The compute budget has run out; we call this “early stopping”.`,
      `${MAX_ITERS} iterations and not yet converged. Further work is left for a future thesis.`,
    ]);
  }
  const global = Math.abs(x - GLOBAL_X) < 0.03;
  if (global) {
    return pick([
      `Converged to the global minimum in ${iters} iterations. Results not reproducible across seeds.`,
      `Global minimum reached in ${iters} iterations. Under review at a major conference.`,
      `Converged to the global minimum in ${iters} iterations. The authors were as surprised as anyone.`,
    ]);
  }
  return pick([
    `Converged to a local minimum in ${iters} iterations. Good enough for a workshop paper.`,
    `Converged in ${iters} iterations, to a local minimum. The reviewers will not notice.`,
    `Stuck in a local minimum after ${iters} iterations. It seems happy there.`,
  ]);
}

const INTRO = "Click anywhere on the curve to choose a starting point θ₀.";

export default function GradientDescent() {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const sim = useRef({
    status: "idle", // idle | running | converged | diverged | budget
    x: null,
    v: 0,
    iters: 0,
    trail: [],
    hop: null, // { from, to, t0, dur }
    hover: null,
    lr: "textbook",
    momentum: false,
    fly: null, // { x, y, vx, vy } when diverging
  });
  const [lr, setLr] = useState("textbook");
  const [momentum, setMomentum] = useState(false);
  const [caption, setCaption] = useState(INTRO);
  const [readout, setReadout] = useState("");
  const reduced = useRef(false);
  const draw = useRef(() => {});

  // geometry helpers, recomputed on every draw from the canvas size
  const geo = useRef({ w: 600, h: 190, padX: 14, top: 30, bottom: 40 });
  const toPx = (x, l) => {
    const g = geo.current;
    const px = g.padX + x * (g.w - 2 * g.padX);
    const py = g.top + (1 - (l - LMIN) / (LMAX - LMIN)) * (g.h - g.top - g.bottom);
    return [px, py];
  };
  const fromPx = (px) => {
    const g = geo.current;
    return Math.min(1, Math.max(0, (px - g.padX) / (g.w - 2 * g.padX)));
  };

  const report = useCallback((s) => {
    if (s.x == null) return setReadout("");
    setReadout(
      `iter ${s.iters} · θ = ${s.x.toFixed(3)} · L(θ) = ${loss(s.x).toFixed(3)}`
    );
  }, []);

  // one gradient step; returns the new θ
  const step = (s) => {
    const g = grad(s.x);
    const eta = LR[s.lr];
    if (s.momentum) {
      s.v = MOMENTUM * s.v - eta * g;
    } else {
      s.v = -eta * g;
    }
    return s.x + s.v;
  };

  const finish = useCallback(
    (s, status) => {
      s.status = status;
      s.hop = null;
      report(s);
      setCaption(verdict(s));
    },
    [report]
  );

  // run the whole optimisation at once (reduced motion)
  const runInstant = useCallback(
    (s) => {
      while (s.status === "running") {
        const nx = step(s);
        s.iters += 1;
        if (nx < -0.02 || nx > 1.02 || !Number.isFinite(nx)) {
          s.x = Math.min(1, Math.max(0, nx));
          return finish(s, "diverged");
        }
        s.trail.push(nx);
        const moved = Math.abs(nx - s.x);
        s.x = nx;
        if (moved < TOL && Math.abs(s.v) < TOL) return finish(s, "converged");
        if (s.iters >= MAX_ITERS) return finish(s, "budget");
      }
    },
    [finish]
  );

  const start = useCallback(
    (x0) => {
      const s = sim.current;
      s.status = "running";
      s.x = x0;
      s.v = 0;
      s.iters = 0;
      s.trail = [x0];
      s.hop = null;
      s.fly = null;
      setCaption("Descending…");
      report(s);
      if (reduced.current) {
        runInstant(s);
        draw.current();
      }
    },
    [report, runInstant]
  );

  useEffect(() => {
    sim.current.lr = lr;
  }, [lr]);
  useEffect(() => {
    sim.current.momentum = momentum;
  }, [momentum]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas.getContext("2d");
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced.current = mq.matches;
    let raf = 0;
    let lastReport = 0;

    const resize = () => {
      const w = wrap.clientWidth;
      const h = w < 480 ? 160 : 190;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      geo.current.w = w;
      geo.current.h = h;
      geo.current.padX = w < 480 ? 6 : 14;
    };

    const render = (now) => {
      const s = sim.current;
      const g = geo.current;
      const css = getComputedStyle(document.documentElement);
      const text = css.getPropertyValue("--text").trim();
      const muted = css.getPropertyValue("--muted").trim();
      const rule = css.getPropertyValue("--rule").trim();
      const ballCol = css.getPropertyValue("--ball").trim();
      const link = css.getPropertyValue("--link").trim();

      ctx.clearRect(0, 0, g.w, g.h);

      // axes
      ctx.strokeStyle = rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(g.padX, g.h - 12.5);
      ctx.lineTo(g.w - g.padX, g.h - 12.5);
      ctx.stroke();
      ctx.fillStyle = muted;
      ctx.font = "italic 13px 'Source Serif 4', Georgia, serif";
      ctx.textAlign = "right";
      ctx.fillText("θ", g.w - g.padX, g.h - 1);
      ctx.textAlign = "left";
      ctx.fillText("L(θ)", g.padX, 13);

      // the landscape
      ctx.strokeStyle = text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= SAMPLES; i++) {
        const [px, py] = toPx(i / SAMPLES, loss(i / SAMPLES));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // minima labels
      ctx.fillStyle = muted;
      ctx.font = "italic 12.5px 'Source Serif 4', Georgia, serif";
      ctx.textAlign = "center";
      const [lx, ly] = toPx(0.152, loss(0.152));
      ctx.fillText("local minimum", lx, ly + 18);
      const [gx, gy] = toPx(GLOBAL_X, LMIN);
      ctx.fillText(g.w < 480 ? "global min." : "global minimum", gx, gy + 18);

      // hover: tangent line and the gradient value
      if (s.hover != null && (s.status !== "running" || reduced.current)) {
        const hx = s.hover;
        const [px, py] = toPx(hx, loss(hx));
        const slopeData = grad(hx);
        const [, py2] = toPx(hx + 0.01, loss(hx) + slopeData * 0.01);
        const [px2] = toPx(hx + 0.01, 0);
        const m = (py2 - py) / (px2 - px);
        const len = 34;
        const dx = len / Math.sqrt(1 + m * m);
        ctx.strokeStyle = link;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(px - dx, py - m * dx);
        ctx.lineTo(px + dx, py + m * dx);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = link;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = "12.5px 'Source Serif 4', Georgia, serif";
        ctx.textAlign = px > g.w - 90 ? "right" : "left";
        ctx.fillText(
          `L′(θ) = ${slopeData.toFixed(2)}`,
          px + (px > g.w - 90 ? -8 : 8),
          py - 10
        );
      }

      // trail of iterates
      const n = s.trail.length;
      for (let i = 0; i < n; i++) {
        const [px, py] = toPx(s.trail[i], loss(s.trail[i]));
        const age = n - 1 - i;
        ctx.globalAlpha = Math.max(0.18, 0.7 - age * 0.015);
        ctx.fillStyle = ballCol;
        ctx.beginPath();
        ctx.arc(px, py, i === 0 ? 3 : 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // advance the simulation
      if (s.status === "running" && !reduced.current) {
        if (!s.hop) {
          const nx = step(s);
          const from = s.x;
          const dist = Math.abs(nx - from);
          // big hops take a little longer so the overshoot is visible
          const dur = Math.min(420, 45 + dist * 900);
          s.hop = { from, to: nx, t0: now, dur };
        }
        const h = s.hop;
        const t = Math.min(1, (now - h.t0) / h.dur);
        if (t >= 1) {
          s.iters += 1;
          if (h.to < -0.02 || h.to > 1.02 || !Number.isFinite(h.to)) {
            // launched off the chart
            const [px, py] = toPx(Math.min(1, Math.max(0, h.to)), loss(Math.min(1, Math.max(0, h.to))));
            s.fly = { x: px, y: py - 9, vx: h.to > 0.5 ? 260 : -260, vy: -380, t: now };
            s.x = Math.min(1, Math.max(0, h.to));
            finish(s, "diverged");
          } else {
            const moved = Math.abs(h.to - s.x);
            s.x = h.to;
            s.trail.push(h.to);
            s.hop = null;
            if (moved < TOL && Math.abs(s.v) < TOL) finish(s, "converged");
            else if (s.iters >= MAX_ITERS) finish(s, "budget");
            else if (now - lastReport > 60) {
              lastReport = now;
              report(s);
            }
          }
        }
      }

      // the ball
      let bx;
      let by;
      let look = 0;
      if (s.fly) {
        const dt = (now - s.fly.t) / 1000;
        bx = s.fly.x + s.fly.vx * dt;
        by = s.fly.y + s.fly.vy * dt + 0.5 * 1400 * dt * dt;
        look = Math.sign(s.fly.vx);
        if (by > g.h + 40) s.fly = null;
      } else if (s.x != null && s.status !== "diverged") {
        let x = s.x;
        let lift = 0;
        if (s.hop) {
          const t = Math.min(1, (now - s.hop.t0) / s.hop.dur);
          const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          x = s.hop.from + (s.hop.to - s.hop.from) * e;
          const span = Math.abs(toPx(s.hop.to, 0)[0] - toPx(s.hop.from, 0)[0]);
          lift = 4 * t * (1 - t) * Math.min(40, span * 0.35);
          look = Math.sign(s.hop.to - s.hop.from);
        }
        const [px, py] = toPx(Math.min(1, Math.max(0, x)), loss(Math.min(1, Math.max(0, x))));
        bx = px;
        by = py - 9 - lift;
      }
      if (bx != null) {
        const r = 9;
        ctx.fillStyle = ballCol;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
        // eyes: wide open when flying away, looking where it is going otherwise
        const scared = !!s.fly;
        const er = scared ? 3 : 2.6;
        ctx.fillStyle = "#fff";
        for (const ox of [-3.4, 3.4]) {
          ctx.beginPath();
          ctx.arc(bx + ox, by - 2, er, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#1d1d1b";
        const settled = s.status === "converged";
        for (const ox of [-3.4, 3.4]) {
          ctx.beginPath();
          ctx.arc(bx + ox + look * 1.1, by - 2 + (settled ? 0.9 : 0), scared ? 1 : 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!reduced.current || s.fly) raf = requestAnimationFrame(render);
    };

    draw.current = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(render);
    };

    resize();
    const ro = new ResizeObserver(() => {
      resize();
      draw.current();
    });
    ro.observe(wrap);
    const onScheme = () => draw.current();
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", onScheme);

    // a first run on load, from the left edge, to show what happens
    const t = setTimeout(() => {
      if (sim.current.status === "idle") start(0.035);
    }, reduced.current ? 0 : 700);

    draw.current();
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
      ro.disconnect();
      scheme.removeEventListener("change", onScheme);
    };
  }, [start, finish, report]);

  const localX = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return fromPx(e.clientX - rect.left);
  };

  const onPointerMove = (e) => {
    if (e.pointerType !== "mouse") return;
    sim.current.hover = localX(e);
    if (reduced.current) draw.current();
  };
  const onPointerLeave = () => {
    sim.current.hover = null;
    if (reduced.current) draw.current();
  };
  const onClick = (e) => {
    start(localX(e));
  };
  const onKey = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      start(Math.random() * 0.9 + 0.05);
    }
  };

  return (
    <figure className="figure" aria-labelledby="fig1-caption">
      <div ref={wrapRef} className="figure-plot">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="A loss curve with a local minimum on the left and a deeper global minimum on the right. A small red ball descends it by gradient descent."
          tabIndex={0}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          onClick={onClick}
          onKeyDown={onKey}
        />
      </div>
      <div className="figure-controls">
        <span className="label">Learning rate η:</span>{" "}
        {Object.keys(LR).map((k, i) => (
          <span key={k}>
            {i > 0 ? <span aria-hidden="true"> · </span> : null}
            <button
              type="button"
              className={"linklike" + (lr === k ? " is-active" : "")}
              aria-pressed={lr === k}
              onClick={() => setLr(k)}
            >
              {k}
            </button>
          </span>
        ))}
        <span aria-hidden="true"> &nbsp;/&nbsp; </span>
        <button
          type="button"
          className={"linklike" + (momentum ? " is-active" : "")}
          aria-pressed={momentum}
          onClick={() => setMomentum((m) => !m)}
        >
          momentum {momentum ? "on" : "off"}
        </button>
      </div>
      <figcaption id="fig1-caption">
        <span className="fig-num">Figure 1.</span> Gradient descent on the loss landscape of
        this homepage, θ ← θ − η∇L(θ).{" "}
        <span aria-live="polite">{caption}</span>
        {readout ? <span className="readout">{readout}</span> : null}
      </figcaption>
    </figure>
  );
}

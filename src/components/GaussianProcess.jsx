import { useEffect, useRef, useState } from "react";

// Figure 1: Gaussian process regression you can poke.
// Click the plot to add an observation and the posterior updates: the 95% band
// pinches shut around the data and three sample functions keep wobbling inside it.
// The wobble walks each sample along a great circle of Gaussian draws
// (Hennig, "Animating samples from Gaussian distributions", 2013), so every frame
// is still a valid sample from the current posterior.

const X_MIN = 0;
const X_MAX = 10;
const Y_MIN = -3;
const Y_MAX = 3;
const N = 96; // grid points
const LENGTH = 1.1; // kernel lengthscale
const SIGNAL = 1; // kernel variance
const NOISE = 0.02; // observation noise variance
const JITTER = 1e-6;
const SAMPLES = 3;
const MAX_POINTS = 24;
const TRANSITION_MS = 650;
const PAD = { l: 30, r: 10, t: 12, b: 24 };

const GRID = Array.from({ length: N }, (_, i) => X_MIN + ((X_MAX - X_MIN) * i) / (N - 1));

// what the "least sure" button asks; the visitor never sees it directly
const oracle = (x) => 1.1 * Math.sin(0.9 * x) + 0.45 * Math.cos(2.3 * x + 0.4) - 0.2;

const kernel = (a, b) => SIGNAL * Math.exp(-((a - b) ** 2) / (2 * LENGTH * LENGTH));

function randn() {
  let u = 0;
  while (u === 0) u = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}

const randVec = () => Float64Array.from({ length: N }, randn);

// in-place Cholesky of a dense n×n matrix (row-major), lower triangle; tolerant of tiny negatives
function cholesky(A, n) {
  const L = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i * n + j];
      for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
      if (i === j) L[i * n + i] = Math.sqrt(Math.max(s, 1e-12));
      else L[i * n + j] = s / L[j * n + j];
    }
  }
  return L;
}

// solve L x = b for lower-triangular L
function forward(L, b, n) {
  const x = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= L[i * n + k] * x[k];
    x[i] = s / L[i * n + i];
  }
  return x;
}

// solve Lᵀ x = b
function backward(L, b, n) {
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k];
    x[i] = s / L[i * n + i];
  }
  return x;
}

// Posterior mean, standard deviation and a Cholesky factor of the covariance on the grid.
function posterior(points) {
  const n = points.length;
  const mean = new Float64Array(N);
  const cov = new Float64Array(N * N);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j <= i; j++) {
      const k = kernel(GRID[i], GRID[j]);
      cov[i * N + j] = k;
      cov[j * N + i] = k;
    }
  }
  let logml = 0;

  if (n > 0) {
    const K = new Float64Array(n * n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) K[i * n + j] = kernel(points[i].x, points[j].x);
      K[i * n + i] += NOISE;
    }
    const Lk = cholesky(K, n);
    const y = Float64Array.from(points, (p) => p.y);
    const alpha = backward(Lk, forward(Lk, y, n), n);

    // V = Lk⁻¹ K(X, grid), one column per grid point
    const V = new Float64Array(n * N);
    const col = new Float64Array(n);
    for (let g = 0; g < N; g++) {
      let m = 0;
      for (let i = 0; i < n; i++) {
        col[i] = kernel(points[i].x, GRID[g]);
        m += col[i] * alpha[i];
      }
      mean[g] = m;
      const v = forward(Lk, col, n);
      for (let i = 0; i < n; i++) V[i * N + g] = v[i];
    }
    for (let a = 0; a < N; a++) {
      for (let b = 0; b <= a; b++) {
        let s = 0;
        for (let i = 0; i < n; i++) s += V[i * N + a] * V[i * N + b];
        cov[a * N + b] -= s;
        cov[b * N + a] = cov[a * N + b];
      }
    }

    let fit = 0;
    let logdet = 0;
    for (let i = 0; i < n; i++) {
      fit += y[i] * alpha[i];
      logdet += Math.log(Lk[i * n + i]);
    }
    logml = -0.5 * fit - logdet - 0.5 * n * Math.log(2 * Math.PI);
  }

  const std = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    std[i] = Math.sqrt(Math.max(cov[i * N + i], 0));
    cov[i * N + i] += JITTER;
  }
  return { mean, std, L: cholesky(cov, N), logml };
}

const gridIndex = (x) =>
  Math.max(0, Math.min(N - 1, Math.round(((x - X_MIN) / (X_MAX - X_MIN)) * (N - 1))));

function caption(points, event) {
  const n = points.length;
  if (event?.type === "surprise") {
    return `That observation landed ${event.z.toFixed(1)}σ from where the model expected it. It updated its beliefs without complaint, which is more than most reviewers manage.`;
  }
  if (event?.type === "retract") {
    return "Observation retracted. The uncertainty comes straight back, as it should.";
  }
  if (event?.type === "query") {
    return `It asked for a label at x = ${event.x.toFixed(1)}, where it was least sure. This is called active learning, and it is the closest a model gets to asking a good question.`;
  }
  if (n === 0) {
    return "A Gaussian process prior over functions: zero mean, squared-exponential kernel, no opinions yet. Click anywhere on the plot to give it an observation.";
  }
  if (n === 1) {
    return "One data point, and it already behaves as if it had been there. The band pinches shut around it and stays wide everywhere else.";
  }
  if (n <= 4) {
    return "Each observation shrinks the 95% band nearby. Far from the data the model still shrugs, which is the honest answer.";
  }
  if (n <= 9) {
    return "The posterior is getting confident. The three sample functions still disagree, but only in the gaps. Click a point to take it back.";
  }
  return `n = ${n}. The model now speaks with the confidence of a second-year PhD student. It is still unsure past the edges, and so am I.`;
}

function readColors(el) {
  const cs = getComputedStyle(el);
  const v = (name) => cs.getPropertyValue(name).trim();
  return {
    text: v("--text"),
    muted: v("--muted"),
    rule: v("--rule"),
    accent: v("--accent"),
    band: v("--band"),
    sample: v("--sample"),
    obs: v("--obs"),
    bg: v("--bg"),
  };
}

export default function GaussianProcess() {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const apiRef = useRef(null);
  const [state, setState] = useState({ points: [], event: null, logml: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return undefined;
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let points = [];
    let colors = readColors(wrap);
    let W = 0;
    let H = 0;
    let target = posterior(points);
    let shown = { mean: target.mean.slice(), std: target.std.slice(), L: target.L.slice() };
    let from = null;
    let tStart = 0;
    let hover = null; // x in data units
    let raf = 0;
    let visible = true;
    let last = performance.now();

    const samples = Array.from({ length: SAMPLES }, (_, i) => ({
      u: randVec(),
      v: randVec(),
      theta: (i * Math.PI) / 7,
      speed: 0.32 + 0.09 * i, // radians per second
    }));

    const px = (x) => PAD.l + ((x - X_MIN) / (X_MAX - X_MIN)) * (W - PAD.l - PAD.r);
    const py = (y) => PAD.t + ((Y_MAX - y) / (Y_MAX - Y_MIN)) * (H - PAD.t - PAD.b);
    const dx = (p) => X_MIN + ((p - PAD.l) / (W - PAD.l - PAD.r)) * (X_MAX - X_MIN);
    const dy = (p) => Y_MAX - ((p - PAD.t) / (H - PAD.t - PAD.b)) * (Y_MAX - Y_MIN);

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = wrap.clientWidth;
      H = W < 520 ? 190 : 230;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function update(event) {
      const prev = shown;
      target = posterior(points);
      if (reduceMotion) {
        shown = { mean: target.mean.slice(), std: target.std.slice(), L: target.L.slice() };
        from = null;
      } else {
        from = { mean: prev.mean.slice(), std: prev.std.slice(), L: prev.L.slice() };
        tStart = performance.now();
      }
      setState({ points: points.slice(), event, logml: target.logml });
      if (!raf) raf = requestAnimationFrame(frame);
    }

    function addPoint(x, y, kind) {
      const i = gridIndex(x);
      const s = Math.sqrt(target.std[i] ** 2 + NOISE);
      const z = Math.abs(y - target.mean[i]) / s;
      points.push({ x, y });
      if (points.length > MAX_POINTS) points.shift();
      let event = null;
      if (kind === "query") event = { type: "query", x };
      else if (z > 3 && points.length > 1) event = { type: "surprise", z };
      update(event);
    }

    function blend(now) {
      if (!from) return;
      const t = Math.min(1, (now - tStart) / TRANSITION_MS);
      const e = 1 - (1 - t) ** 3;
      for (let i = 0; i < N; i++) {
        shown.mean[i] = from.mean[i] + (target.mean[i] - from.mean[i]) * e;
        shown.std[i] = from.std[i] + (target.std[i] - from.std[i]) * e;
      }
      for (let i = 0; i < N * N; i++) shown.L[i] = from.L[i] + (target.L[i] - from.L[i]) * e;
      if (t >= 1) from = null;
    }

    function drawSample(s) {
      const c = Math.cos(s.theta);
      const sn = Math.sin(s.theta);
      const L = shown.L;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        let f = shown.mean[i];
        for (let k = 0; k <= i; k++) f += L[i * N + k] * (s.u[k] * c + s.v[k] * sn);
        const X = px(GRID[i]);
        const Y = py(f);
        if (i === 0) ctx.moveTo(X, Y);
        else ctx.lineTo(X, Y);
      }
      ctx.stroke();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.font = "italic 12px 'Source Serif 4', Georgia, serif";
      ctx.textBaseline = "middle";

      // axes
      ctx.strokeStyle = colors.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PAD.l, PAD.t);
      ctx.lineTo(PAD.l, H - PAD.b);
      ctx.lineTo(W - PAD.r, H - PAD.b);
      ctx.stroke();
      ctx.fillStyle = colors.muted;
      ctx.textAlign = "right";
      for (const y of [-2, 0, 2]) {
        ctx.fillText(String(y).replace("-", "−"), PAD.l - 7, py(y));
        ctx.beginPath();
        ctx.moveTo(PAD.l - 3, py(y));
        ctx.lineTo(PAD.l, py(y));
        ctx.stroke();
      }
      ctx.textAlign = "center";
      for (let x = 0; x <= 10; x += 2) {
        ctx.fillText(String(x), px(x), H - PAD.b + 13);
        ctx.beginPath();
        ctx.moveTo(px(x), H - PAD.b);
        ctx.lineTo(px(x), H - PAD.b + 3);
        ctx.stroke();
      }

      ctx.save();
      ctx.beginPath();
      ctx.rect(PAD.l + 1, PAD.t - 4, W - PAD.l - PAD.r, H - PAD.t - PAD.b + 3);
      ctx.clip();

      // 95% band
      ctx.fillStyle = colors.band;
      ctx.beginPath();
      for (let i = 0; i < N; i++) ctx.lineTo(px(GRID[i]), py(shown.mean[i] + 1.96 * shown.std[i]));
      for (let i = N - 1; i >= 0; i--) ctx.lineTo(px(GRID[i]), py(shown.mean[i] - 1.96 * shown.std[i]));
      ctx.closePath();
      ctx.fill();

      // sample functions
      ctx.strokeStyle = colors.sample;
      ctx.lineWidth = 1;
      ctx.lineJoin = "round";
      samples.forEach(drawSample);

      // posterior mean
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < N; i++) ctx.lineTo(px(GRID[i]), py(shown.mean[i]));
      ctx.stroke();

      // hover: the predictive marginal at x, drawn sideways
      if (hover !== null) {
        const i = gridIndex(hover);
        const X = px(GRID[i]);
        const m = shown.mean[i];
        const s = Math.max(shown.std[i], 0.02);
        ctx.strokeStyle = colors.muted;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(X, PAD.t);
        ctx.lineTo(X, H - PAD.b);
        ctx.stroke();
        ctx.setLineDash([]);
        const width = 34;
        ctx.strokeStyle = colors.text;
        ctx.beginPath();
        for (let k = -40; k <= 40; k++) {
          const y = m + (k / 40) * 3.2 * s;
          const d = Math.exp(-0.5 * ((y - m) / s) ** 2);
          ctx.lineTo(X + d * width, py(y));
        }
        ctx.stroke();
      }

      ctx.restore();

      // observations
      for (const p of points) {
        ctx.fillStyle = colors.obs;
        ctx.strokeStyle = colors.bg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px(p.x), py(p.y), 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (hover !== null) {
        const i = gridIndex(hover);
        ctx.fillStyle = colors.muted;
        ctx.textAlign = "right";
        ctx.fillText(
          `x = ${GRID[i].toFixed(1)}   μ = ${shown.mean[i].toFixed(2)}   σ = ${shown.std[i].toFixed(2)}`.replace(/-/g, "−"),
          W - PAD.r - 2,
          PAD.t + 4
        );
      }
    }

    function frame(now) {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduceMotion) {
        for (const s of samples) {
          s.theta += s.speed * dt;
          // at a quarter turn the sample equals v exactly; start a new arc from there
          if (s.theta >= Math.PI / 2) {
            s.theta -= Math.PI / 2;
            s.u = s.v;
            s.v = randVec();
          }
        }
      }
      blend(now);
      draw();
      if (visible && (!reduceMotion || from)) raf = requestAnimationFrame(frame);
    }

    // pointer handling: a short tap adds a point, tapping an existing point removes it
    let down = null;
    const local = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e) => {
      down = { ...local(e), t: performance.now() };
    };
    const onUp = (e) => {
      if (!down) return;
      const p = local(e);
      const moved = Math.hypot(p.x - down.x, p.y - down.y);
      down = null;
      if (moved > 8 || p.x < PAD.l - 4 || p.y > H - PAD.b + 4) return;
      const hitR = e.pointerType === "touch" ? 16 : 9;
      const hit = points.findIndex((q) => Math.hypot(px(q.x) - p.x, py(q.y) - p.y) < hitR);
      if (hit >= 0) {
        points.splice(hit, 1);
        update({ type: "retract" });
        return;
      }
      const x = Math.max(X_MIN, Math.min(X_MAX, dx(p.x)));
      const y = Math.max(Y_MIN + 0.2, Math.min(Y_MAX - 0.2, dy(p.y)));
      addPoint(x, y);
    };
    const onMove = (e) => {
      if (e.pointerType !== "mouse") return;
      const p = local(e);
      hover = p.x >= PAD.l && p.x <= W - PAD.r ? dx(p.x) : null;
      const hit = points.some((q) => Math.hypot(px(q.x) - p.x, py(q.y) - p.y) < 9);
      canvas.style.cursor = hit ? "pointer" : "crosshair";
      if (reduceMotion) draw();
    };
    const onLeave = () => {
      hover = null;
      down = null;
      if (reduceMotion) draw();
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointercancel", onLeave);

    const onResize = () => {
      resize();
      draw();
    };
    window.addEventListener("resize", onResize);

    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = () => {
      colors = readColors(wrap);
      draw();
    };
    scheme.addEventListener("change", onScheme);

    // only animate while the figure is on screen
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(canvas);

    apiRef.current = {
      reset() {
        points = [];
        update(null);
      },
      query() {
        // active learning: ask for a label where the posterior is least sure
        let best = 0;
        for (let i = 1; i < N; i++) if (target.std[i] > target.std[best]) best = i;
        const x = GRID[best];
        addPoint(x, oracle(x) + 0.08 * randn(), "query");
      },
    };

    // the font may load after the first paint
    if (document.fonts?.ready) document.fonts.ready.then(() => draw());

    resize();
    draw();
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", onResize);
      scheme.removeEventListener("change", onScheme);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointercancel", onLeave);
    };
  }, []);

  const n = state.points.length;

  return (
    <figure className="gp">
      <div ref={wrapRef} className="gp-plot">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Gaussian process regression plot with ${n} observation${n === 1 ? "" : "s"}: posterior mean, 95% band and three sample functions.`}
        />
      </div>
      <figcaption>
        <span className="gp-label">Figure 1.</span>{" "}
        <span aria-live="polite">{caption(state.points, state.event)}</span>
        <span className="gp-meta">
          <span>
            n = {n}
            {n > 0 ? (
              <>
                {" "}
                · log p(y | X) = {state.logml.toFixed(2).replace("-", "−")}
              </>
            ) : null}
          </span>
          <span className="gp-actions">
            <button type="button" className="linklike" onClick={() => apiRef.current?.query()}>
              ask where it&rsquo;s least sure
            </button>
            {n > 0 ? (
              <>
                <span aria-hidden="true"> · </span>
                <button type="button" className="linklike" onClick={() => apiRef.current?.reset()}>
                  back to the prior
                </button>
              </>
            ) : null}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

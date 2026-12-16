import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// Plot geometry (SVG user units)
const W = 280;
const H = 200;
const PAD = { l: 8, r: 8, t: 8, b: 8 };
const X0 = -1;
const X1 = 1;
const Y0 = -1.35;
const Y1 = 1.35;

const EW = 280; // error inset
const EH = 96;
const EPAD = { l: 8, r: 8, t: 10, b: 16 };

const MAX_DEG = 9; // 10 training points, so degree 9 interpolates them exactly
const SAMPLES = 140;

const truth = (x) => 0.75 * Math.sin(2.6 * x + 0.3) + 0.15 * x;

// Small seeded RNG so the "noise" is the same on every visit
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function gauss(r) {
  const u = Math.max(r(), 1e-9);
  const v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function makePoints(n, seed, sigma, jitter) {
  const r = rng(seed);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const x = -0.92 + (1.84 * (i + 0.5 + (r() - 0.5) * jitter)) / n;
    pts.push({ x, y: truth(x) + sigma * gauss(r) });
  }
  return pts;
}

const TRAIN0 = makePoints(10, 6, 0.25, 0.9);
const TEST = makePoints(9, 4242, 0.2, 0.9);

// Legendre basis keeps the normal equations well conditioned on [-1, 1]
function legendre(x, d) {
  const p = new Array(d + 1);
  p[0] = 1;
  if (d >= 1) p[1] = x;
  for (let k = 2; k <= d; k++) p[k] = ((2 * k - 1) * x * p[k - 1] - (k - 1) * p[k - 2]) / k;
  return p;
}

// Least squares with a whisker of ridge so coincident points don't explode the solver
function fit(points, d) {
  const m = d + 1;
  const A = Array.from({ length: m }, () => new Array(m + 1).fill(0));
  for (const pt of points) {
    const phi = legendre(pt.x, d);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) A[i][j] += phi[i] * phi[j];
      A[i][m] += phi[i] * pt.y;
    }
  }
  for (let i = 0; i < m; i++) A[i][i] += 1e-9;
  // Gaussian elimination with partial pivoting
  for (let c = 0; c < m; c++) {
    let piv = c;
    for (let r = c + 1; r < m; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]];
    const div = A[c][c] || 1e-12;
    for (let r = c + 1; r < m; r++) {
      const f = A[r][c] / div;
      if (!f) continue;
      for (let k = c; k <= m; k++) A[r][k] -= f * A[c][k];
    }
  }
  const w = new Array(m).fill(0);
  for (let i = m - 1; i >= 0; i--) {
    let s = A[i][m];
    for (let k = i + 1; k < m; k++) s -= A[i][k] * w[k];
    w[i] = s / (A[i][i] || 1e-12);
  }
  return w;
}

const evalAt = (w, x) => legendre(x, w.length - 1).reduce((s, p, i) => s + p * w[i], 0);

const mse = (w, pts) => pts.reduce((s, p) => s + (evalAt(w, p.x) - p.y) ** 2, 0) / pts.length;

const XS = Array.from({ length: SAMPLES }, (_, i) => X0 + ((X1 - X0) * i) / (SAMPLES - 1));

const sx = (x) => PAD.l + ((x - X0) / (X1 - X0)) * (W - PAD.l - PAD.r);
const sy = (y) => PAD.t + ((Y1 - y) / (Y1 - Y0)) * (H - PAD.t - PAD.b);
const ix = (px) => X0 + ((px - PAD.l) / (W - PAD.l - PAD.r)) * (X1 - X0);
const iy = (py) => Y1 - ((py - PAD.t) / (H - PAD.t - PAD.b)) * (Y1 - Y0);

function curvePath(ys) {
  // Clamp far outside the frame so the path stays sane; the clipPath does the rest
  return ys
    .map((y, i) => `${i ? "L" : "M"}${sx(XS[i]).toFixed(1)} ${sy(Math.max(-40, Math.min(40, y))).toFixed(1)}`)
    .join(" ");
}

function verdict(d, testErr, bestDeg) {
  if (d === 0) return "A horizontal line. High bias, zero effort, and honestly a fair summary of most Mondays.";
  if (d === 1) return "A straight line. Underfit, but it will survive peer review.";
  if (d === MAX_DEG) return "Training error: zero. The model has memorised all ten points and understood none of them.";
  if (d >= MAX_DEG - 2) return "Train error collapses, test error books a flight. This is called overfitting, or ‘a strong result’ in a rebuttal.";
  if (d === bestDeg) return "About right: lowest held-out error. Unfortunately nobody will cite this.";
  if (d < bestDeg) return "Getting there. Still a bit more bias than variance.";
  if (testErr > 1) return "The curve has started fitting the noise, and the noise has started enjoying it.";
  return "Slightly more flexible than it needs to be. Like the author's deadlines.";
}

const fmt = (v) => (v >= 100 ? v.toExponential(1).replace("e+", "e") : v >= 10 ? v.toFixed(1) : v < 0.0005 ? "0.000" : v.toFixed(3));

export default function OverfitFigure() {
  const [train, setTrain] = useState(TRAIN0);
  const [deg, setDeg] = useState(1);
  const [dragging, setDragging] = useState(-1);
  const [shown, setShown] = useState(() => XS.map((x) => evalAt(fit(TRAIN0, 1), x)));
  const svgRef = useRef(null);
  const shownRef = useRef(shown);
  const animRef = useRef(0);
  const reduced = useRef(false);

  const w = useMemo(() => fit(train, deg), [train, deg]);
  const target = useMemo(() => XS.map((x) => evalAt(w, x)), [w]);

  // Train / test error for every degree, for the little inset plot
  const curve = useMemo(() => {
    const rows = [];
    for (let d = 0; d <= MAX_DEG; d++) {
      const wd = fit(train, d);
      rows.push({ d, tr: mse(wd, train), te: mse(wd, TEST) });
    }
    return rows;
  }, [train]);
  const bestDeg = curve.reduce((b, r) => (r.te < curve[b].te ? r.d : b), 0);

  // Morph the displayed curve towards the new fit with a slight, springy overshoot
  useEffect(() => {
    cancelAnimationFrame(animRef.current);
    if (dragging >= 0 || reduced.current) {
      shownRef.current = target;
      setShown(target);
      return undefined;
    }
    const from = shownRef.current;
    const t0 = performance.now();
    const dur = 520;
    const ease = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; // easeOutBack
    const step = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      const e = ease(t);
      const next = from.map((y0, i) => {
        const a = Math.max(-40, Math.min(40, y0));
        const b = Math.max(-40, Math.min(40, target[i]));
        return a + (b - a) * e;
      });
      shownRef.current = next;
      setShown(next);
      if (t < 1) animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
  }, [target, dragging]);

  // A small hello: walk from a line to the sweet spot, then stop
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced.current) {
      setDeg(4);
      return undefined;
    }
    const ids = [2, 3, 4].map((d, i) => setTimeout(() => setDeg(d), 700 + i * 550));
    return () => ids.forEach(clearTimeout);
  }, []);

  const toData = useCallback((e) => {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return {
      x: Math.max(-0.98, Math.min(0.98, ix(p.x))),
      y: Math.max(Y0 + 0.05, Math.min(Y1 - 0.05, iy(p.y))),
    };
  }, []);

  const onDown = (i) => (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(i);
  };
  const onMove = (i) => (e) => {
    if (dragging !== i) return;
    const p = toData(e);
    setTrain((t) => t.map((q, k) => (k === i ? p : q)));
  };
  const onUp = () => setDragging(-1);

  const onKeyPoint = (i) => (e) => {
    const dy = { ArrowUp: 0.08, ArrowDown: -0.08 }[e.key];
    const dx = { ArrowRight: 0.04, ArrowLeft: -0.04 }[e.key];
    if (dy === undefined && dx === undefined) return;
    e.preventDefault();
    setTrain((t) =>
      t.map((q, k) =>
        k === i
          ? {
              x: Math.max(-0.98, Math.min(0.98, q.x + (dx || 0))),
              y: Math.max(Y0 + 0.05, Math.min(Y1 - 0.05, q.y + (dy || 0))),
            }
          : q
      )
    );
  };

  // Error inset scales (log y)
  const lmin = Math.log10(1e-3);
  const lmax = Math.log10(25);
  const ex = (d) => EPAD.l + (d / MAX_DEG) * (EW - EPAD.l - EPAD.r);
  const ey = (v) => {
    const l = Math.max(lmin, Math.min(lmax, Math.log10(Math.max(v, 1e-6))));
    return EPAD.t + ((lmax - l) / (lmax - lmin)) * (EH - EPAD.t - EPAD.b);
  };
  const line = (key) => curve.map((r, i) => `${i ? "L" : "M"}${ex(r.d).toFixed(1)} ${ey(r[key]).toFixed(1)}`).join(" ");

  const cur = curve[deg];
  const wiggles = cur.te > 1;

  return (
    <figure className="overfit" aria-labelledby="fig1-cap">
      <svg
        ref={svgRef}
        className={`overfit-plot${wiggles ? " is-wild" : ""}`}
        viewBox={`0 0 ${W} ${H}`}
        role="group"
        aria-label={`Polynomial of degree ${deg} fit to ten draggable points`}
      >
        <defs>
          <clipPath id="ofclip">
            <rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
          </clipPath>
        </defs>
        <rect className="overfit-frame" x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
        <path className="overfit-truth" d={curvePath(XS.map(truth))} clipPath="url(#ofclip)" />
        <path className="overfit-fit" d={curvePath(shown)} clipPath="url(#ofclip)" />
        {TEST.map((p, i) => (
          <circle key={`t${i}`} className="overfit-test" cx={sx(p.x)} cy={sy(p.y)} r={3.6} />
        ))}
        {train.map((p, i) => (
          <g key={`p${i}`}>
            <circle
              className={`overfit-hit${dragging === i ? " is-grabbed" : ""}`}
              cx={sx(p.x)}
              cy={sy(p.y)}
              r={13}
              tabIndex={0}
              role="slider"
              aria-label={`Training point ${i + 1}`}
              aria-valuetext={`x ${p.x.toFixed(2)}, y ${p.y.toFixed(2)}`}
              aria-valuenow={Number(p.y.toFixed(2))}
              onPointerDown={onDown(i)}
              onPointerMove={onMove(i)}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onKeyDown={onKeyPoint(i)}
            />
            <circle className="overfit-train" cx={sx(p.x)} cy={sy(p.y)} r={dragging === i ? 5.5 : 4.2} />
          </g>
        ))}
      </svg>

      <label className="overfit-slider">
        <span>
          degree <i>d</i> = <span className="num">{deg}</span>
        </span>
        <input
          type="range"
          min={0}
          max={MAX_DEG}
          step={1}
          value={deg}
          onChange={(e) => setDeg(Number(e.target.value))}
          aria-label="Polynomial degree"
        />
      </label>

      <svg className="overfit-err" viewBox={`0 0 ${EW} ${EH}`} aria-hidden="true">
        <line className="overfit-axis" x1={EPAD.l} x2={EW - EPAD.r} y1={EH - EPAD.b} y2={EH - EPAD.b} />
        <line className="overfit-now" x1={ex(deg)} x2={ex(deg)} y1={EPAD.t - 4} y2={EH - EPAD.b} />
        <path className="overfit-err-train" d={line("tr")} />
        <path className="overfit-err-test" d={line("te")} />
        <circle className="overfit-dot-test" cx={ex(deg)} cy={ey(cur.te)} r={3} />
        <circle className="overfit-dot-train" cx={ex(deg)} cy={ey(cur.tr)} r={3} />
        <text x={EPAD.l} y={EH - 3}>simple</text>
        <text x={EW - EPAD.r} y={EH - 3} textAnchor="end">
          wiggly
        </text>
        <text x={EW - EPAD.r} y={EPAD.t - 1} textAnchor="end">
          error (log scale)
        </text>
        <text x={EPAD.l + 2} y={ey(curve[0].te) - 5}>
          test - -, train —
        </text>
      </svg>

      <figcaption id="fig1-cap">
        <b>Fig.&nbsp;1.</b> Least-squares polynomial of degree <i>d</i> fit to the ten filled points (drag them).
        Hollow points are held out; you may not touch them, which is rather the point. Below: error against <i>d</i>. Train MSE{" "}
        <span className="num">{fmt(cur.tr)}</span>, test MSE <span className="num">{fmt(cur.te)}</span>.{" "}
        <span aria-live="polite">{verdict(deg, cur.te, bestDeg)}</span>
      </figcaption>
    </figure>
  );
}

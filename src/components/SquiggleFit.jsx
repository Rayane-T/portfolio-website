import { useCallback, useEffect, useRef, useState } from "react";
import { createNet, predict, step, bendAt, weightOf } from "../lib/tinynet";

// Fig. 1: draw a curve, and a one-hidden-layer tanh network fits it live.
// Coordinates: x and y both run from -1 to 1 inside the plot area, y up.

const WIDTHS = [2, 4, 16, 64];
const DEFAULT_WIDTH = 16;
const SAMPLES = 96; // points the drawn curve is resampled to
const STEPS_PER_FRAME = 3;
const LR = 0.02;
const MAX_STEPS = 4000;
const DONE = 0.004; // relative MSE (MSE / variance of y) that counts as "fitted"

function defaultCurve() {
  const xs = [];
  const ys = [];
  for (let k = 0; k < SAMPLES; k++) {
    const x = -0.88 + (1.76 * k) / (SAMPLES - 1);
    xs.push(x);
    ys.push(0.42 * Math.sin(3.6 * x + 0.4) + 0.22 * Math.sin(10.5 * x + 1) - 0.08);
  }
  return { xs, ys, notFunction: false };
}

function randomCurve() {
  const f = [1 + 3 * Math.random(), 5 + 7 * Math.random(), 13 + 6 * Math.random()];
  const ph = f.map(() => 6.28 * Math.random());
  const amp = [0.4, 0.22, 0.1].map((a) => a * (0.6 + 0.6 * Math.random()));
  const xs = [];
  const ys = [];
  for (let k = 0; k < SAMPLES; k++) {
    const x = -0.88 + (1.76 * k) / (SAMPLES - 1);
    let y = 0;
    for (let j = 0; j < 3; j++) y += amp[j] * Math.sin(f[j] * x + ph[j]);
    xs.push(x);
    ys.push(Math.max(-0.9, Math.min(0.9, y)));
  }
  return { xs, ys, notFunction: false };
}

// resample a hand-drawn stroke to evenly spaced points along its length
function resample(stroke) {
  const len = [0];
  for (let i = 1; i < stroke.length; i++) {
    const dx = stroke[i].x - stroke[i - 1].x;
    const dy = stroke[i].y - stroke[i - 1].y;
    len.push(len[i - 1] + Math.hypot(dx, dy));
  }
  const total = len[len.length - 1];
  const xs = [];
  const ys = [];
  let j = 0;
  for (let k = 0; k < SAMPLES; k++) {
    const s = (total * k) / (SAMPLES - 1);
    while (j < stroke.length - 2 && len[j + 1] < s) j++;
    const seg = len[j + 1] - len[j] || 1;
    const t = Math.min(1, Math.max(0, (s - len[j]) / seg));
    xs.push(stroke[j].x + t * (stroke[j + 1].x - stroke[j].x));
    ys.push(stroke[j].y + t * (stroke[j + 1].y - stroke[j].y));
  }
  // a function has one y per x: flag strokes that double back noticeably
  let back = 0;
  let fwd = 0;
  for (let i = 1; i < stroke.length; i++) {
    const dx = stroke[i].x - stroke[i - 1].x;
    if (dx < 0) back -= dx;
    else fwd += dx;
  }
  const notFunction = Math.min(back, fwd) > 0.12;
  return { xs, ys, notFunction };
}

function variance(ys) {
  const m = ys.reduce((a, b) => a + b, 0) / ys.length;
  return Math.max(1e-4, ys.reduce((a, b) => a + (b - m) * (b - m), 0) / ys.length);
}

function caption({ steps, rel, width, drawings, notFunction, drawing, done, stalled }) {
  if (drawing) return "Recording. Take your time; the network has nowhere to be.";
  if (notFunction && steps > 150)
    return "This curve doubles back, so it is not a function. The network is averaging the overlap and has chosen not to comment.";
  if (done) {
    if (drawings >= 4)
      return `Fitted at epoch ${steps}. That is curve number ${drawings}. The network would like to know what these are for.`;
    return `Fitted at epoch ${steps}. Exactly as Cybenko (1989) promised, give or take an optimiser.`;
  }
  if (stalled) {
    if (width <= 2)
      return `${width} hidden units. The theorem says enough units can fit anything; it never said ${width} was enough.`;
    if (width <= 4)
      return `${width} hidden units, relative error ${rel.toFixed(3)}. Doing its best. Its best has limits.`;
    if (rel < 0.03)
      return `Stopped at epoch ${steps}, relative error ${rel.toFixed(3)}. Close enough for a conference deadline.`;
    return `Plateaued at relative error ${rel.toFixed(3)}. More width or more patience; it has run out of patience.`;
  }
  if (steps < 40) return `Epoch ${steps}. The network has seen your curve and is thinking about it.`;
  if (rel > 0.25) return `Epoch ${steps}. It has grasped the general concept of a line.`;
  if (rel > 0.06) return `Epoch ${steps}. Large wiggles first, small ones later. Much like a thesis.`;
  return `Epoch ${steps}. Relative error ${rel.toFixed(3)} and falling. Nearly there, says every PhD student.`;
}

export default function SquiggleFit() {
  const canvasRef = useRef(null);
  const st = useRef(null);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [info, setInfo] = useState({
    steps: 0,
    rel: 1,
    width: DEFAULT_WIDTH,
    drawings: 0,
    notFunction: false,
    drawing: false,
    done: false,
    stalled: false,
  });

  if (!st.current) {
    st.current = {
      data: defaultCurve(),
      net: null,
      width: DEFAULT_WIDTH,
      steps: 0,
      rel: 1,
      best: Infinity,
      bestAt: 0,
      done: false,
      stalled: false,
      stroke: null,
      drawings: 0,
      visible: true,
      running: false,
      reduced: false,
      raf: 0,
      lastInfo: 0,
    };
  }

  const draw = useCallback(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const s = st.current;
    const ctx = cv.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth;
    const H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const css = getComputedStyle(cv);
    const ink = css.getPropertyValue("--text").trim() || "#1d1d1b";
    const muted = css.getPropertyValue("--muted").trim() || "#6b6a66";
    const rule = css.getPropertyValue("--rule").trim() || "#e4e2dc";
    const accent = css.getPropertyValue("--accent").trim() || "#c8371d";

    const padB = 18;
    const px = (x) => ((x + 1) / 2) * W;
    const py = (y) => ((1 - y) / 2) * (H - padB);

    // axis
    ctx.strokeStyle = rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, py(0) + 0.5);
    ctx.lineTo(W, py(0) + 0.5);
    ctx.moveTo(0, H - padB + 0.5);
    ctx.lineTo(W, H - padB + 0.5);
    ctx.stroke();

    // target: the drawn curve, as pencil dots
    const pts = s.stroke
      ? s.stroke
      : s.data.xs.map((x, i) => ({ x, y: s.data.ys[i] }));
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.55;
    if (s.stroke) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(px(p.x), py(p.y)) : ctx.moveTo(px(p.x), py(p.y))));
      ctx.stroke();
    } else {
      for (const p of pts) {
        ctx.beginPath();
        ctx.arc(px(p.x), py(p.y), 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    if (!s.net || s.stroke) return;

    // where each hidden unit bends: one tick per unit, darker for heavier weights
    let wmax = 1e-6;
    for (let i = 0; i < s.net.n; i++) wmax = Math.max(wmax, Math.abs(weightOf(s.net, i)));
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < s.net.n; i++) {
      const bx = bendAt(s.net, i);
      if (!(bx > -1 && bx < 1)) continue;
      ctx.globalAlpha = 0.2 + 0.8 * (Math.abs(weightOf(s.net, i)) / wmax);
      ctx.beginPath();
      ctx.moveTo(px(bx), H - padB + 3);
      ctx.lineTo(px(bx), H - padB + 11);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // the network: solid over the data, dashed where it is extrapolating
    const x0 = Math.min(...s.data.xs);
    const x1 = Math.max(...s.data.xs);
    const seg = (a, b, dashed) => {
      if (b <= a) return;
      ctx.setLineDash(dashed ? [3, 4] : []);
      ctx.globalAlpha = dashed ? 0.6 : 1;
      ctx.beginPath();
      const n = Math.max(2, Math.ceil(((b - a) / 2) * W / 2));
      for (let k = 0; k <= n; k++) {
        const x = a + ((b - a) * k) / n;
        const y = Math.max(-1.6, Math.min(1.6, predict(s.net, x)));
        k ? ctx.lineTo(px(x), py(y)) : ctx.moveTo(px(x), py(y));
      }
      ctx.stroke();
    };
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.25;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    seg(-1, x0, true);
    seg(x1, 1, true);
    seg(x0, x1, false);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    ctx.fillStyle = muted;
    ctx.font = "italic 12px 'Source Serif 4', Georgia, serif";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("x", W - 10, py(0) - 5);
  }, []);

  const publish = useCallback((force) => {
    const s = st.current;
    const now = performance.now();
    if (!force && now - s.lastInfo < 120) return;
    s.lastInfo = now;
    setInfo({
      steps: s.steps,
      rel: s.rel,
      width: s.width,
      drawings: s.drawings,
      notFunction: s.data.notFunction,
      drawing: !!s.stroke,
      done: s.done,
      stalled: s.stalled,
    });
  }, []);

  const trainSome = useCallback((k) => {
    const s = st.current;
    const vr = variance(s.data.ys);
    for (let i = 0; i < k && !s.done && !s.stalled; i++) {
      const l = step(s.net, s.data.xs, s.data.ys, LR);
      s.steps += 1;
      s.rel = l / vr;
      if (s.rel < s.best * 0.97) {
        s.best = s.rel;
        s.bestAt = s.steps;
      }
      if (s.rel < DONE) s.done = true;
      else if (s.steps >= MAX_STEPS || (s.steps > 600 && s.steps - s.bestAt > 700)) s.stalled = true;
    }
  }, []);

  const loop = useCallback(() => {
    const s = st.current;
    s.raf = 0;
    if (!s.running || !s.visible || document.hidden || s.stroke) return;
    trainSome(STEPS_PER_FRAME);
    draw();
    publish(s.done || s.stalled);
    if (s.done || s.stalled) {
      s.running = false;
      return;
    }
    s.raf = requestAnimationFrame(loop);
  }, [draw, publish, trainSome]);

  const kick = useCallback(() => {
    const s = st.current;
    if (!s.running || s.raf) return;
    s.raf = requestAnimationFrame(loop);
  }, [loop]);

  const restart = useCallback(
    (data) => {
      const s = st.current;
      if (data) s.data = data;
      s.net = createNet(s.width);
      s.steps = 0;
      s.rel = 1;
      s.best = Infinity;
      s.bestAt = 0;
      s.done = false;
      s.stalled = false;
      if (s.reduced) {
        // no animation: train to the end at once and show the result
        trainSome(MAX_STEPS);
        draw();
        publish(true);
        return;
      }
      s.running = true;
      draw();
      publish(true);
      kick();
    },
    [draw, kick, publish, trainSome]
  );

  useEffect(() => {
    const s = st.current;
    const cv = canvasRef.current;
    s.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const toPlot = (e) => {
      const r = cv.getBoundingClientRect();
      const padB = 18;
      const x = ((e.clientX - r.left) / r.width) * 2 - 1;
      const y = 1 - ((e.clientY - r.top) / (r.height - padB)) * 2;
      return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
    };

    const down = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      cv.setPointerCapture?.(e.pointerId);
      s.stroke = [toPlot(e)];
      s.running = false;
      if (s.raf) cancelAnimationFrame(s.raf);
      s.raf = 0;
      draw();
      publish(true);
    };
    const move = (e) => {
      if (!s.stroke) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of evs.length ? evs : [e]) {
        const p = toPlot(ev);
        const last = s.stroke[s.stroke.length - 1];
        if (Math.hypot(p.x - last.x, p.y - last.y) > 0.004) s.stroke.push(p);
      }
      draw();
    };
    const up = () => {
      if (!s.stroke) return;
      const stroke = s.stroke;
      s.stroke = null;
      const xs = stroke.map((p) => p.x);
      const span = Math.max(...xs) - Math.min(...xs);
      if (stroke.length < 4 || span < 0.15) {
        // a tap or a tiny scribble: keep the old curve and carry on
        s.running = !s.done && !s.stalled;
        draw();
        publish(true);
        kick();
        return;
      }
      s.drawings += 1;
      restart(resample(stroke));
    };

    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);

    const io = new IntersectionObserver(([en]) => {
      s.visible = en.isIntersecting;
      if (s.visible) kick();
    });
    io.observe(cv);
    const vis = () => !document.hidden && kick();
    document.addEventListener("visibilitychange", vis);
    const ro = new ResizeObserver(() => draw());
    ro.observe(cv);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const redraw = () => draw();
    mq.addEventListener?.("change", redraw);

    // let the page settle, then start the first fit
    const t = setTimeout(() => restart(), s.reduced ? 0 : 500);
    draw();

    return () => {
      clearTimeout(t);
      if (s.raf) cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.running = false;
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", vis);
      mq.removeEventListener?.("change", redraw);
    };
  }, [draw, kick, publish, restart]);

  const pickWidth = (w) => {
    setWidth(w);
    st.current.width = w;
    restart();
  };

  return (
    <figure className="fig">
      <canvas
        ref={canvasRef}
        className="fig-canvas"
        role="img"
        aria-label="A hand-drawn curve and a small neural network's attempt to fit it. Draw on the figure to give it a new curve."
      />
      <figcaption className="fig-caption">
        <span className="fig-status" aria-live="polite">
          {caption(info)}
        </span>
        <span className="fig-note">
          <b>Fig. 1.</b> Universal approximation, live. A network with one hidden layer of{" "}
          {width} tanh units (red) trains in your browser on the dotted curve; ticks on the axis
          mark where each unit bends. <i>Draw a curve on the figure</i> to replace it, or{" "}
          <button type="button" className="linklike" onClick={() => {
            st.current.drawings += 1;
            restart(randomCurve());
          }}>
            draw one for me
          </button>
          . Hidden units:{" "}
          {WIDTHS.map((w, i) => (
            <span key={w}>
              {i ? " · " : ""}
              <button
                type="button"
                className={"linklike width-pick" + (w === width ? " is-on" : "")}
                aria-pressed={w === width}
                onClick={() => pickWidth(w)}
              >
                {w}
              </button>
            </span>
          ))}
          .
        </span>
      </figcaption>
    </figure>
  );
}

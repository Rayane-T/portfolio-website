import { useEffect, useRef, useState } from "react";

// A double pendulum you can grab and fling.
// Unit lengths and masses, g = 9.81, integrated with RK4 in small substeps.

const G = 9.81;
const L1 = 1;
const L2 = 1;
const M1 = 1;
const M2 = 1;
const DAMPING = 0.035; // per second, so a fling eventually calms down
const MAX_OMEGA = 30;
const TRAIL_LENGTH = 220;
const SUBSTEP = 1 / 480;

function derivatives(s) {
  const [t1, t2, w1, w2] = s;
  const d = t1 - t2;
  const den = 2 * M1 + M2 - M2 * Math.cos(2 * d);
  const a1 =
    (-G * (2 * M1 + M2) * Math.sin(t1) -
      M2 * G * Math.sin(t1 - 2 * t2) -
      2 * Math.sin(d) * M2 * (w2 * w2 * L2 + w1 * w1 * L1 * Math.cos(d))) /
    (L1 * den);
  const a2 =
    (2 *
      Math.sin(d) *
      (w1 * w1 * L1 * (M1 + M2) +
        G * (M1 + M2) * Math.cos(t1) +
        w2 * w2 * L2 * M2 * Math.cos(d))) /
    (L2 * den);
  return [w1, w2, a1, a2];
}

function rk4(s, h) {
  const add = (a, b, k) => a.map((v, i) => v + b[i] * k);
  const k1 = derivatives(s);
  const k2 = derivatives(add(s, k1, h / 2));
  const k3 = derivatives(add(s, k2, h / 2));
  const k4 = derivatives(add(s, k3, h));
  return s.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

// Bring angle a to the branch closest to ref, so velocities stay continuous.
function nearest(a, ref) {
  const twoPi = Math.PI * 2;
  return a + twoPi * Math.round((ref - a) / twoPi);
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export default function DoublePendulum() {
  const canvasRef = useRef(null);
  const [flings, setFlings] = useState(0);

  // Physics state lives in a ref so the animation loop never re-renders React.
  const sim = useRef({
    state: [2.1, 2.9, 0, 0],
    trail: [],
    drag: null, // { bob: 1 | 2, x, y } in model units
    lastDrag: null,
    reset: null,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const s = sim.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) s.state = [0.25, 0.25, 0, 0];

    let size = 0;
    let scale = 0;
    let colors = {};
    let raf = 0;
    let visible = true;
    let last = performance.now();
    let acc = 0;

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      colors = {
        ink: cs.getPropertyValue("--ink").trim() || "#1a1a1a",
        muted: cs.getPropertyValue("--muted").trim() || "#888",
        accent: cs.getPropertyValue("--accent").trim() || "#a3261b",
        bg: cs.getPropertyValue("--bg").trim() || "#fff",
      };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = rect.width;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.width * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scale = size * 0.215; // two arms reach 0.43 of the width from the pivot
      s.trail = [];
    };

    const positions = () => {
      const [t1, t2] = s.state;
      const x1 = L1 * Math.sin(t1);
      const y1 = L1 * Math.cos(t1);
      return { x1, y1, x2: x1 + L2 * Math.sin(t2), y2: y1 + L2 * Math.cos(t2) };
    };

    const toModel = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left - size / 2) / scale,
        y: (e.clientY - rect.top - size / 2) / scale,
      };
    };

    // --- dragging ---------------------------------------------------------
    const onDown = (e) => {
      const p = toModel(e);
      const { x1, y1, x2, y2 } = positions();
      const hit = 30 / scale;
      const d1 = Math.hypot(p.x - x1, p.y - y1);
      const d2 = Math.hypot(p.x - x2, p.y - y2);
      if (Math.min(d1, d2) > hit) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      s.drag = { bob: d2 <= d1 ? 2 : 1, ...p };
      canvas.classList.add("is-dragging");
    };

    const onMove = (e) => {
      if (s.drag) {
        Object.assign(s.drag, toModel(e));
        return;
      }
      const p = toModel(e);
      const { x1, y1, x2, y2 } = positions();
      const hit = 30 / scale;
      const near = Math.hypot(p.x - x1, p.y - y1) < hit || Math.hypot(p.x - x2, p.y - y2) < hit;
      canvas.classList.toggle("is-grabbable", near);
    };

    const onUp = () => {
      if (!s.drag) return;
      const speed = Math.abs(s.state[2]) + Math.abs(s.state[3]);
      s.drag = null;
      canvas.classList.remove("is-dragging");
      if (speed > 4) setFlings((n) => n + 1);
    };

    // Solve where the arms must be for the dragged bob to sit at the pointer.
    const dragTargets = () => {
      const [t1, t2] = s.state;
      const { x, y, bob } = s.drag;
      if (bob === 1) {
        return [nearest(Math.atan2(x, y), t1), null];
      }
      const dist = clamp(Math.hypot(x, y), 0.02, L1 + L2 - 0.001);
      const phi = Math.atan2(x, y);
      const alpha = Math.acos(clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1));
      const beta = Math.atan2(
        x - L1 * Math.sin(phi + alpha),
        y - L1 * Math.cos(phi + alpha)
      );
      const gamma = Math.atan2(
        x - L1 * Math.sin(phi - alpha),
        y - L1 * Math.cos(phi - alpha)
      );
      const a = [nearest(phi + alpha, t1), nearest(beta, t2)];
      const b = [nearest(phi - alpha, t1), nearest(gamma, t2)];
      const costA = Math.abs(a[0] - t1) + Math.abs(a[1] - t2);
      const costB = Math.abs(b[0] - t1) + Math.abs(b[1] - t2);
      return costA <= costB ? a : b;
    };

    // --- stepping -----------------------------------------------------------
    const step = (h) => {
      if (s.drag) {
        const [t1, t2, w1, w2] = s.state;
        const [n1, n2] = dragTargets();
        // Follow the pointer with a stiff spring so releases carry momentum.
        const k = 1 - Math.exp(-h * 45);
        const nt1 = t1 + (n1 - t1) * k;
        const nw1 = clamp((nt1 - t1) / h, -MAX_OMEGA, MAX_OMEGA);
        if (n2 === null) {
          // Upper bob held: the lower arm swings freely from a moving hinge.
          const a1 = (nw1 - w1) / h;
          const d = nt1 - t2;
          const a2 = (-L1 * a1 * Math.cos(d) + L1 * nw1 * nw1 * Math.sin(d) - G * Math.sin(t2)) / L2;
          const nw2 = clamp(w2 + a2 * h, -MAX_OMEGA, MAX_OMEGA);
          s.state = [nt1, t2 + nw2 * h, nw1, nw2];
        } else {
          const nt2 = t2 + (n2 - t2) * k;
          s.state = [nt1, nt2, nw1, clamp((nt2 - t2) / h, -MAX_OMEGA, MAX_OMEGA)];
        }
        return;
      }
      const next = rk4(s.state, h);
      const damp = Math.exp(-DAMPING * h);
      next[2] = clamp(next[2] * damp, -MAX_OMEGA, MAX_OMEGA);
      next[3] = clamp(next[3] * damp, -MAX_OMEGA, MAX_OMEGA);
      s.state = next;
    };

    // --- drawing ------------------------------------------------------------
    const draw = () => {
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const { x1, y1, x2, y2 } = positions();
      const p1 = { x: cx + x1 * scale, y: cy + y1 * scale };
      const p2 = { x: cx + x2 * scale, y: cy + y2 * scale };

      // trail of the lower bob, fading with age
      const tr = s.trail;
      tr.push(p2);
      if (tr.length > TRAIL_LENGTH) tr.shift();
      ctx.lineCap = "round";
      ctx.strokeStyle = colors.accent;
      for (let i = 1; i < tr.length; i++) {
        const age = i / tr.length;
        ctx.globalAlpha = age * age * 0.55;
        ctx.lineWidth = 0.4 + age * 1.4;
        ctx.beginPath();
        ctx.moveTo(tr[i - 1].x, tr[i - 1].y);
        ctx.lineTo(tr[i].x, tr[i].y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // mount: a short hatched ceiling, like every mechanics textbook
      ctx.strokeStyle = colors.muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy);
      ctx.lineTo(cx + 14, cy);
      for (let i = -12; i <= 12; i += 6) {
        ctx.moveTo(cx + i, cy);
        ctx.lineTo(cx + i + 5, cy - 6);
      }
      ctx.stroke();

      // arms
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // pivot and bobs
      ctx.fillStyle = colors.bg;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colors.ink;
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, 6.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = colors.accent;
      ctx.beginPath();
      ctx.arc(p2.x, p2.y, 8.5, 0, Math.PI * 2);
      ctx.fill();
    };

    const frame = (now) => {
      raf = 0;
      if (!visible) return;
      const dt = Math.min((now - last) / 1000, 1 / 20);
      last = now;
      acc += dt;
      while (acc >= SUBSTEP) {
        step(SUBSTEP);
        acc -= SUBSTEP;
      }
      draw();
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    s.reset = () => {
      // "Same" initial conditions, give or take a nanoradian.
      const eps = (Math.random() - 0.5) * 2e-9;
      s.state = reduceMotion ? [0.25, 0.25, 0, 0] : [2.1 + eps, 2.9, 0, 0];
      s.trail = [];
    };

    readColors();
    resize();
    draw();
    start();

    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);

    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = () => readColors();
    scheme.addEventListener("change", onScheme);

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      scheme.removeEventListener("change", onScheme);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, []);

  let tally = "Grab either bob and fling it.";
  if (flings === 1) tally = "Flung once. Lyapunov exponent: still positive.";
  else if (flings > 1 && flings < 10) tally = `Flung ${flings} times. Lyapunov exponent: still positive.`;
  else if (flings >= 10) tally = `Flung ${flings} times. It is fine. It is chaotic, not broken.`;

  return (
    <figure className="pendulum">
      <canvas
        ref={canvasRef}
        className="pendulum__canvas"
        role="img"
        aria-label="An animated double pendulum. Drag either weight to swing it."
      />
      <figcaption>
        <span className="fig">Fig. 1.</span> A double pendulum: fully deterministic,
        practically unpredictable. {tally}{" "}
        <button type="button" className="linklike" onClick={() => sim.current.reset?.()}>
          Reset to the same initial conditions
        </button>{" "}
        <span className="aside">(give or take 10<sup>−9</sup> rad).</span>
      </figcaption>
    </figure>
  );
}

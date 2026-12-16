import { useEffect, useRef, useState } from "react";

// A small Newton's cradle. Five steel balls on rigid strings, equal masses,
// (almost) elastic collisions solved with sequential impulses. Grab any ball
// with the mouse or a finger and let go. Each ball has a face, for science.

const N = 5;
const R = 15; // ball radius, CSS px
const L = 118; // string length, CSS px
const GAP = 0.4; // tiny gap between resting balls keeps the solver calm
const G = 1500; // gravity, px/s^2 (tuned for a pleasant period, not SI)
const RESTITUTION = 0.985;
const AIR = 0.05; // angular damping per second
const SUBSTEPS = 12;
const MAX_OMEGA = 24;
const MAX_THETA = 0.9; // keeps every swing inside the figure
const E_MAX = (G / L) * (1 - Math.cos(MAX_THETA));
const HIT_FACE_MS = 180;

const WIDTH = 340;
const HEIGHT = 190;
const BAR_Y = 26;

export default function NewtonsCradle() {
  const canvasRef = useRef(null);
  const [clacks, setClacks] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const spacing = 2 * R + GAP;
    const x0 = WIDTH / 2 - (spacing * (N - 1)) / 2;
    const balls = Array.from({ length: N }, (_, i) => ({
      px: x0 + i * spacing,
      py: BAR_Y,
      th: 0,
      om: 0,
      hitUntil: 0,
    }));
    if (!reduceMotion) balls[0].th = -0.75; // start with one ball lifted

    let dragged = -1;
    let dragTarget = 0;
    let dragHistory = [];
    let clackCount = 0;
    let lastClack = -1e9;
    let raf = 0;
    let running = false;
    let visible = true;
    let last = 0;
    let colors = readColors();

    function readColors() {
      const cs = getComputedStyle(document.documentElement);
      const v = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
      return {
        ink: v("--ink", "#1b1b1b"),
        muted: v("--muted", "#6b6b6b"),
        steelHi: v("--steel-hi", "#f4f5f7"),
        steel: v("--steel", "#a7adb6"),
        steelLo: v("--steel-lo", "#5d636c"),
        face: v("--face", "#22252a"),
      };
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(WIDTH * dpr);
      canvas.height = Math.round(HEIGHT * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const pos = (b) => [b.px + L * Math.sin(b.th), b.py + L * Math.cos(b.th)];
    const tangent = (b) => [Math.cos(b.th), -Math.sin(b.th)];

    function step(dt, now) {
      for (let i = 0; i < N; i++) {
        const b = balls[i];
        if (i === dragged) {
          const prev = b.th;
          // follow the pointer along the shortest way round
          b.th = Math.max(-MAX_THETA, Math.min(MAX_THETA, dragTarget));
          b.om = (b.th - prev) / dt;
          continue;
        }
        b.om += (-(G / L) * Math.sin(b.th)) * dt;
        b.om *= 1 - AIR * dt;
        b.th += b.om * dt;
        // cap the energy so a hard fling can't throw a ball out of the picture
        const pot = (G / L) * (1 - Math.cos(b.th));
        const e = 0.5 * b.om * b.om + pot;
        if (e > E_MAX) {
          if (pot >= E_MAX) {
            b.th = Math.sign(b.th) * MAX_THETA;
            b.om = 0;
          } else {
            b.om = Math.sign(b.om) * Math.sqrt(2 * (E_MAX - pot));
          }
        }
      }

      // collisions between neighbours, several passes so a hit travels down the line
      for (let pass = 0; pass < N + 2; pass++) {
        let any = false;
        const order = pass % 2 === 0 ? [0, 1, 2, 3] : [3, 2, 1, 0];
        for (const i of order) {
          const a = balls[i];
          const c = balls[i + 1];
          const [ax, ay] = pos(a);
          const [cx, cy] = pos(c);
          let dx = cx - ax;
          let dy = cy - ay;
          const dist = Math.hypot(dx, dy) || 1e-6;
          if (dist >= 2 * R) continue;
          const nx = dx / dist;
          const ny = dy / dist;
          const ta = tangent(a);
          const tc = tangent(c);
          const va = [L * a.om * ta[0], L * a.om * ta[1]];
          const vc = [L * c.om * tc[0], L * c.om * tc[1]];
          const vna = va[0] * nx + va[1] * ny;
          const vnc = vc[0] * nx + vc[1] * ny;
          const aFixed = i === dragged;
          const cFixed = i + 1 === dragged;

          // push apart so they never sink into each other
          const overlap = 2 * R - dist;
          const ka = ta[0] * nx + ta[1] * ny;
          const kc = tc[0] * nx + tc[1] * ny;
          if (aFixed && Math.abs(kc) > 0.05) c.th += overlap / (L * kc);
          else if (cFixed && Math.abs(ka) > 0.05) a.th -= overlap / (L * ka);
          else if (!aFixed && !cFixed) {
            if (Math.abs(ka) > 0.05) a.th -= overlap / 2 / (L * ka);
            if (Math.abs(kc) > 0.05) c.th += overlap / 2 / (L * kc);
          }

          if (vnc - vna >= 0) continue; // already separating
          any = true;
          let na;
          let nc;
          if (aFixed) {
            na = vna;
            nc = vna + RESTITUTION * (vna - vnc);
          } else if (cFixed) {
            nc = vnc;
            na = vnc + RESTITUTION * (vnc - vna);
          } else {
            const mid = (vna + vnc) / 2;
            na = mid + (RESTITUTION * (vnc - vna)) / 2;
            nc = mid + (RESTITUTION * (vna - vnc)) / 2;
          }
          if (!aFixed) {
            const v2 = [va[0] + (na - vna) * nx, va[1] + (na - vna) * ny];
            a.om = clamp((v2[0] * ta[0] + v2[1] * ta[1]) / L);
          }
          if (!cFixed) {
            const v2 = [vc[0] + (nc - vnc) * nx, vc[1] + (nc - vnc) * ny];
            c.om = clamp((v2[0] * tc[0] + v2[1] * tc[1]) / L);
          }
          if (Math.abs(vnc - vna) > 60) {
            a.hitUntil = now + HIT_FACE_MS;
            c.hitUntil = now + HIT_FACE_MS;
            // a whole chain of contacts in quick succession is one audible clack
            if (now - lastClack > 120) clackCount += 1;
            lastClack = now;
          }
        }
        if (!any) break;
      }
    }

    const clamp = (w) => Math.max(-MAX_OMEGA, Math.min(MAX_OMEGA, w));

    function energy() {
      let e = 0;
      for (const b of balls) e += 0.5 * (L * b.om) ** 2 + G * L * (1 - Math.cos(b.th));
      return e;
    }

    function drawFace(x, y, b, i, now) {
      const f = colors.face;
      ctx.strokeStyle = f;
      ctx.fillStyle = f;
      ctx.lineWidth = 1.4;
      ctx.lineCap = "round";
      const ex = 4.6;
      const ey = y - 2.5;
      if (i === dragged) {
        // "please put me down"
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(x + s * ex, ey, 2.4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x + s * ex, ey + 0.4, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.ellipse(x, y + 5.5, 2, 2.6, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (now < b.hitUntil) {
        // ouch
        for (const s of [-1, 1]) {
          const cx = x + s * ex;
          ctx.beginPath();
          ctx.moveTo(cx + 2 * s, ey - 2);
          ctx.lineTo(cx - 1.6 * s, ey);
          ctx.lineTo(cx + 2 * s, ey + 2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(x - 3, y + 5.5);
        ctx.lineTo(x + 3, y + 5.5);
        ctx.stroke();
      } else {
        // content
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(x + s * ex, ey, 1.25, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(x, y + 2.2, 3.4, 0.2 * Math.PI, 0.8 * Math.PI);
        ctx.stroke();
      }
    }

    function draw(now) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      const left = balls[0].px - R - 10;
      const right = balls[N - 1].px + R + 10;

      // frame: an A-frame standing behind the balls, so a big swing never clips a post
      const base = HEIGHT - 12;
      ctx.lineCap = "round";
      ctx.strokeStyle = colors.muted;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(left, BAR_Y);
      ctx.lineTo(10, base);
      ctx.moveTo(right, BAR_Y);
      ctx.lineTo(WIDTH - 10, base);
      ctx.moveTo(4, base);
      ctx.lineTo(WIDTH - 4, base);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(left, BAR_Y);
      ctx.lineTo(right, BAR_Y);
      ctx.stroke();

      // strings
      ctx.strokeStyle = colors.muted;
      ctx.lineWidth = 1;
      for (const b of balls) {
        const [x, y] = pos(b);
        ctx.beginPath();
        ctx.moveTo(b.px, b.py);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      // balls
      balls.forEach((b, i) => {
        const [x, y] = pos(b);
        const grad = ctx.createRadialGradient(x - R * 0.4, y - R * 0.45, R * 0.1, x, y, R);
        grad.addColorStop(0, colors.steelHi);
        grad.addColorStop(0.45, colors.steel);
        grad.addColorStop(1, colors.steelLo);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, R, 0, Math.PI * 2);
        ctx.fill();
        drawFace(x, y, b, i, now);
      });
    }

    let shownClacks = 0;
    function frame(t) {
      if (!last) last = t;
      const dt = Math.min(0.033, (t - last) / 1000);
      last = t;
      const h = dt / SUBSTEPS;
      for (let s = 0; s < SUBSTEPS; s++) step(h, t);
      draw(t);
      if (clackCount !== shownClacks) {
        shownClacks = clackCount;
        setClacks(clackCount);
      }
      // sleep when everything has (nearly) stopped and nobody is touching it
      const resting = dragged < 0 && energy() < 4 && balls.every((b) => t > b.hitUntil);
      if (resting || !visible) {
        running = false;
        last = 0;
        return;
      }
      raf = requestAnimationFrame(frame);
    }

    function wake() {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    }

    function pointerXY(e) {
      const rect = canvas.getBoundingClientRect();
      return [
        ((e.clientX - rect.left) / rect.width) * WIDTH,
        ((e.clientY - rect.top) / rect.height) * HEIGHT,
      ];
    }

    function onDown(e) {
      const [x, y] = pointerXY(e);
      let best = -1;
      let bestD = R + 10;
      balls.forEach((b, i) => {
        const [bx, by] = pos(b);
        const d = Math.hypot(bx - x, by - y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best < 0) return;
      e.preventDefault();
      dragged = best;
      dragTarget = Math.atan2(x - balls[best].px, y - balls[best].py);
      dragHistory = [];
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add("is-grabbing");
      wake();
    }

    function onMove(e) {
      if (dragged < 0) {
        const [x, y] = pointerXY(e);
        const over = balls.some((b) => {
          const [bx, by] = pos(b);
          return Math.hypot(bx - x, by - y) < R + 10;
        });
        canvas.classList.toggle("is-grabbable", over);
        return;
      }
      const [x, y] = pointerXY(e);
      const b = balls[dragged];
      dragTarget = Math.atan2(x - b.px, y - b.py);
      dragHistory.push([performance.now(), Math.max(-MAX_THETA, Math.min(MAX_THETA, dragTarget))]);
      if (dragHistory.length > 6) dragHistory.shift();
    }

    function onUp() {
      if (dragged < 0) return;
      const b = balls[dragged];
      // fling: angular speed from the last few pointer samples
      if (dragHistory.length >= 2) {
        const [t0, a0] = dragHistory[0];
        const [t1, a1] = dragHistory[dragHistory.length - 1];
        const span = (t1 - t0) / 1000;
        b.om = span > 0.004 && performance.now() - t1 < 80 ? clamp((a1 - a0) / span) : 0;
      } else {
        b.om = 0;
      }
      dragged = -1;
      canvas.classList.remove("is-grabbing");
      wake();
    }

    function onKey(e) {
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      balls[0].th = -0.75;
      balls[0].om = 0;
      wake();
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    const mo = new MutationObserver(() => {
      colors = readColors();
      draw(performance.now());
    });

    resize();
    draw(0);
    io.observe(canvas);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("keydown", onKey);
    window.addEventListener("resize", resize);
    if (!reduceMotion) wake();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      mo.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <figure className="cradle">
      <canvas
        ref={canvasRef}
        className="cradle-canvas"
        style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
        tabIndex={0}
        role="img"
        aria-label="An interactive Newton's cradle with five steel balls. Drag a ball and let go, or press Space to release one."
      />
      <figcaption>
        <span className="fig-label">Fig. 1.</span> Newton&rsquo;s cradle. Grab a ball and let go.
        Momentum is conserved; the balls&rsquo; patience is not.{" "}
        <span className="fig-count">Collisions observed: {clacks}.</span>
      </figcaption>
    </figure>
  );
}

import { useEffect, useRef, useState } from "react";
import portrait from "../image/aWGznyT0.jpeg";

// Geometry (px, inside a W x H box)
const W = 220;
const H = 310;
const R = 64; // head radius
const ANCHOR = { x: W / 2, y: 236 }; // top of the shoulders, where the spring is glued
const REST = { x: W / 2, y: 104 }; // head centre at rest

// Damped spring: a = -k·d - c·v  (per second)
const K = 140;
const C = 2.6;
const MAX_D = 120;
const MAX_V = 2600;

// Head crop: face of the source photo (800x800), centred at (400, 285), radius ~185 px
const HEAD_SCALE = R / 185;
const HEAD_BG = 800 * HEAD_SCALE;
const HEAD_POS = { x: -(400 * HEAD_SCALE - R), y: -(285 * HEAD_SCALE - R) };
// Body crop: the suit, source x 40..760, y 470..800, shown 120 px wide
const BODY_W = 120;
const BODY_SCALE = BODY_W / 720;
const BODY_H = 330 * BODY_SCALE;

const QUIPS = [
  "Flick the head with your cursor.",
  "Boing.",
  "Boing. Still boing.",
  "The author has a paper deadline, you know.",
  "Energy is conserved. Dignity is not.",
  "Reviewer 2 also enjoyed this.",
];

function quipFor(n, touch) {
  if (n === 0) return touch ? "Pull the head and let go." : QUIPS[0];
  if (n < 3) return QUIPS[1];
  if (n < 8) return QUIPS[2];
  if (n < 15) return QUIPS[3];
  if (n < 30) return QUIPS[4];
  return QUIPS[5];
}

function springPath(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const lead = 6;
  const coils = 9;
  const amp = 11;
  const body = Math.max(len - lead * 2, 1);
  let d = `M${ax.toFixed(1)} ${ay.toFixed(1)} L${(ax + ux * lead).toFixed(1)} ${(ay + uy * lead).toFixed(1)}`;
  const steps = coils * 2;
  for (let i = 1; i <= steps; i++) {
    const t = lead + (body * (i - 0.5)) / steps;
    const s = i % 2 ? amp : -amp;
    d += ` L${(ax + ux * t + px * s).toFixed(1)} ${(ay + uy * t + py * s).toFixed(1)}`;
  }
  d += ` L${(bx - ux * lead).toFixed(1)} ${(by - uy * lead).toFixed(1)} L${bx.toFixed(1)} ${by.toFixed(1)}`;
  return d;
}

export default function Bobblehead() {
  const boxRef = useRef(null);
  const headRef = useRef(null);
  const springRef = useRef(null);
  const [boings, setBoings] = useState(0);
  const [touch, setTouch] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    const head = headRef.current;
    const spring = springRef.current;
    if (!box || !head || !spring) return undefined;

    const s = { x: 0, y: 0, vx: 0, vy: 0 };
    const drag = { on: false, id: null, offX: 0, offY: 0 };
    const ptr = { x: 0, y: 0, t: 0, vx: 0, vy: 0, inside: false, has: false };
    let raf = 0;
    let last = 0;
    let lastBoing = 0;

    const clampLen = (x, y, m) => {
      const l = Math.hypot(x, y);
      return l > m ? [(x / l) * m, (y / l) * m] : [x, y];
    };

    const render = () => {
      const cx = REST.x + s.x;
      const cy = REST.y + s.y;
      // Tilt with the neck: the head leans the way the spring bends.
      const angle = Math.atan2(cx - ANCHOR.x, ANCHOR.y - cy);
      head.style.transform = `translate(${(cx - R).toFixed(2)}px, ${(cy - R).toFixed(2)}px) rotate(${angle.toFixed(4)}rad)`;
      const bx = cx - Math.sin(angle) * (R - 6);
      const by = cy + Math.cos(angle) * (R - 6);
      spring.setAttribute("d", springPath(ANCHOR.x, ANCHOR.y, bx, by));
    };

    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      if (!drag.on) {
        // semi-implicit Euler, 2 substeps
        for (let i = 0; i < 2; i++) {
          const h = dt / 2;
          s.vx += (-K * s.x - C * s.vx) * h;
          s.vy += (-K * s.y - C * s.vy) * h;
          s.x += s.vx * h;
          s.y += s.vy * h;
        }
        [s.x, s.y] = clampLen(s.x, s.y, MAX_D);
      }
      render();
      const energy = s.x * s.x + s.y * s.y + (s.vx * s.vx + s.vy * s.vy) / K;
      if (drag.on || energy > 0.02) {
        raf = requestAnimationFrame(tick);
      } else {
        s.x = s.y = s.vx = s.vy = 0;
        render();
        raf = 0;
      }
    };

    const wake = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    const countBoing = (speed) => {
      const now = performance.now();
      if (speed > 350 && now - lastBoing > 400) {
        lastBoing = now;
        setBoings((n) => n + 1);
      }
    };

    const kick = (vx, vy) => {
      s.vx += vx;
      s.vy += vy;
      [s.vx, s.vy] = clampLen(s.vx, s.vy, MAX_V);
      countBoing(Math.hypot(vx, vy));
      wake();
    };

    const local = (e) => {
      const r = box.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };

    const trackVelocity = (x, y, t) => {
      if (ptr.has) {
        const dt = Math.max((t - ptr.t) / 1000, 1 / 240);
        // light smoothing so one jittery event doesn't launch the head
        ptr.vx = ptr.vx * 0.3 + ((x - ptr.x) / dt) * 0.7;
        ptr.vy = ptr.vy * 0.3 + ((y - ptr.y) / dt) * 0.7;
      }
      ptr.x = x;
      ptr.y = y;
      ptr.t = t;
      ptr.has = true;
    };

    // Hover flick: moving the cursor through the head shoves it along.
    const onMove = (e) => {
      const [x, y] = local(e);
      trackVelocity(x, y, e.timeStamp || performance.now());
      if (drag.on && e.pointerId === drag.id) {
        [s.x, s.y] = clampLen(x - drag.offX - REST.x, y - drag.offY - REST.y, MAX_D);
        render();
        return;
      }
      if (e.pointerType !== "mouse") return;
      const dx = x - (REST.x + s.x);
      const dy = y - (REST.y + s.y);
      const inside = dx * dx + dy * dy < (R + 4) * (R + 4);
      if (inside) {
        const gain = ptr.inside ? 0.12 : 0.45; // the first touch is the big one
        kick(ptr.vx * gain, ptr.vy * gain);
      }
      ptr.inside = inside;
    };

    // Drag & fling: grab the head, pull, let go.
    const onDown = (e) => {
      const [x, y] = local(e);
      drag.on = true;
      drag.id = e.pointerId;
      drag.offX = x - (REST.x + s.x);
      drag.offY = y - (REST.y + s.y);
      ptr.has = false;
      ptr.vx = ptr.vy = 0;
      s.vx = s.vy = 0;
      head.setPointerCapture?.(e.pointerId);
      head.classList.add("is-grabbed");
      wake();
    };

    const onUp = (e) => {
      if (!drag.on || e.pointerId !== drag.id) return;
      drag.on = false;
      head.classList.remove("is-grabbed");
      s.vx = 0;
      s.vy = 0;
      const pulled = Math.hypot(s.x, s.y);
      kick(ptr.vx * 0.5, ptr.vy * 0.5);
      if (pulled > 25) countBoing(999);
      wake();
    };

    const onKey = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        kick((Math.random() < 0.5 ? -1 : 1) * (700 + Math.random() * 400), -200);
      }
    };

    setTouch(window.matchMedia("(hover: none)").matches);
    render();
    window.addEventListener("pointermove", onMove, { passive: true });
    head.addEventListener("pointerdown", onDown);
    head.addEventListener("pointerup", onUp);
    head.addEventListener("pointercancel", onUp);
    head.addEventListener("keydown", onKey);

    // A small hello nod on load, unless the visitor prefers less motion.
    let hello = 0;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hello = window.setTimeout(() => {
        s.vx += 420;
        wake();
      }, 700);
    }

    return () => {
      window.clearTimeout(hello);
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      head.removeEventListener("pointerdown", onDown);
      head.removeEventListener("pointerup", onUp);
      head.removeEventListener("pointercancel", onUp);
      head.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <figure className="bobble">
      <div className="bobble-box" ref={boxRef} style={{ width: W, height: H }}>
        <svg className="bobble-spring" width={W} height={H} aria-hidden="true">
          <path ref={springRef} />
        </svg>
        <div
          className="bobble-body"
          aria-hidden="true"
          style={{
            width: BODY_W,
            height: BODY_H,
            left: (W - BODY_W) / 2,
            top: ANCHOR.y - 4,
            backgroundImage: `url(${portrait.src})`,
            backgroundSize: `${800 * BODY_SCALE}px`,
            backgroundPosition: `${-40 * BODY_SCALE}px ${-470 * BODY_SCALE}px`,
          }}
        />
        <div className="bobble-plinth" style={{ top: ANCHOR.y - 4 + BODY_H, width: BODY_W + 36, left: (W - BODY_W - 36) / 2 }}>
          R. Tayache, MSc &rsquo;27
        </div>
        <div
          ref={headRef}
          className="bobble-head"
          role="button"
          tabIndex={0}
          aria-label="Portrait of Rayane Tayache as a bobblehead. Press Enter to wobble it."
          style={{
            width: R * 2,
            height: R * 2,
            backgroundImage: `url(${portrait.src})`,
            backgroundSize: `${HEAD_BG}px`,
            backgroundPosition: `${HEAD_POS.x}px ${HEAD_POS.y}px`,
          }}
        />
      </div>
      <figcaption>
        <strong>Fig. 1.</strong> The author as a damped harmonic oscillator (<i>k</i>&nbsp;=&nbsp;{K}&nbsp;s<sup>&minus;2</sup>,{" "}
        <i>c</i>&nbsp;=&nbsp;{C}&nbsp;s<sup>&minus;1</sup>). <span aria-live="polite">{quipFor(boings, touch)}</span>
        {boings > 0 ? <span className="bobble-count"> n&nbsp;=&nbsp;{boings}</span> : null}
      </figcaption>
    </figure>
  );
}

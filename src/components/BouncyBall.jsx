import { useEffect, useRef } from "react";

// One rubber ball. It falls, bounces off the window edges and off every element
// marked with `data-solid`, and can be grabbed and thrown with the mouse or a finger.
// All units are CSS pixels and seconds.

const GRAVITY = 2200;
const RESTITUTION = 0.72;
const WALL_RESTITUTION = 0.6;
const FRICTION = 0.985; // tangential damping per contact
const AIR = 0.9995;
const MAX_SPEED = 4200;
const HARD_HIT = 520; // px/s along the normal that makes the ball wince and the block wobble

function collideRect(b, r, scrollVy) {
  // closest point of the rect to the ball center
  const cx = Math.max(r.left, Math.min(b.x, r.right));
  const cy = Math.max(r.top, Math.min(b.y, r.bottom));
  let dx = b.x - cx;
  let dy = b.y - cy;
  let d2 = dx * dx + dy * dy;
  if (d2 >= b.r * b.r) return null;

  let nx;
  let ny;
  let pen;
  if (d2 > 1e-6) {
    const d = Math.sqrt(d2);
    nx = dx / d;
    ny = dy / d;
    pen = b.r - d;
  } else {
    // center is inside the rect: leave by the nearest side
    const left = b.x - r.left;
    const right = r.right - b.x;
    const top = b.y - r.top;
    const bottom = r.bottom - b.y;
    const m = Math.min(left, right, top, bottom);
    if (m === top) [nx, ny, pen] = [0, -1, top + b.r];
    else if (m === bottom) [nx, ny, pen] = [0, 1, bottom + b.r];
    else if (m === left) [nx, ny, pen] = [-1, 0, left + b.r];
    else [nx, ny, pen] = [1, 0, right + b.r];
  }

  b.x += nx * pen;
  b.y += ny * pen;

  // velocity relative to the block (blocks move when the page scrolls)
  const rvx = b.vx;
  const rvy = b.vy - scrollVy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return null;

  const tx = -ny;
  const ty = nx;
  const vt = (rvx * tx + rvy * ty) * FRICTION;
  const vnOut = -vn * RESTITUTION;
  b.vx = vnOut * nx + vt * tx;
  b.vy = vnOut * ny + vt * ty + scrollVy;
  return { nx, ny, impact: -vn };
}

export default function BouncyBall() {
  const ballRef = useRef(null);
  const faceRef = useRef(null);
  const pupilsRef = useRef([]);

  useEffect(() => {
    const el = ballRef.current;
    const face = faceRef.current;
    if (!el || !face) return undefined;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const radius = () => (window.innerWidth < 600 ? 15 : 18);

    const b = { x: 0, y: 0, vx: 0, vy: 0, r: radius(), angle: 0 };
    const start = document.querySelector("[data-ball-start]");
    if (start && !reduceMotion) {
      const r = start.getBoundingClientRect();
      b.x = Math.min(r.right - b.r * 2, r.left + r.width * 0.72);
      b.y = -b.r * 3;
      b.vx = -60;
    } else {
      b.x = window.innerWidth - 48;
      b.y = window.innerHeight - b.r;
    }

    let squash = 0; // 0..1
    let squashAngle = 0;
    let winceUntil = 0;
    let pointer = { x: b.x, y: b.y - 200 };
    let drag = null; // { id, ox, oy, samples: [{x,y,t}] }
    let lastScroll = window.scrollY;
    let last = performance.now();
    let raf = 0;
    let solids = [];

    const collectSolids = () => {
      solids = Array.from(document.querySelectorAll("[data-solid]"));
    };
    collectSolids();
    const mo = new MutationObserver(collectSolids);
    mo.observe(document.body, { childList: true, subtree: true });

    const wobble = (node, nx, ny, strength) => {
      if (!node.animate || reduceMotion) return;
      const a = Math.min(6, strength / 160);
      node.animate(
        [
          { transform: "translate(0, 0)" },
          { transform: `translate(${-nx * a}px, ${-ny * a}px)` },
          { transform: `translate(${nx * a * 0.4}px, ${ny * a * 0.4}px)` },
          { transform: "translate(0, 0)" },
        ],
        { duration: 260, easing: "ease-out" }
      );
    };

    const hit = (impact, nx, ny, node, now) => {
      if (impact < 140) return;
      squash = Math.min(0.35, impact / 3000);
      squashAngle = Math.atan2(ny, nx);
      if (impact > HARD_HIT) {
        winceUntil = now + 380;
        if (node) wobble(node, nx, ny, impact);
      }
    };

    const step = (dt, now, scrollVy) => {
      b.vy += GRAVITY * dt;
      b.vx *= AIR;
      b.vy *= AIR;
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > MAX_SPEED) {
        b.vx *= MAX_SPEED / sp;
        b.vy *= MAX_SPEED / sp;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      const vh = window.innerHeight;
      for (const node of solids) {
        const r = node.getBoundingClientRect();
        if (r.bottom < -b.r * 2 || r.top > vh + b.r * 2 || r.width === 0) continue;
        const res = collideRect(b, r, scrollVy);
        if (res) hit(res.impact, res.nx, res.ny, node, now);
      }

      // window edges
      const w = document.documentElement.clientWidth;
      if (b.x < b.r) {
        if (b.vx < 0) hit(-b.vx, 1, 0, null, now), (b.vx = -b.vx * WALL_RESTITUTION);
        b.x = b.r;
      } else if (b.x > w - b.r) {
        if (b.vx > 0) hit(b.vx, -1, 0, null, now), (b.vx = -b.vx * WALL_RESTITUTION);
        b.x = w - b.r;
      }
      if (b.y > vh - b.r) {
        if (b.vy > 0) {
          hit(b.vy, 0, -1, null, now);
          b.vy = -b.vy * WALL_RESTITUTION;
          b.vx *= 0.96;
        }
        b.y = vh - b.r;
      } else if (b.y < b.r && b.vy < 0 && b.y > -b.r * 4) {
        // the top edge only counts once the ball is on screen
        hit(-b.vy, 0, 1, null, now);
        b.vy = -b.vy * WALL_RESTITUTION;
        b.y = b.r;
      }
      // roll
      b.angle += (b.vx * dt) / b.r;
    };

    const render = (now) => {
      const s = squash;
      const deg = (squashAngle * 180) / Math.PI;
      el.style.transform =
        `translate(${b.x - b.r}px, ${b.y - b.r}px) ` +
        `rotate(${deg}deg) scale(${1 - s}, ${1 + s * 0.6}) rotate(${-deg}deg)`;
      face.style.transform = `rotate(${b.angle}rad)`;
      el.classList.toggle("is-wincing", now < winceUntil);

      // pupils look at the pointer, in the face's rotated frame
      const dx = pointer.x - b.x;
      const dy = pointer.y - b.y;
      const d = Math.hypot(dx, dy) || 1;
      const c = Math.cos(-b.angle);
      const sn = Math.sin(-b.angle);
      const lx = (dx * c - dy * sn) / d;
      const ly = (dx * sn + dy * c) / d;
      const k = Math.min(1, d / 120) * b.r * 0.09;
      for (const p of pupilsRef.current) {
        if (p) p.style.transform = `translate(${lx * k}px, ${ly * k}px)`;
      }
    };

    const tick = (now) => {
      const elapsed = Math.min(0.05, (now - last) / 1000);
      last = now;
      const scroll = window.scrollY;
      const scrollVy = elapsed > 0 ? -(scroll - lastScroll) / elapsed : 0;
      lastScroll = scroll;

      if (drag) {
        b.vx = 0;
        b.vy = 0;
      } else if (elapsed > 0) {
        const sp = Math.hypot(b.vx, b.vy);
        const n = Math.max(1, Math.min(12, Math.ceil((sp * elapsed) / (b.r * 0.5))));
        for (let i = 0; i < n; i++) step(elapsed / n, now, scrollVy);
      }
      squash *= Math.pow(0.0005, elapsed); // springs back in ~0.3s
      render(now);
      raf = requestAnimationFrame(tick);
    };

    const onPointerMove = (e) => {
      pointer = { x: e.clientX, y: e.clientY };
      if (!drag || e.pointerId !== drag.id) return;
      b.x = e.clientX - drag.ox;
      b.y = e.clientY - drag.oy;
      drag.samples.push({ x: b.x, y: b.y, t: performance.now() });
      if (drag.samples.length > 8) drag.samples.shift();
    };

    const onPointerDown = (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      drag = {
        id: e.pointerId,
        ox: e.clientX - b.x,
        oy: e.clientY - b.y,
        samples: [{ x: b.x, y: b.y, t: performance.now() }],
      };
      el.classList.add("is-held");
    };

    const onPointerUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const now = performance.now();
      const recent = drag.samples.filter((s) => now - s.t < 90);
      const first = recent[0] || drag.samples[drag.samples.length - 1];
      const lastS = drag.samples[drag.samples.length - 1];
      const t = Math.max(0.016, (lastS.t - first.t) / 1000);
      b.vx = (lastS.x - first.x) / t;
      b.vy = (lastS.y - first.y) / t;
      drag = null;
      el.classList.remove("is-held");
    };

    const onResize = () => {
      b.r = radius();
      el.style.setProperty("--r", `${b.r}px`);
    };
    onResize();

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("resize", onResize);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div ref={ballRef} className="ball" aria-hidden="true" title="Pick me up and throw me">
      <div ref={faceRef} className="ball-face">
        <span className="eye">
          <span className="pupil" ref={(n) => (pupilsRef.current[0] = n)} />
        </span>
        <span className="eye">
          <span className="pupil" ref={(n) => (pupilsRef.current[1] = n)} />
        </span>
      </div>
    </div>
  );
}

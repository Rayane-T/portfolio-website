import { useEffect, useRef } from "react";

/*
 * Display type where every letter is a damped spring anchored to its place
 * on the grid. The cursor acts as a soft repulsive field; letters are pushed
 * away, then settle back. Semi-implicit Euler, critically-ish damped.
 */
const RADIUS = 220; // px, reach of the cursor field
const PUSH = 2600; // field strength
const STIFFNESS = 90; // spring constant k
const DAMPING = 11; // c (≈ 2·sqrt(k) → close to critical)
const EPS = 0.02;

export default function SpringType({ lines, className = "" }) {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const els = Array.from(root.querySelectorAll("[data-glyph]"));
    const bodies = els.map((el) => ({ el, cx: 0, cy: 0, x: 0, y: 0, vx: 0, vy: 0 }));
    const pointer = { x: -1e4, y: -1e4, active: false };
    let raf = 0;
    let last = 0;

    // Rest positions in page coordinates (independent of current offsets).
    const measure = () => {
      bodies.forEach((b) => {
        const r = b.el.getBoundingClientRect();
        b.cx = r.left + r.width / 2 + window.scrollX - b.x;
        b.cy = r.top + r.height / 2 + window.scrollY - b.y;
      });
    };

    const step = (t) => {
      const dt = Math.min((t - last) / 1000 || 0.016, 0.033);
      last = t;
      let moving = false;

      for (const b of bodies) {
        let fx = -STIFFNESS * b.x - DAMPING * b.vx;
        let fy = -STIFFNESS * b.y - DAMPING * b.vy;

        if (pointer.active) {
          const dx = b.cx + b.x - pointer.x;
          const dy = b.cy + b.y - pointer.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < RADIUS) {
            const falloff = 1 - d / RADIUS;
            const f = PUSH * falloff * falloff;
            fx += (dx / d) * f;
            fy += (dy / d) * f;
          }
        }

        b.vx += fx * dt;
        b.vy += fy * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (Math.abs(b.x) > EPS || Math.abs(b.y) > EPS || Math.abs(b.vx) > EPS || Math.abs(b.vy) > EPS) {
          moving = true;
        } else {
          b.x = b.y = b.vx = b.vy = 0;
        }
        const rot = Math.max(-14, Math.min(14, b.vx * 0.02));
        b.el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      }

      raf = moving || pointer.active ? requestAnimationFrame(step) : 0;
    };

    const wake = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };

    const onMove = (e) => {
      pointer.x = e.clientX + window.scrollX;
      pointer.y = e.clientY + window.scrollY;
      pointer.active = true;
      wake();
    };
    const onLeave = () => {
      pointer.active = false;
      wake();
    };
    const onUp = (e) => {
      if (e.pointerType !== "mouse") onLeave();
    };

    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerdown", onMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerup", onUp);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerdown", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <div ref={rootRef} className={`spring-type ${className}`}>
      {lines.map((line) => (
        <span className="spring-line" key={line} aria-label={line} role="text">
          {Array.from(line).map((ch, i) => (
            <span data-glyph aria-hidden="true" className="glyph" key={`${line}-${i}`}>
              {ch === " " ? " " : ch}
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}

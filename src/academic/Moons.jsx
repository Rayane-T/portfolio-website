import { useEffect, useRef } from "react";

// Five tiny moons under Newtonian gravity.
// They orbit the portrait until the cursor (or a finger) shows up, fall into
// orbit around it, get slingshot when it moves fast, and drift off when it
// leaves. After a few seconds alone they are pulled back home to the portrait.

const GM = 1.6e6; // px^3 / s^2
const SOFTENING2 = 16 * 16; // keeps close passes finite
const FAR = 240; // beyond this radius a weak extra pull and drag reel moons back
const MAX_SPEED = 2200; // px / s
const DRIFT_MS = 3200; // how long moons coast freely after the cursor leaves
const TRAIL = 16;

const MOONS = [
  { r: 74, size: 3, phase: 0.2 },
  { r: 90, size: 2.2, phase: 2.4 },
  { r: 106, size: 3.4, phase: 4.1 },
  { r: 124, size: 2.5, phase: 1.3 },
  { r: 142, size: 2.8, phase: 5.2 },
];

function accel(m, cx, cy) {
  const dx = cx - m.x;
  const dy = cy - m.y;
  const d2 = dx * dx + dy * dy;
  const d = Math.sqrt(d2) || 1;
  let a = GM / (d2 + SOFTENING2);
  if (d > FAR) a += 1.4 * (d - FAR);
  return [(a * dx) / d, (a * dy) / d, d];
}

export default function Moons({ homeRef, className }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const home = () => {
      const el = homeRef.current;
      if (!el) return { x: width / 2, y: 160 };
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    };

    const start = home();
    const scale = width < 640 ? 0.75 : 1;
    const moons = MOONS.map(({ r: r0, size, phase }) => {
      const r = r0 * scale;
      const v = Math.sqrt((GM * r * r) / Math.pow(r * r + SOFTENING2, 1.5));
      const x = start.x + r * Math.cos(phase);
      const y = start.y + r * Math.sin(phase);
      return {
        x,
        y,
        vx: -v * Math.sin(phase),
        vy: v * Math.cos(phase),
        size,
        trail: [],
      };
    });

    const pointer = { x: 0, y: 0, active: false, leftAt: -Infinity };
    const lastScroll = { y: window.scrollY };

    const onMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      if (!pointer.active) return;
      pointer.active = false;
      pointer.leftAt = performance.now();
    };
    const onOut = (e) => {
      if (!e.relatedTarget) onLeave();
    };
    const onPointerEnd = (e) => {
      if (e.pointerType !== "mouse") onLeave();
    };
    // Moons live in page space: scrolling carries them along with the text.
    const onScroll = () => {
      const dy = window.scrollY - lastScroll.y;
      lastScroll.y = window.scrollY;
      if (pointer.active) return;
      for (const m of moons) {
        m.y -= dy;
        for (const p of m.trail) p[1] -= dy;
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onMove, { passive: true });
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseout", onOut);
    window.addEventListener("blur", onLeave);

    let ink = "#222";
    let frame = 0;
    let last = performance.now();
    let raf;

    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;

      let target = null;
      if (pointer.active) target = pointer;
      else if (now - pointer.leftAt > DRIFT_MS) target = home();

      const steps = 4;
      const h = dt / steps;
      for (const m of moons) {
        for (let s = 0; s < steps; s++) {
          if (target) {
            const [ax, ay, d] = accel(m, target.x, target.y);
            m.vx += ax * h;
            m.vy += ay * h;
            if (d > FAR) {
              const k = Math.exp(-0.9 * h);
              m.vx *= k;
              m.vy *= k;
            }
          }
          const sp = Math.hypot(m.vx, m.vy);
          if (sp > MAX_SPEED) {
            m.vx *= MAX_SPEED / sp;
            m.vy *= MAX_SPEED / sp;
          }
          m.x += m.vx * h;
          m.y += m.vy * h;
        }
        m.trail.push([m.x, m.y]);
        if (m.trail.length > TRAIL) m.trail.shift();
      }

      if (frame++ % 30 === 0) {
        ink = getComputedStyle(canvas).getPropertyValue("--moon").trim() || ink;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineCap = "round";
      for (const m of moons) {
        const t = m.trail;
        for (let i = 1; i < t.length; i++) {
          ctx.globalAlpha = (i / t.length) * 0.35;
          ctx.lineWidth = m.size * 0.7;
          ctx.beginPath();
          ctx.moveTo(t[i - 1][0], t[i - 1][1]);
          ctx.lineTo(t[i][0], t[i][1]);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", onOut);
      window.removeEventListener("blur", onLeave);
    };
  }, [homeRef]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}

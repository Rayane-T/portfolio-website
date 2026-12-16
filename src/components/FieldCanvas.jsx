import { useEffect, useRef } from "react";

/**
 * Fig. 1 — a lattice of compass needles in the magnetic field of a straight,
 * current-carrying wire that follows the cursor (Biot–Savart: |B| ∝ I / r),
 * on top of a weak uniform background field.
 *
 * Each needle is a damped rotor: θ'' = κ·|B|·sin(φ − θ) − γ·θ'
 * where φ is the local field direction. Click reverses the current I.
 * When the cursor is away, the wire drifts slowly on a Lissajous path.
 */
export default function FieldCanvas({ onCurrentChange }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let spacing = 28;
    let needles = [];
    let raf = 0;
    let visible = true;
    let colors = { ink: "#111", accent: "#d6402b" };

    // Wire state (position is smoothed toward its target).
    const wire = { x: 0, y: 0, tx: 0, ty: 0, I: 1, hasPointer: false, presence: 0 };
    let t0 = performance.now();
    let last = t0;

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      colors = {
        ink: cs.getPropertyValue("--ink").trim() || "#111",
        accent: cs.getPropertyValue("--accent").trim() || "#d6402b",
      };
    };

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      spacing = W < 640 ? 24 : 30;
      const cols = Math.ceil(W / spacing) + 1;
      const rows = Math.ceil(H / spacing) + 1;
      const ox = (W - (cols - 1) * spacing) / 2;
      const oy = (H - (rows - 1) * spacing) / 2;
      const prev = needles;
      needles = [];
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i;
          needles.push({
            x: ox + i * spacing,
            y: oy + j * spacing,
            th: prev[k] ? prev[k].th : (Math.random() - 0.5) * 0.6,
            om: 0,
            s: 0,
          });
        }
      }
      if (!wire.x) {
        wire.x = wire.tx = W * 0.72;
        wire.y = wire.ty = H * 0.45;
      }
    };

    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const t = (now - t0) / 1000;

      // Idle drift when no pointer is over the hero.
      if (!wire.hasPointer) {
        wire.tx = W * (0.62 + 0.22 * Math.sin(t * 0.17));
        wire.ty = H * (0.48 + 0.28 * Math.sin(t * 0.23 + 1.3));
      }
      const follow = wire.hasPointer ? 14 : 1.2;
      const a = 1 - Math.exp(-follow * dt);
      wire.x += (wire.tx - wire.x) * a;
      wire.y += (wire.ty - wire.y) * a;
      wire.presence += ((wire.hasPointer ? 1 : 0.55) - wire.presence) * (1 - Math.exp(-3 * dt));

      const B0 = 0.012; // weak uniform background field, pointing right
      const Iw = wire.I * 6 * wire.presence; // wire strength
      const soft = 24 * 24; // softening to avoid the 1/r singularity
      const kappa = 900; // stiffness
      const gamma = 9; // damping

      for (let n = 0; n < needles.length; n++) {
        const p = needles[n];
        const dx = p.x - wire.x;
        const dy = p.y - wire.y;
        const r2 = dx * dx + dy * dy + soft;
        // Field of a wire along z: B ∝ I (−dy, dx) / r²
        const bx = B0 + (Iw * -dy) / r2;
        const by = (Iw * dx) / r2;
        const mag = Math.hypot(bx, by);
        const phi = Math.atan2(by, bx);
        const strength = Math.tanh(mag * 14);
        const torque = kappa * strength * Math.sin(phi - p.th) - gamma * p.om;
        p.om += torque * dt;
        p.th += p.om * dt;
        p.s = Math.tanh(((Math.abs(Iw) / Math.sqrt(r2)) * 22) ** 2);
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const half = spacing * 0.3;
      ctx.lineCap = "round";

      // Two passes so the accent-colored needles sit on top.
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? colors.ink : colors.accent;
        ctx.fillStyle = ctx.strokeStyle;
        for (let n = 0; n < needles.length; n++) {
          const p = needles[n];
          const hot = p.s > 0.55;
          if ((pass === 1) !== hot) continue;
          const len = half * (0.75 + 0.45 * p.s);
          const c = Math.cos(p.th) * len;
          const s = Math.sin(p.th) * len;
          ctx.globalAlpha = pass === 0 ? 0.14 + 0.4 * p.s : 0.35 + 0.6 * p.s;
          ctx.lineWidth = 1 + 0.6 * p.s;
          ctx.beginPath();
          ctx.moveTo(p.x - c, p.y - s);
          ctx.lineTo(p.x + c, p.y + s);
          ctx.stroke();
          // North tip
          ctx.beginPath();
          ctx.arc(p.x + c, p.y + s, 1.3 + 0.6 * p.s, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // The wire itself, drawn in vector-field notation: ⊙ out of page, ⊗ into page.
      ctx.globalAlpha = 0.85 * wire.presence;
      ctx.strokeStyle = colors.accent;
      ctx.fillStyle = colors.accent;
      ctx.lineWidth = 1.25;
      const R = 7;
      ctx.beginPath();
      ctx.arc(wire.x, wire.y, R, 0, Math.PI * 2);
      ctx.stroke();
      if (wire.I > 0) {
        ctx.beginPath();
        ctx.arc(wire.x, wire.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const d = R * 0.62;
        ctx.beginPath();
        ctx.moveTo(wire.x - d, wire.y - d);
        ctx.lineTo(wire.x + d, wire.y + d);
        ctx.moveTo(wire.x + d, wire.y - d);
        ctx.lineTo(wire.x - d, wire.y + d);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now) => {
      step(now);
      draw();
      raf = visible ? requestAnimationFrame(loop) : 0;
    };

    const start = () => {
      if (!raf && !reduceMotion) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      wire.hasPointer = inside && e.pointerType !== "touch";
      if (inside) {
        wire.tx = x;
        wire.ty = y;
      }
    };
    const onLeave = () => {
      wire.hasPointer = false;
    };
    const onClick = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (e.clientY < rect.top || e.clientY > rect.bottom) return;
      if (e.target.closest("a, button")) return;
      wire.I *= -1;
      onCurrentChange?.(wire.I);
    };

    readColors();
    build();

    if (reduceMotion) {
      // Settle the needles once and draw a still figure.
      for (let i = 0; i < 240; i++) step(last + (i + 1) * 16);
      draw();
    } else {
      start();
    }

    const ro = new ResizeObserver(() => {
      build();
      if (reduceMotion) draw();
    });
    ro.observe(canvas);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);

    const mo = new MutationObserver(() => {
      readColors();
      if (reduceMotion) draw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("click", onClick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("click", onClick);
    };
  }, [onCurrentChange]);

  return <canvas ref={canvasRef} className="field-canvas" aria-hidden="true" />;
}

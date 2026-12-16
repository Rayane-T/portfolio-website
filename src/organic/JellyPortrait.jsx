import { useEffect, useRef } from "react";

/*
 * A soft body: a ring of point masses held to a gently "breathing" rest shape
 * by springs, smoothed by neighbour springs, and nudged by the pointer.
 * The portrait is clipped inside the ring, so poking it makes the photo wobble.
 */

const N = 44; // points on the ring
const STIFF = 0.055; // pull toward rest shape
const NEIGH = 0.22; // neighbour smoothing
const DAMP = 0.86; // velocity damping per frame

export default function JellyPortrait({ src, alt }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const img = new Image();
    img.src = src;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let cx = 0;
    let cy = 0;
    let R = 0;
    const pts = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2;
      return { a, x: 0, y: 0, vx: 0, vy: 0 };
    });
    const pointer = { x: -9999, y: -9999, px: -9999, py: -9999, active: false };
    let raf = 0;
    let visible = true;
    let t = Math.random() * 100;

    const restRadius = (a, time) =>
      R *
      (1 +
        0.045 * Math.sin(3 * a + time * 0.7) +
        0.03 * Math.sin(2 * a - time * 0.5 + 1.3) +
        0.02 * Math.sin(5 * a + time * 0.9));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      cx = w / 2;
      cy = h / 2;
      R = Math.min(w, h) * 0.36;
      pts.forEach((p) => {
        const r = restRadius(p.a, t);
        p.x = cx + Math.cos(p.a) * r;
        p.y = cy + Math.sin(p.a) * r;
        p.vx = 0;
        p.vy = 0;
      });
    };

    const tracePath = (pad = 0, ox = 0, oy = 0) => {
      // Smooth closed curve through the midpoints of the ring.
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const p = pts[i % N];
        const q = pts[(i + 1) % N];
        const ax = p.x - cx;
        const ay = p.y - cy;
        const al = Math.hypot(ax, ay) || 1;
        const bx = q.x - cx;
        const by = q.y - cy;
        const bl = Math.hypot(bx, by) || 1;
        const px = p.x + (ax / al) * pad + ox;
        const py = p.y + (ay / al) * pad + oy;
        const qx = q.x + (bx / bl) * pad + ox;
        const qy = q.y + (by / bl) * pad + oy;
        const mx = (px + qx) / 2;
        const my = (py + qy) / 2;
        if (i === 0) ctx.moveTo(mx, my);
        else ctx.quadraticCurveTo(px, py, mx, my);
      }
      ctx.closePath();
    };

    const css = (name) =>
      getComputedStyle(document.documentElement).getPropertyValue(name).trim();

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Back layers: two warm, offset copies of the same soft body.
      ctx.fillStyle = css("--blob-2") || "#f3dca0";
      tracePath(R * 0.16, R * 0.1, R * 0.12);
      ctx.fill();
      ctx.fillStyle = css("--blob-1") || "#f2c4a8";
      tracePath(R * 0.08, -R * 0.07, -R * 0.04);
      ctx.fill();

      // Portrait clipped inside the body.
      ctx.save();
      tracePath(0);
      ctx.clip();
      ctx.fillStyle = css("--surface") || "#fff";
      ctx.fillRect(0, 0, w, h);
      if (img.complete && img.naturalWidth) {
        const s = (R * 2.35) / Math.min(img.naturalWidth, img.naturalHeight);
        const iw = img.naturalWidth * s;
        const ih = img.naturalHeight * s;
        // Follow the body's centre of mass a little so the photo feels attached.
        let mx = 0;
        let my = 0;
        pts.forEach((p) => {
          mx += p.x;
          my += p.y;
        });
        mx = mx / N - cx;
        my = my / N - cy;
        ctx.drawImage(img, cx - iw / 2 + mx * 0.6, cy - ih / 2 + my * 0.6 + R * 0.08, iw, ih);
      }
      ctx.restore();
    };

    const step = () => {
      t += 1 / 60;
      const pvx = pointer.x - pointer.px;
      const pvy = pointer.y - pointer.py;
      pointer.px = pointer.x;
      pointer.py = pointer.y;
      const influence = R * 0.55;

      for (let i = 0; i < N; i++) {
        const p = pts[i];
        const r = restRadius(p.a, t);
        const tx = cx + Math.cos(p.a) * r;
        const ty = cy + Math.sin(p.a) * r;
        p.vx += (tx - p.x) * STIFF;
        p.vy += (ty - p.y) * STIFF;

        const prev = pts[(i - 1 + N) % N];
        const next = pts[(i + 1) % N];
        p.vx += ((prev.x + next.x) / 2 - p.x) * NEIGH;
        p.vy += ((prev.y + next.y) / 2 - p.y) * NEIGH;

        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d = Math.hypot(dx, dy);
          if (d < influence && d > 0.001) {
            const f = (1 - d / influence) ** 2;
            // Push away from the cursor and get dragged a little by its motion.
            p.vx += (dx / d) * f * 2.2 + pvx * f * 0.18;
            p.vy += (dy / d) * f * 2.2 + pvy * f * 0.18;
          }
        }
      }
      for (let i = 0; i < N; i++) {
        const p = pts[i];
        p.vx *= DAMP;
        p.vy *= DAMP;
        p.x += p.vx;
        p.y += p.vy;
      }
    };

    const loop = () => {
      step();
      draw();
      raf = visible ? requestAnimationFrame(loop) : 0;
    };

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      if (!pointer.active) {
        pointer.px = pointer.x;
        pointer.py = pointer.y;
      }
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    const onDown = (e) => {
      // A squish: radial impulse that rings around the body.
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (Math.hypot(x - cx, y - cy) > R * 1.3) return;
      const k = Math.random() < 0.5 ? 3 : 4;
      pts.forEach((p) => {
        const s = Math.cos(k * p.a + t) * R * 0.09;
        p.vx += Math.cos(p.a) * s;
        p.vy += Math.sin(p.a) * s;
      });
    };

    resize();
    img.onload = draw;
    draw();

    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(canvas);

    if (reduce) {
      return () => ro.disconnect();
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && !document.hidden;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    const onVis = () => {
      visible = !document.hidden;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointerdown", onDown);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
    };
  }, [src]);

  return (
    <canvas
      ref={canvasRef}
      className="jelly"
      role="img"
      aria-label={alt}
    />
  );
}

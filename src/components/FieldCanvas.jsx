import { useEffect, useRef } from "react";

/*
 * A lattice of damped springs that behaves like a small patch of curved
 * spacetime. The pointer is a mass that pulls the lattice into a well and
 * drags a wake behind it; a click releases a radial pulse. When nobody is
 * touching it, a slow probe traces a Lissajous curve so the field never
 * sits completely still.
 */

const ACCENT = [92, 200, 255]; // Cherenkov blue
const BASE = [150, 156, 164];

export default function FieldCanvas({ hudRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0, H = 0, dpr = 1, spacing = 30, cols = 0, rows = 0, N = 0;
    let ox, oy, px, py, vx, vy;
    let sigma = 140;

    const probe = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, vx: 0, vy: 0, lastInput: -1e9, strength: 0 };
    const pulses = [];
    let raf = 0, visible = true, t0 = performance.now(), frame = 0;

    const hud = {};
    if (hudRef && hudRef.current) {
      hudRef.current.querySelectorAll("[data-k]").forEach((el) => (hud[el.dataset.k] = el));
    }

    function build() {
      const rect = canvas.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      spacing = W < 700 ? 24 : 30;
      sigma = Math.max(90, Math.min(170, W * 0.11));
      cols = Math.ceil(W / spacing) + 3;
      rows = Math.ceil(H / spacing) + 3;
      N = cols * rows;
      const offX = (W - (cols - 1) * spacing) / 2;
      const offY = (H - (rows - 1) * spacing) / 2;
      ox = new Float32Array(N); oy = new Float32Array(N);
      px = new Float32Array(N); py = new Float32Array(N);
      vx = new Float32Array(N); vy = new Float32Array(N);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          ox[i] = px[i] = offX + c * spacing;
          oy[i] = py[i] = offY + r * spacing;
        }
      }
    }

    function step(now) {
      const t = (now - t0) / 1000;
      const idle = now - probe.lastInput > 2600;

      // Autonomous probe when idle: a slow Lissajous orbit in the right half.
      if (idle) {
        probe.tx = W * (0.68 + 0.2 * Math.sin(t * 0.23));
        probe.ty = H * (0.48 + 0.26 * Math.sin(t * 0.31 + 1.2));
        if (probe.x < -1000) { probe.x = probe.tx; probe.y = probe.ty; }
      }
      const nx = probe.x + (probe.tx - probe.x) * (idle ? 0.03 : 0.35);
      const ny = probe.y + (probe.ty - probe.y) * (idle ? 0.03 : 0.35);
      probe.vx = probe.vx * 0.7 + (nx - probe.x) * 0.3;
      probe.vy = probe.vy * 0.7 + (ny - probe.y) * 0.3;
      probe.x = nx;
      probe.y = ny;
      probe.strength += ((idle ? 0.55 : 1) - probe.strength) * 0.05;

      // Pulses expand at a fixed speed and fade.
      for (let k = pulses.length - 1; k >= 0; k--) {
        pulses[k].r += 7;
        pulses[k].a *= 0.975;
        if (pulses[k].a < 0.02 || pulses[k].r > Math.hypot(W, H)) pulses.splice(k, 1);
      }

      const inv2s2 = 1 / (2 * sigma * sigma);
      const well = 0.022 * probe.strength;
      const wake = 0.06 * probe.strength;
      const kSpring = 0.035;
      const damp = 0.87;
      let maxD = 0, ek = 0;

      for (let i = 0; i < N; i++) {
        const dx = px[i] - probe.x;
        const dy = py[i] - probe.y;
        const g = Math.exp(-(dx * dx + dy * dy) * inv2s2);
        let ax = -well * g * dx + wake * g * probe.vx - kSpring * (px[i] - ox[i]);
        let ay = -well * g * dy + wake * g * probe.vy - kSpring * (py[i] - oy[i]);

        for (let k = 0; k < pulses.length; k++) {
          const p = pulses[k];
          const qx = ox[i] - p.x, qy = oy[i] - p.y;
          const r = Math.sqrt(qx * qx + qy * qy) + 0.001;
          const s = (r - p.r) / 26;
          const amp = p.a * Math.exp(-s * s) * 0.8;
          ax += (amp * qx) / r;
          ay += (amp * qy) / r;
        }

        vx[i] = (vx[i] + ax) * damp;
        vy[i] = (vy[i] + ay) * damp;
        px[i] += vx[i];
        py[i] += vy[i];

        const ddx = px[i] - ox[i], ddy = py[i] - oy[i];
        const d = ddx * ddx + ddy * ddy;
        if (d > maxD) maxD = d;
        ek += vx[i] * vx[i] + vy[i] * vy[i];
      }

      return { t, maxD: Math.sqrt(maxD), ek: ek / N };
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      // Mesh lines, faint.
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(160,168,178,0.07)";
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        const o = r * cols;
        ctx.moveTo(px[o], py[o]);
        for (let c = 1; c < cols; c++) ctx.lineTo(px[o + c], py[o + c]);
      }
      for (let c = 0; c < cols; c++) {
        ctx.moveTo(px[c], py[c]);
        for (let r = 1; r < rows; r++) ctx.lineTo(px[r * cols + c], py[r * cols + c]);
      }
      ctx.stroke();

      // Mesh segments that are strongly stretched glow in the accent colour.
      ctx.strokeStyle = `rgba(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]},0.22)`;
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const dx = px[i] - ox[i], dy = py[i] - oy[i];
          if (dx * dx + dy * dy < 30) continue;
          if (c + 1 < cols) { ctx.moveTo(px[i], py[i]); ctx.lineTo(px[i + 1], py[i + 1]); }
          if (r + 1 < rows) { ctx.moveTo(px[i], py[i]); ctx.lineTo(px[i + cols], py[i + cols]); }
        }
      }
      ctx.stroke();

      // Nodes, bucketed by displacement so we only switch fillStyle a few times.
      const buckets = [[], [], [], []];
      for (let i = 0; i < N; i++) {
        const dx = px[i] - ox[i], dy = py[i] - oy[i];
        const m = Math.sqrt(dx * dx + dy * dy);
        const b = m < 1.5 ? 0 : m < 5 ? 1 : m < 11 ? 2 : 3;
        buckets[b].push(i);
      }
      const styles = [
        [BASE, 0.28, 1.2],
        [BASE, 0.5, 1.3],
        [ACCENT, 0.65, 1.5],
        [ACCENT, 0.95, 1.8],
      ];
      for (let b = 0; b < 4; b++) {
        const [col, a, s] = styles[b];
        ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a})`;
        const h = s / 2;
        for (const i of buckets[b]) ctx.fillRect(px[i] - h, py[i] - h, s, s);
      }

      // Probe reticle.
      if (probe.x > -1000) {
        ctx.strokeStyle = "rgba(230,232,228,0.35)";
        ctx.beginPath();
        ctx.moveTo(probe.x - 9, probe.y); ctx.lineTo(probe.x - 3, probe.y);
        ctx.moveTo(probe.x + 3, probe.y); ctx.lineTo(probe.x + 9, probe.y);
        ctx.moveTo(probe.x, probe.y - 9); ctx.lineTo(probe.x, probe.y - 3);
        ctx.moveTo(probe.x, probe.y + 3); ctx.lineTo(probe.x, probe.y + 9);
        ctx.stroke();
        ctx.setLineDash([2, 6]);
        ctx.strokeStyle = `rgba(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]},0.18)`;
        ctx.beginPath();
        ctx.arc(probe.x, probe.y, sigma, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      for (const p of pulses) {
        ctx.strokeStyle = `rgba(${ACCENT[0]},${ACCENT[1]},${ACCENT[2]},${p.a * 0.25})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    function updateHud(s) {
      if (!hud.x) return;
      const fx = (v) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(3);
      hud.x.textContent = fx((probe.x / W) * 2 - 1);
      hud.y.textContent = fx(1 - (probe.y / H) * 2);
      hud.d.textContent = s.maxD.toFixed(1).padStart(5, " ");
      hud.e.textContent = s.ek.toFixed(3);
      hud.t.textContent = s.t.toFixed(1);
      hud.n.textContent = String(pulses.length);
    }

    function loop(now) {
      const s = step(now);
      draw();
      if (frame++ % 6 === 0) updateHud(s);
      raf = requestAnimationFrame(loop);
    }

    function start() {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop);
    }
    function stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }

    function local(e) {
      const rect = canvas.getBoundingClientRect();
      return [e.clientX - rect.left, e.clientY - rect.top];
    }
    function onMove(e) {
      const [x, y] = local(e);
      probe.tx = x;
      probe.ty = y;
      if (probe.x < -1000) { probe.x = x; probe.y = y; }
      probe.lastInput = performance.now();
    }
    function onDown(e) {
      if (e.target.closest("a, button")) return;
      const [x, y] = local(e);
      if (pulses.length < 6) pulses.push({ x, y, r: 0, a: 1 });
      onMove(e);
    }
    function onLeave() {
      probe.lastInput = -1e9;
    }

    build();

    if (reduceMotion) {
      draw();
      const ro = new ResizeObserver(() => { build(); draw(); });
      ro.observe(canvas);
      return () => ro.disconnect();
    }

    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerdown", onDown);
    host.addEventListener("pointerleave", onLeave);
    const ro = new ResizeObserver(build);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visible ? start() : stop();
    });
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      stop();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      ro.disconnect();
      io.disconnect();
    };
  }, [hudRef]);

  return <canvas ref={canvasRef} className="field" aria-hidden="true" />;
}

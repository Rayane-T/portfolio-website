import { useEffect, useRef, useState } from "react";
import { launch, step, PX_PER_M } from "../physics/glider";

// "Fig. 1": a paper airplane that sits in a small figure box until someone
// picks it up. Drag and let go to throw it; a click gives it a gentle toss.
// The flight runs on the glider model in ../physics/glider.js and the
// figure caption reports each trial like a lab notebook.

const DT = 1 / 240;
const HANDLE = 64; // px, size of the invisible grab target

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function describe(trial) {
  const parts = [];
  if (trial.time < 0.35) {
    return `Trial ${trial.n}: dropped. Gravity works.`;
  }
  parts.push(`${trial.time.toFixed(1)} s aloft`);
  parts.push(`${trial.distance.toFixed(1)} m`);
  if (trial.loops > 0) parts.push(plural(trial.loops, "loop"));
  let ending;
  if (trial.walls > 1) ending = `Hit the edge of the page ${trial.walls} times.`;
  else if (trial.walls === 1) ending = "Flew into the margin.";
  else if (trial.upsideDown) ending = "Landed upside down.";
  else if (trial.hard) ending = "Crash landing.";
  else if (trial.stalls > 0) ending = "Stalled, recovered, landed.";
  else ending = "Smooth landing.";
  return `Trial ${trial.n}: ${parts.join(", ")}. ${ending}`;
}

export default function PaperPlane() {
  const canvasRef = useRef(null);
  const handleRef = useRef(null);
  const dockRef = useRef(null);
  const resetRef = useRef(() => {});
  const [mode, setMode] = useState("docked"); // docked | away
  const [log, setLog] = useState(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const handle = handleRef.current;
    const dock = dockRef.current;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      dirty = true;
    };

    const plane = { x: 0, y: 0, vx: 0, vy: 0, theta: 0.12, omega: 0, dir: 1 };
    let state = "docked"; // docked | held | flying | landed
    let dirty = true;
    let trail = [];
    let trailFade = 0;
    let trialCount = 0;
    let trial = null;
    let lastDock = "";

    const ink = () => getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#222";
    const paper = () => getComputedStyle(document.documentElement).getPropertyValue("--paper").trim() || "#fff";
    let colors = { ink: ink(), paper: paper() };
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = () => {
      colors = { ink: ink(), paper: paper() };
      dirty = true;
    };
    scheme.addEventListener("change", onScheme);

    const placeAtDock = () => {
      const r = dock.getBoundingClientRect();
      const key = `${r.left}|${r.top}|${r.width}`;
      if (key !== lastDock) {
        lastDock = key;
        dirty = true;
      }
      plane.x = r.left + r.width / 2;
      plane.y = r.top + r.height / 2 + 4;
      plane.vx = plane.vy = plane.omega = 0;
      plane.theta = 0.12;
      plane.dir = 1;
    };

    // ---- drawing -------------------------------------------------------
    const drawPlane = () => {
      ctx.save();
      ctx.translate(plane.x, plane.y);
      ctx.scale(plane.dir, 1);
      ctx.rotate(-plane.theta);
      ctx.scale(1.25, 1.25);
      ctx.lineJoin = "round";
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = colors.ink;
      // far wing, body (keel) and near wing of a folded dart, nose at +x
      const shapes = [
        { pts: [[24, 0], [-20, -12], [-15, -3]], shade: 0.16 },
        { pts: [[24, 0], [-15, -3], [-19, 6]], shade: 0.3 },
        { pts: [[24, 0], [-22, -5], [-15, -3]], shade: 0.0 },
      ];
      for (const s of shapes) {
        ctx.beginPath();
        ctx.moveTo(s.pts[0][0], s.pts[0][1]);
        for (let i = 1; i < s.pts.length; i++) ctx.lineTo(s.pts[i][0], s.pts[i][1]);
        ctx.closePath();
        ctx.fillStyle = colors.paper;
        ctx.fill();
        if (s.shade) {
          ctx.globalAlpha = s.shade;
          ctx.fillStyle = colors.ink;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (trail.length > 1 && trailFade > 0) {
        ctx.save();
        ctx.globalAlpha = 0.45 * trailFade;
        ctx.strokeStyle = colors.ink;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 5]);
        ctx.beginPath();
        ctx.moveTo(trail[0][0], trail[0][1]);
        for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i][0], trail[i][1]);
        ctx.stroke();
        ctx.restore();
      }
      drawPlane();
      handle.style.transform = `translate(${plane.x - HANDLE / 2}px, ${plane.y - HANDLE / 2}px)`;
    };

    // ---- flight bookkeeping ---------------------------------------------
    const startTrial = () => {
      trialCount += 1;
      trial = {
        n: trialCount,
        time: 0,
        distance: 0,
        theta0: plane.theta,
        maxTurn: 0,
        walls: 0,
        lastWall: -1,
        stalls: 0,
        wasStalled: false,
        hard: false,
        upsideDown: false,
      };
      trail = [[plane.x, plane.y]];
      trailFade = 1;
    };

    const endTrial = () => {
      if (!trial) return;
      trial.loops = Math.max(0, Math.floor(trial.maxTurn / (2 * Math.PI) + 0.1));
      setLog(describe(trial));
      trial = null;
    };

    // ---- the simulation -----------------------------------------------------
    const FLOOR_PAD = 7;
    const simulate = (dt) => {
      const { stalled } = step(plane, dt);
      const turn = plane.theta - trial.theta0;
      trial.maxTurn = Math.max(trial.maxTurn, turn);
      if (stalled && !trial.wasStalled) trial.stalls += 1;
      trial.wasStalled = stalled;
      trial.time += dt;
      trial.distance += (Math.hypot(plane.vx, plane.vy) * dt) / PX_PER_M;

      // the edges of the window are walls
      const side = plane.x < 14 && plane.vx < 0 ? -1 : plane.x > W - 14 && plane.vx > 0 ? 1 : 0;
      if (side) {
        plane.x = side < 0 ? 14 : W - 14;
        // count a real collision, not the paper sliding down the wall
        if (Math.abs(plane.vx) > 80 && trial.time - trial.lastWall > 0.3) {
          trial.walls += 1;
          trial.lastWall = trial.time;
          plane.omega += 9 * (Math.random() - 0.3);
        }
        plane.vx = -0.3 * plane.vx;
      }
      if (plane.y < -600) plane.y = -600;

      // ...and the bottom of the window is the floor
      const floor = H - FLOOR_PAD;
      if (plane.y > floor) {
        plane.y = floor;
        if (plane.vy > 260) {
          trial.hard = true;
          plane.vy = -0.22 * plane.vy;
          plane.omega += (Math.random() - 0.5) * 14;
        } else {
          plane.vy = 0;
          plane.vx *= Math.pow(0.04, dt); // paper skids on the floor
          // settle flat, right way up or upside down
          const t = Math.atan2(Math.sin(plane.theta), Math.cos(plane.theta));
          const target = Math.abs(t) > Math.PI / 2 ? Math.sign(t) * Math.PI : 0;
          plane.theta += (target - t) * Math.min(1, 12 * dt);
          plane.omega = 0;
          if (Math.abs(plane.vx) < 12) {
            plane.vx = 0;
            plane.theta = plane.theta - t + target;
            trial.upsideDown = target !== 0;
            state = "landed";
            endTrial();
          }
        }
      }
    };

    // ---- pointer handling -------------------------------------------------
    let pointerId = null;
    let samples = [];
    let grabOffset = { x: 0, y: 0 };
    let downAt = null;

    const onDown = (e) => {
      if (pointerId !== null) return;
      e.preventDefault();
      pointerId = e.pointerId;
      handle.setPointerCapture(pointerId);
      handle.classList.add("is-grabbing");
      if (state === "flying") endTrial();
      if (state === "docked") setMode("away");
      state = "held";
      grabOffset = { x: plane.x - e.clientX, y: plane.y - e.clientY };
      downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
      samples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
      plane.omega = 0;
      dirty = true;
    };

    const onMove = (e) => {
      if (e.pointerId !== pointerId) return;
      const now = performance.now();
      samples.push({ x: e.clientX, y: e.clientY, t: now });
      while (samples.length > 2 && now - samples[0].t > 90) samples.shift();
      plane.x = e.clientX + grabOffset.x;
      plane.y = e.clientY + grabOffset.y;
      const a = samples[0];
      const dtm = (now - a.t) / 1000;
      if (dtm > 0.008) {
        const vx = (e.clientX - a.x) / dtm;
        const vy = (e.clientY - a.y) / dtm;
        if (Math.abs(vx) > 120) plane.dir = vx > 0 ? 1 : -1;
        if (Math.hypot(vx, vy) > 150) {
          const target = Math.atan2(-vy, plane.dir * vx);
          plane.theta += (target - plane.theta) * 0.25;
        }
      }
      dirty = true;
    };

    const toss = () => {
      // a gentle default throw, away from the nearer edge
      const dir = plane.x < W / 2 ? 1 : -1;
      plane.dir = dir;
      launch(plane, dir * 560, -170);
      startTrial();
      state = "flying";
    };

    const onUp = (e) => {
      if (e.pointerId !== pointerId) return;
      handle.releasePointerCapture?.(pointerId);
      handle.classList.remove("is-grabbing");
      pointerId = null;
      const now = performance.now();
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      if (moved < 5 && now - downAt.t < 300) {
        toss();
        return;
      }
      const a = samples[0];
      const dtm = Math.max((now - a.t) / 1000, 0.016);
      const stale = now - samples[samples.length - 1].t > 80;
      const vx = stale ? 0 : (e.clientX - a.x) / dtm;
      const vy = stale ? 0 : (e.clientY - a.y) / dtm;
      launch(plane, vx, vy);
      startTrial();
      state = "flying";
    };

    // Keyboard users: Enter or Space on the plane throws it.
    const onClick = (e) => {
      if (e.detail !== 0) return;
      if (state === "docked") setMode("away");
      if (state === "flying") endTrial();
      toss();
    };

    handle.addEventListener("pointerdown", onDown);
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onUp);
    handle.addEventListener("pointercancel", onUp);
    handle.addEventListener("click", onClick);

    resetRef.current = () => {
      if (state === "flying") endTrial();
      state = "docked";
      trail = [];
      setMode("docked");
      placeAtDock();
      dirty = true;
    };

    // ---- main loop ----------------------------------------------------------
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const frame = (now) => {
      const elapsed = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (state === "docked") placeAtDock();
      if (state === "flying") {
        acc += elapsed;
        while (acc >= DT && state === "flying") {
          simulate(DT);
          acc -= DT;
        }
        const p = trail[trail.length - 1];
        if (!p || Math.hypot(plane.x - p[0], plane.y - p[1]) > 4) trail.push([plane.x, plane.y]);
        if (trail.length > 900) trail.shift();
        dirty = true;
      } else {
        acc = 0;
      }
      if (state === "landed" && trailFade > 0) {
        trailFade = Math.max(0, trailFade - elapsed / (reduced ? 0.01 : 4));
        dirty = true;
      }
      if (state === "landed") {
        // keep it on the floor if the window changes size
        const floor = H - FLOOR_PAD;
        if (plane.y !== floor || plane.x > W - 14) {
          plane.y = floor;
          plane.x = Math.min(plane.x, W - 14);
          dirty = true;
        }
      }
      if (dirty) {
        draw();
        dirty = false;
      }
      raf = requestAnimationFrame(frame);
    };

    resize();
    placeAtDock();
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      scheme.removeEventListener("change", onScheme);
      handle.removeEventListener("pointerdown", onDown);
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onUp);
      handle.removeEventListener("pointercancel", onUp);
      handle.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <figure className="plane-figure">
      <div className="plane-dock" ref={dockRef} aria-hidden="true" />
      <figcaption>
        <span className="fig-label">Fig. 1.</span>{" "}
        {mode === "docked" ? (
          <>A paper airplane. Drag it and let go.</>
        ) : (
          <>
            {log || "The airplane has left the figure."}{" "}
            <button type="button" className="link-button" onClick={() => resetRef.current()}>
              [return to figure]
            </button>
          </>
        )}
      </figcaption>
      <canvas ref={canvasRef} className="plane-canvas" aria-hidden="true" />
      <button
        ref={handleRef}
        type="button"
        className="plane-handle"
        aria-label="Paper airplane. Press to throw it."
        style={{ width: HANDLE, height: HANDLE }}
      />
    </figure>
  );
}

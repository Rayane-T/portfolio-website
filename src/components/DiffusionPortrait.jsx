import { useEffect, useRef, useState } from "react";
import portrait from "../image/aWGznyT0.jpeg";

// Forward process q(x_t | x_0) = N(sqrt(ᾱ_t) x_0, (1 − ᾱ_t) I), with the cosine schedule of
// Nichol & Dhariwal (2021). The noise ε is drawn once, so scrubbing t back and forth is
// deterministic, and the reverse process is DDIM (η = 0) with a perfect denoiser.
const T = 1000;
const STEPS = 50; // sampler steps
const N = 128; // resolution of the diffused image, in pixels
const SIZE = 220; // displayed size
const CHAIN = [0, 250, 500, 750, 1000];
const THUMB = 36;
// Square crop of the 800x800 source photo around the head and shoulders.
const CROP = { x: 120, y: 40, s: 560 };

const S = 0.008;
const f = (t) => Math.cos(((t / T + S) / (1 + S)) * (Math.PI / 2)) ** 2;
const alphaBar = (t) => Math.min(Math.max(f(t) / f(0), 0), 1);

function gaussian(n, seed) {
  // mulberry32 + Box–Muller
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let z = a;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 2) {
    const u = rand() || 1e-9;
    const v = rand();
    const r = Math.sqrt(-2 * Math.log(u));
    out[i] = r * Math.cos(2 * Math.PI * v);
    if (i + 1 < n) out[i + 1] = r * Math.sin(2 * Math.PI * v);
  }
  return out;
}

// x_t = sqrt(ᾱ_t)·x_0 + sqrt(1 − ᾱ_t)·ε, with pixels in [−1, 1]
function diffuse(x0, eps, t, out) {
  const ab = alphaBar(t);
  const a = Math.sqrt(ab);
  const b = Math.sqrt(1 - ab);
  const d = out.data;
  for (let p = 0, i = 0; p < d.length; p += 4, i += 3) {
    d[p] = (a * x0[i] + b * eps[i] + 1) * 127.5;
    d[p + 1] = (a * x0[i + 1] + b * eps[i + 1] + 1) * 127.5;
    d[p + 2] = (a * x0[i + 2] + b * eps[i + 2] + 1) * 127.5;
    d[p + 3] = 255;
  }
  return out;
}

const sub = (s) => <sub>{s}</sub>;

function quip(state) {
  const { phase, t, samples, touch, touched } = state;
  if (phase === "intro") return "Sampling the author from noise…";
  if (phase === "reverse") return "Reverse process: denoising, one step at a time.";
  if (phase === "forward" || (phase === "hold" && t > 0)) {
    if (t >= 980) return "Pure Gaussian noise. No author left. Let go and the model will denoise.";
    if (t >= 500) return "Signal-to-noise ratio falling. The author is somewhere in there.";
    return "Forward process: adding Gaussian noise. This is the easy direction.";
  }
  if (!touched) {
    return touch
      ? "Rub the portrait to add noise, or drag along the chain."
      : "Wiggle your cursor over the portrait to add noise.";
  }
  if (samples <= 1) return "Author recovered. FID = 0 (n = 1).";
  if (samples <= 3) return "Every sample is the author. This is called mode collapse.";
  if (samples <= 6) return "Reviewer 2: “Have you tried more steps?”";
  return "The author would like their face back now.";
}

export default function DiffusionPortrait() {
  const canvasRef = useRef(null);
  const stripRef = useRef(null);
  const thumbRefs = useRef([]);
  const [view, setView] = useState({ t: 0, phase: "idle", step: 0, samples: 0, touch: false, touched: false });

  useEffect(() => {
    const canvas = canvasRef.current;
    const strip = stripRef.current;
    if (!canvas || !strip) return undefined;
    const ctx = canvas.getContext("2d");
    const frame = ctx.createImageData(N, N);
    const eps = gaussian(N * N * 3, 20250616);
    let x0 = null;

    const st = { t: 0, phase: "idle", samples: 0, touched: false };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = window.matchMedia("(hover: none)").matches;
    let raf = 0;
    let idleTimer = 0;
    let stepTimer = 0;
    let dirty = true;
    let alive = true;

    const publish = () =>
      setView({
        t: Math.round(st.t),
        phase: st.phase,
        step: Math.round((st.t / T) * STEPS),
        samples: st.samples,
        touch,
        touched: st.touched,
      });

    const draw = () => {
      raf = 0;
      if (!x0 || !dirty) return;
      dirty = false;
      ctx.putImageData(diffuse(x0, eps, st.t, frame), 0, 0);
      canvas.style.opacity = st.t < 0.5 ? "0" : "1";
    };

    const setT = (t) => {
      st.t = Math.min(Math.max(t, 0), T);
      dirty = true;
      if (!raf) raf = requestAnimationFrame(draw);
      publish();
    };

    const stopSampler = () => {
      window.clearTimeout(stepTimer);
      stepTimer = 0;
    };

    // DDIM with 50 steps: snap to the step grid, then walk t down one step per tick.
    const sample = (intro = false) => {
      stopSampler();
      if (st.t <= 0) return;
      st.phase = intro ? "intro" : "reverse";
      const dt = T / STEPS;
      const delay = intro ? 60 : 34;
      const tick = () => {
        if (!alive) return;
        const next = Math.ceil(st.t / dt - 1e-6) * dt - dt;
        if (next <= 0) {
          st.phase = "idle";
          if (!intro) st.samples += 1;
          stepTimer = 0;
          setT(0);
          return;
        }
        setT(next);
        stepTimer = window.setTimeout(tick, delay);
      };
      publish();
      stepTimer = window.setTimeout(tick, delay);
    };

    const scheduleSample = (ms) => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => sample(false), ms);
    };

    const addNoise = (amount) => {
      stopSampler();
      st.touched = true;
      st.phase = "forward";
      setT(st.t + amount);
      scheduleSample(st.t >= T ? 900 : 700);
    };

    // Load the portrait into x_0 (pixels in [−1, 1]) and render the chain thumbnails.
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      const off = document.createElement("canvas");
      off.width = off.height = N;
      const o = off.getContext("2d");
      o.drawImage(img, CROP.x, CROP.y, CROP.s, CROP.s, 0, 0, N, N);
      const px = o.getImageData(0, 0, N, N).data;
      x0 = new Float32Array(N * N * 3);
      for (let p = 0, i = 0; p < px.length; p += 4, i += 3) {
        x0[i] = px[p] / 127.5 - 1;
        x0[i + 1] = px[p + 1] / 127.5 - 1;
        x0[i + 2] = px[p + 2] / 127.5 - 1;
      }
      const tmp = ctx.createImageData(N, N);
      CHAIN.forEach((t, k) => {
        const c = thumbRefs.current[k];
        if (!c) return;
        o.putImageData(diffuse(x0, eps, t, tmp), 0, 0);
        const tc = c.getContext("2d");
        tc.imageSmoothingEnabled = false;
        tc.drawImage(off, 0, 0, c.width, c.height);
      });
      if (reduced) {
        setT(0);
      } else {
        // On load the author is generated from pure noise.
        setT(T);
        draw();
        idleTimer = window.setTimeout(() => sample(true), 350);
      }
    };
    img.src = portrait.src;

    // Moving over the portrait adds noise in proportion to the distance travelled.
    let last = null;
    const onMove = (e) => {
      if (e.pointerType !== "mouse" && e.buttons === 0) return;
      if (last) {
        const d = Math.hypot(e.clientX - last.x, e.clientY - last.y);
        if (d > 0 && d < 200) addNoise(d * 2.2);
      }
      last = { x: e.clientX, y: e.clientY };
    };
    const onLeave = () => {
      last = null;
    };
    const onDown = (e) => {
      last = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture?.(e.pointerId);
    };

    // The chain under the portrait is a scrubber: left is x_0, right is x_T.
    let scrubbing = null;
    const tAt = (clientX) => {
      const r = strip.getBoundingClientRect();
      return ((clientX - r.left - THUMB / 2) / (r.width - THUMB)) * T;
    };
    const scrub = (clientX) => {
      stopSampler();
      window.clearTimeout(idleTimer);
      st.touched = true;
      const t = tAt(clientX);
      st.phase = t > 0 ? "hold" : "idle";
      setT(t);
    };
    const onStripDown = (e) => {
      scrubbing = e.pointerId;
      strip.setPointerCapture?.(e.pointerId);
      scrub(e.clientX);
    };
    const onStripMove = (e) => {
      if (scrubbing === e.pointerId) scrub(e.clientX);
    };
    const onStripUp = (e) => {
      if (scrubbing !== e.pointerId) return;
      scrubbing = null;
      if (st.t > 0) scheduleSample(1600);
    };
    const onStripKey = (e) => {
      const map = { ArrowRight: 50, ArrowUp: 50, ArrowLeft: -50, ArrowDown: -50, PageUp: 250, PageDown: -250 };
      let t = null;
      if (e.key in map) t = st.t + map[e.key];
      if (e.key === "Home") t = 0;
      if (e.key === "End") t = T;
      if (t === null) return;
      e.preventDefault();
      stopSampler();
      st.touched = true;
      st.phase = t > 0 ? "hold" : "idle";
      setT(t);
      if (st.t > 0) scheduleSample(2200);
    };

    canvas.parentElement.addEventListener("pointermove", onMove, { passive: true });
    canvas.parentElement.addEventListener("pointerleave", onLeave);
    canvas.parentElement.addEventListener("pointerdown", onDown);
    strip.addEventListener("pointerdown", onStripDown);
    strip.addEventListener("pointermove", onStripMove);
    strip.addEventListener("pointerup", onStripUp);
    strip.addEventListener("pointercancel", onStripUp);
    strip.addEventListener("keydown", onStripKey);
    publish();

    return () => {
      alive = false;
      stopSampler();
      window.clearTimeout(idleTimer);
      cancelAnimationFrame(raf);
      canvas.parentElement?.removeEventListener("pointermove", onMove);
      canvas.parentElement?.removeEventListener("pointerleave", onLeave);
      canvas.parentElement?.removeEventListener("pointerdown", onDown);
      strip.removeEventListener("pointerdown", onStripDown);
      strip.removeEventListener("pointermove", onStripMove);
      strip.removeEventListener("pointerup", onStripUp);
      strip.removeEventListener("pointercancel", onStripUp);
      strip.removeEventListener("keydown", onStripKey);
    };
  }, []);

  const ab = alphaBar(view.t);
  const marker = `calc(${THUMB / 2}px + ${view.t / T} * (100% - ${THUMB}px))`;

  return (
    <figure className="diffusion">
      <div className="diffusion-frame" style={{ width: SIZE, height: SIZE }}>
        <img
          src={portrait.src}
          alt="Portrait of Rayane Tayache"
          style={cropStyle()}
          draggable={false}
        />
        <canvas ref={canvasRef} width={N} height={N} aria-hidden="true" />
      </div>

      <div className="diffusion-chain">
        <div className="chain-arrow chain-q" aria-hidden="true">
          <span>
            <i>q</i>(<i>x</i>
            {sub("t")}&thinsp;|&thinsp;<i>x</i>
            {sub("t−1")})
          </span>
          <span className="arrowline" />
        </div>
        <div
          ref={stripRef}
          className="chain-strip"
          role="slider"
          tabIndex={0}
          aria-label="Diffusion timestep t"
          aria-valuemin={0}
          aria-valuemax={T}
          aria-valuenow={view.t}
          aria-valuetext={`t = ${view.t}, about ${Math.round((1 - Math.sqrt(ab)) * 100)}% noise`}
        >
          {CHAIN.map((t, k) => (
            <div className="chain-node" key={t}>
              <canvas
                ref={(el) => {
                  thumbRefs.current[k] = el;
                }}
                width={THUMB * 2}
                height={THUMB * 2}
                style={{ width: THUMB, height: THUMB }}
              />
              <span className="chain-label">
                <i>x</i>
                {sub(t === T ? "T" : String(t))}
              </span>
            </div>
          ))}
          <span className="chain-marker" style={{ left: marker }} />
        </div>
        <div className="chain-arrow chain-p" aria-hidden="true">
          <span className="arrowline" />
          <span>
            <i>p</i>
            {sub("θ")}(<i>x</i>
            {sub("t−1")}&thinsp;|&thinsp;<i>x</i>
            {sub("t")})
          </span>
        </div>
      </div>

      <figcaption>
        <strong>Fig. 1.</strong> The author under a cosine-schedule diffusion process,{" "}
        <i>T</i>&nbsp;=&nbsp;{T} (
        <a href="https://arxiv.org/abs/2006.11239" target="_blank" rel="noreferrer">
          Ho et&nbsp;al., 2020
        </a>
        ;{" "}
        <a href="https://arxiv.org/abs/2102.09672" target="_blank" rel="noreferrer">
          Nichol &amp; Dhariwal, 2021
        </a>
        ). <span aria-live="polite">{quip(view)}</span>
        <span className="diffusion-readout">
          <i>t</i>&nbsp;=&nbsp;{view.t} &middot; <i>&alpha;&#772;</i>
          {sub("t")}&nbsp;=&nbsp;{ab.toFixed(3)}
          {view.phase === "reverse" || view.phase === "intro" ? (
            <> &middot; step {STEPS - view.step}/{STEPS}</>
          ) : null}
        </span>
      </figcaption>
    </figure>
  );
}

// Show the same square crop as the diffused canvas: scale the 800px photo so CROP.s maps to SIZE.
function cropStyle() {
  const scale = SIZE / CROP.s;
  return {
    objectFit: "cover",
    objectPosition: "0 0",
    width: 800 * scale,
    height: 800 * scale,
    maxWidth: "none",
    transform: `translate(${-CROP.x * scale}px, ${-CROP.y * scale}px)`,
  };
}

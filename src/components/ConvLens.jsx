import { useEffect, useRef, useState } from "react";
import portrait from "../image/aWGznyT0.jpeg";

// The portrait is shown S x S CSS px. Filters run on an S x S copy (one "pixel" per CSS px),
// and the lens shows that copy ZOOM times larger, so you can see the pixels the kernel sees.
const S = 220;
const LENS_R = 50;
const ZOOM = 2;
const PARK = { x: 98, y: 74 }; // over the left eye, where the lens rests

const KERNELS = [
  {
    id: "outline",
    k: [-1, -1, -1, -1, 8, -1, -1, -1, -1],
    gray: true,
    quip: "What layer 1 of a CNN sees: mostly edges. The personality only emerges around layer 12.",
  },
  {
    id: "blur",
    k: [1, 2, 1, 2, 4, 2, 1, 2, 1],
    div: 16,
    quip: "Gaussian blur. Recommended for photos taken before 8 a.m.",
  },
  {
    id: "sharpen",
    k: [0, -1, 0, -1, 5, -1, 0, -1, 0],
    quip: "Sharpened. The author has never looked this focused.",
  },
  {
    id: "emboss",
    k: [-2, -1, 0, -1, 1, 1, 0, 1, 2],
    gray: true,
    quip: "Embossed, in anticipation of the commemorative coin.",
  },
  {
    id: "identity",
    k: [0, 0, 0, 0, 1, 0, 0, 0, 0],
    quip: "The identity kernel. Technically a convolution; morally, cheating.",
  },
];

const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));

// Same-size 3x3 convolution with edge clamping. Gray kernels run on luminance.
function convolve(src, kernel) {
  const { k, div = 1, gray } = kernel;
  const out = new ImageData(S, S);
  const d = src.data;
  const o = out.data;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let j = -1; j <= 1; j++) {
        const yy = Math.min(S - 1, Math.max(0, y + j));
        for (let i = -1; i <= 1; i++) {
          const xx = Math.min(S - 1, Math.max(0, x + i));
          const w = k[(j + 1) * 3 + (i + 1)];
          if (!w) continue;
          const p = (yy * S + xx) * 4;
          if (gray) {
            r += w * lum(d[p], d[p + 1], d[p + 2]);
          } else {
            r += w * d[p];
            g += w * d[p + 1];
            b += w * d[p + 2];
          }
        }
      }
      const q = (y * S + x) * 4;
      if (gray) {
        const v = clamp255(r / div);
        o[q] = o[q + 1] = o[q + 2] = v;
      } else {
        o[q] = clamp255(r / div);
        o[q + 1] = clamp255(g / div);
        o[q + 2] = clamp255(b / div);
      }
      o[q + 3] = 255;
    }
  }
  return out;
}

const fmt = (n) => (n < 0 ? `−${-n}` : `${n}`);

export default function ConvLens() {
  const canvasRef = useRef(null);
  const patchRef = useRef([]);
  const outRef = useRef(null);
  const swatchRef = useRef(null);
  const kernelIdx = useRef(0);
  const api = useRef({ redraw: () => {} });
  const [ki, setKi] = useState(0);
  const [seen, setSeen] = useState(() => new Set([0]));
  const [touch, setTouch] = useState(false);

  const choose = (i) => {
    kernelIdx.current = i;
    setKi(i);
    setSeen((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
    api.current.redraw();
  };
  const next = () => choose((kernelIdx.current + 1) % KERNELS.length);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = S * dpr;
    canvas.height = S * dpr;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTouch(window.matchMedia("(hover: none)").matches);

    const img = new Image();
    const small = document.createElement("canvas");
    small.width = S;
    small.height = S;
    const sctx = small.getContext("2d", { willReadFrequently: true });
    let src = null; // ImageData of the S x S portrait
    let srcLum = null;
    const filtered = []; // one canvas per kernel, built lazily
    let ready = false;

    const lens = { x: PARK.x, y: PARK.y };
    const target = { x: PARK.x, y: PARK.y };
    let raf = 0;
    let lastCell = "";
    let drag = null;

    const filteredFor = (i) => {
      if (!filtered[i]) {
        const c = document.createElement("canvas");
        c.width = S;
        c.height = S;
        c.getContext("2d").putImageData(convolve(src, KERNELS[i]), 0, 0);
        filtered[i] = c;
      }
      return filtered[i];
    };

    const updateMath = (force) => {
      const cx = Math.min(S - 1, Math.max(0, Math.floor(lens.x)));
      const cy = Math.min(S - 1, Math.max(0, Math.floor(lens.y)));
      const key = `${cx},${cy},${kernelIdx.current}`;
      if (!force && key === lastCell) return;
      lastCell = key;
      const { k, div = 1 } = KERNELS[kernelIdx.current];
      let sum = 0;
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const xx = Math.min(S - 1, Math.max(0, cx + i));
          const yy = Math.min(S - 1, Math.max(0, cy + j));
          const v = Math.round(srcLum[yy * S + xx]);
          const n = (j + 1) * 3 + (i + 1);
          sum += k[n] * v;
          const cell = patchRef.current[n];
          if (cell) cell.textContent = v;
        }
      }
      const out = clamp255(sum / div);
      if (outRef.current) outRef.current.textContent = out;
      if (swatchRef.current) swatchRef.current.style.background = `rgb(${out},${out},${out})`;
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, S, S);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, 0, 0, S, S);
      if (!ready) return;

      const { x, y } = lens;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, LENS_R, 0, Math.PI * 2);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      // Snap to the filter's pixel grid so the centre pixel sits exactly under the crosshair square.
      const px = Math.floor(x);
      const py = Math.floor(y);
      const ox = x - (px + 0.5) * ZOOM;
      const oy = y - (py + 0.5) * ZOOM;
      ctx.drawImage(filteredFor(kernelIdx.current), ox, oy, S * ZOOM, S * ZOOM);
      // The 3x3 receptive field under the lens centre.
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255, 70, 50, 0.95)";
      ctx.strokeRect(x - 1.5 * ZOOM + 0.5, y - 1.5 * ZOOM + 0.5, 3 * ZOOM - 1, 3 * ZOOM - 1);
      ctx.restore();

      ctx.beginPath();
      ctx.arc(x, y, LENS_R, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, LENS_R + 1.5, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
      ctx.stroke();

      updateMath(false);
    };

    const tick = () => {
      const dx = target.x - lens.x;
      const dy = target.y - lens.y;
      if (reduced || Math.hypot(dx, dy) < 0.3) {
        lens.x = target.x;
        lens.y = target.y;
        raf = 0;
      } else {
        const a = drag ? 0.6 : 0.3;
        lens.x += dx * a;
        lens.y += dy * a;
        raf = requestAnimationFrame(tick);
      }
      draw();
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const aim = (x, y) => {
      target.x = Math.min(S - 1, Math.max(0, x));
      target.y = Math.min(S - 1, Math.max(0, y));
      wake();
    };
    const local = (e) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * S, ((e.clientY - r.top) / r.height) * S];
    };

    const onMove = (e) => {
      if (e.pointerType === "mouse" || (drag && e.pointerId === drag.id)) {
        const [x, y] = local(e);
        if (drag) drag.moved += Math.hypot(e.movementX || 0, e.movementY || 0);
        aim(x, y);
      }
    };
    const onLeave = (e) => {
      if (e.pointerType === "mouse") aim(PARK.x, PARK.y);
    };
    const onDown = (e) => {
      drag = { id: e.pointerId, moved: 0, mouse: e.pointerType === "mouse" };
      canvas.setPointerCapture?.(e.pointerId);
      if (!drag.mouse) {
        const [x, y] = local(e);
        aim(x, y);
      }
    };
    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const wasTap = drag.mouse ? drag.moved < 6 : drag.moved < 10;
      drag = null;
      // A click (or a tap without dragging) swaps the kernel.
      if (wasTap) next();
    };
    const onKey = (e) => {
      const step = e.shiftKey ? 16 : 5;
      const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[e.key]) {
        e.preventDefault();
        aim(target.x + moves[e.key][0], target.y + moves[e.key][1]);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        next();
      }
    };

    api.current.redraw = () => {
      updateMath(true);
      draw();
    };

    img.onload = () => {
      sctx.drawImage(img, 0, 0, S, S);
      src = sctx.getImageData(0, 0, S, S);
      srcLum = new Float32Array(S * S);
      for (let n = 0; n < S * S; n++) {
        srcLum[n] = lum(src.data[n * 4], src.data[n * 4 + 1], src.data[n * 4 + 2]);
      }
      ready = true;
      updateMath(true);
      draw();
    };
    img.src = portrait.src;

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const kernel = KERNELS[ki];
  const allSeen = seen.size === KERNELS.length;

  return (
    <figure className="conv">
      <canvas
        ref={canvasRef}
        className="conv-canvas"
        style={{ width: S, height: S }}
        tabIndex={0}
        role="img"
        aria-label={`Portrait of Rayane Tayache under a magnifying lens that applies the ${kernel.id} kernel. Arrow keys move the lens, Enter changes the kernel.`}
      />

      <div className="conv-math" aria-hidden="true">
        <span className="mat">
          {Array.from({ length: 9 }, (_, n) => (
            <span
              key={n}
              ref={(el) => {
                patchRef.current[n] = el;
              }}
            >
              &nbsp;
            </span>
          ))}
        </span>
        <span className="op">&lowast;</span>
        <span className="mat-wrap">
          {kernel.div ? <span className="div">1&#8260;{kernel.div}</span> : null}
          <span className="mat is-kernel">
            {kernel.k.map((v, n) => (
              <span key={n}>{fmt(v)}</span>
            ))}
          </span>
        </span>
        <span className="op">=</span>
        <span className="out">
          <span ref={swatchRef} className="swatch" />
          <span ref={outRef} />
        </span>
      </div>

      <p className="conv-kernels">
        {KERNELS.map((k, i) => (
          <span key={k.id}>
            {i ? " · " : ""}
            <button type="button" className="linklike" aria-pressed={i === ki} onClick={() => choose(i)}>
              {k.id}
            </button>
          </span>
        ))}
      </p>

      <figcaption>
        <strong>Fig. 1.</strong> The author under a 3&times;3 convolution (luminance shown).{" "}
        {touch ? "Drag the lens; tap to change kernel." : "Move the lens; click to change kernel."}{" "}
        <span aria-live="polite">
          {kernel.quip}
          {allSeen ? " All five kernels inspected: you are now qualified to be Reviewer 2." : ""}
        </span>
      </figcaption>
    </figure>
  );
}

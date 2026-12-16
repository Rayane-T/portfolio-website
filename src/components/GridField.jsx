import { useEffect, useRef } from "react";

const COLS = 12;
const pad = (n, w = 2) => String(n).padStart(w, "0");

/*
 * The page grid, made visible. The column under the cursor warms up and a
 * small coordinate readout tracks position in grid units.
 */
export default function GridField() {
  const colsRef = useRef(null);
  const readoutRef = useRef(null);

  useEffect(() => {
    const cols = Array.from(colsRef.current.children);
    const readout = readoutRef.current;
    let hot = -1;
    let frame = 0;
    let px = 0;
    let py = 0;

    const update = () => {
      frame = 0;
      let idx = -1;
      for (let i = 0; i < cols.length; i += 1) {
        const r = cols[i].getBoundingClientRect();
        if (r.width && px >= r.left && px <= r.right) {
          idx = i;
          break;
        }
      }
      if (idx !== hot) {
        if (hot >= 0) cols[hot].classList.remove("is-hot");
        if (idx >= 0) cols[idx].classList.add("is-hot");
        hot = idx;
      }
      const doc = document.documentElement;
      const depth = (window.scrollY + py) / Math.max(1, doc.scrollHeight);
      readout.textContent = `COL ${idx >= 0 ? pad(idx + 1) : "--"}  ·  X ${pad(Math.round(px), 4)}  ·  Y ${depth.toFixed(3)}`;
    };

    const onMove = (e) => {
      px = e.clientX;
      py = e.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onLeave = () => {
      if (hot >= 0) cols[hot].classList.remove("is-hot");
      hot = -1;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <>
      <div className="grid-field" aria-hidden="true">
        <div className="grid-field__cols wrap" ref={colsRef}>
          {Array.from({ length: COLS }, (_, i) => (
            <span key={i} className="grid-field__col" />
          ))}
        </div>
      </div>
      <div className="readout mono" ref={readoutRef} aria-hidden="true">
        COL --  ·  X 0000  ·  Y 0.000
      </div>
    </>
  );
}

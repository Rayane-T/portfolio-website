import { useCallback, useEffect, useRef, useState } from "react";

// The name is set as ordinary text. Switching gravity on swaps each letter for a
// rigid body (Matter.js, loaded only on demand) that falls to the bottom of the
// window, tumbles and piles up. The cursor shoves letters around, a press drags
// one, and switching gravity off flies every letter back to its place.

const STEP = 1000 / 120; // fixed physics step, ms
const CURSOR_RADIUS = 8;
const CURSOR_MAX_STEP = 12; // px per physics step, so a fast flick cannot tunnel through a letter
const WALL = 200;

export default function GravityName({ text }) {
  const titleRef = useRef(null);
  const simRef = useRef(null);
  const [state, setState] = useState("off"); // off | on | returning

  const start = useCallback(async () => {
    const Matter = (await import("matter-js")).default;
    const { Engine, Bodies, Body, Composite, Constraint } = Matter;
    const title = titleRef.current;
    if (!title) return;

    const W = () => window.innerWidth;
    const H = () => window.innerHeight;

    const engine = Engine.create({ gravity: { x: 0, y: 1, scale: 0.0012 } });
    const world = engine.world;

    const walls = {
      floor: Bodies.rectangle(W() / 2, H() + WALL / 2, W() * 3, WALL, { isStatic: true }),
      left: Bodies.rectangle(-WALL / 2, 0, WALL, H() * 6, { isStatic: true }),
      right: Bodies.rectangle(W() + WALL / 2, 0, WALL, H() * 6, { isStatic: true }),
    };
    Composite.add(world, Object.values(walls));

    const cursor = Bodies.circle(-500, -500, CURSOR_RADIUS, { isStatic: true });
    Composite.add(world, cursor);

    const layer = document.createElement("div");
    layer.className = "gravity-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);

    const style = getComputedStyle(title);
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = style.font;
    const spans = [...title.querySelectorAll(".ch")];
    const letters = spans.map((span, i) => {
      const r = span.getBoundingClientRect();
      const el = document.createElement("span");
      el.className = "falling";
      el.textContent = span.textContent;
      el.style.font = style.font;
      el.style.lineHeight = `${r.height}px`;
      el.style.width = `${r.width}px`;
      el.style.height = `${r.height}px`;
      el.dataset.i = String(i);
      layer.appendChild(el);

      // The collision box is the glyph's ink, not its line box, so letters
      // stack snugly and a "y" rests on its tail.
      const m = ctx.measureText(span.textContent);
      const baseline = (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
      const inkW = Math.max(m.actualBoundingBoxLeft + m.actualBoundingBoxRight, 6);
      const inkH = Math.max(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, 6);
      const ox = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
      const oy = baseline + (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2;
      el.style.transformOrigin = `${ox}px ${oy}px`;

      const body = Bodies.rectangle(r.left + ox, r.top + oy, inkW + 2, inkH + 2, {
        chamfer: { radius: 2 },
        restitution: 0.25,
        friction: 0.6,
        frictionAir: 0.012,
        density: 0.002,
      });
      return { el, span, body, ox, oy, added: false };
    });
    letters.forEach((l) => (l.el.style.transform = place(l)));
    title.classList.add("emptied");

    // Release letters one after another, each with a small random wobble.
    const t0 = performance.now();
    const order = letters.map((_, i) => i).sort(() => Math.random() - 0.5);

    let pointer = null; // { x, y } in viewport coords, mouse only
    let drag = null; // { constraint, id, el }
    let acc = 0;
    let last = performance.now();
    let raf = 0;

    const onMove = (e) => {
      if (drag && e.pointerId === drag.id) {
        drag.constraint.pointA = { x: e.clientX, y: e.clientY };
        return;
      }
      // Resting on a letter means "about to grab it", so the shove disc steps aside.
      if (e.pointerType === "mouse")
        pointer = { x: e.clientX, y: e.clientY, over: !!e.target.closest?.(".falling") };
    };
    const onLeave = () => (pointer = null);
    const onDown = (e) => {
      const el = e.target.closest?.(".falling");
      if (!el) return;
      const l = letters[Number(el.dataset.i)];
      if (!l.added) return;
      e.preventDefault();
      const p = { x: e.clientX, y: e.clientY };
      const constraint = Constraint.create({
        pointA: p,
        bodyB: l.body,
        pointB: { x: p.x - l.body.position.x, y: p.y - l.body.position.y },
        stiffness: 0.08,
        damping: 0.08,
        length: 0,
      });
      Composite.add(world, constraint);
      drag = { constraint, id: e.pointerId, el };
      el.classList.add("held");
      el.setPointerCapture?.(e.pointerId);
    };
    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      Composite.remove(world, drag.constraint);
      drag.el.classList.remove("held");
      drag = null;
    };
    const onResize = () => {
      Body.setPosition(walls.floor, { x: W() / 2, y: H() + WALL / 2 });
      Body.setPosition(walls.right, { x: W() + WALL / 2, y: 0 });
      letters.forEach(({ body }) => {
        const x = Math.min(Math.max(body.position.x, 20), W() - 20);
        const y = Math.min(body.position.y, H() - 20);
        if (x !== body.position.x || y !== body.position.y) Body.setPosition(body, { x, y });
      });
    };

    window.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onLeave);
    layer.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("resize", onResize);

    const frame = (now) => {
      const elapsed = now - t0;
      order.forEach((idx, k) => {
        const l = letters[idx];
        if (!l.added && elapsed > k * 45) {
          Composite.add(world, l.body);
          Body.setVelocity(l.body, { x: (Math.random() - 0.5) * 2, y: -Math.random() * 1.5 });
          Body.setAngularVelocity(l.body, (Math.random() - 0.5) * 0.12);
          l.added = true;
        }
      });

      acc += Math.min(now - last, 50);
      last = now;
      let steps = 0;
      while (acc >= STEP && steps < 8) {
        // The cursor is an immovable disc whose velocity is the mouse's,
        // so letters get pushed by how fast it moves, not just where it is.
        const prev = cursor.position;
        let next = { x: -500, y: -500 };
        let v = { x: 0, y: 0 };
        if (pointer && !drag && !pointer.over) {
          const dx = pointer.x - prev.x;
          const dy = pointer.y - prev.y;
          const d = Math.hypot(dx, dy);
          if (d > 150) {
            next = { x: pointer.x, y: pointer.y };
          } else {
            const k = d > CURSOR_MAX_STEP ? CURSOR_MAX_STEP / d : 1;
            v = { x: dx * k, y: dy * k };
            next = { x: prev.x + v.x, y: prev.y + v.y };
          }
        }
        Body.setPosition(cursor, next);
        Body.setVelocity(cursor, v);
        Engine.update(engine, STEP);
        acc -= STEP;
        steps++;
      }
      if (steps === 8) acc = 0;

      letters.forEach((l) => (l.el.style.transform = place(l)));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    simRef.current = {
      // Fly every letter back to its slot in the heading, then hand back the text.
      putBack(done) {
        cancelAnimationFrame(raf);
        if (drag) onUp({ pointerId: drag.id });
        layer.classList.add("returning");
        const from = letters.map(({ body }) => ({
          x: body.position.x,
          y: body.position.y,
          a: wrap(body.angle),
        }));
        const to = letters.map(({ span, ox, oy }) => {
          const r = span.getBoundingClientRect();
          return { x: r.left + ox, y: r.top + oy };
        });
        const dur = 700;
        const gap = 28;
        const s0 = performance.now();
        const tween = (now) => {
          let finished = true;
          letters.forEach((l, i) => {
            const t = Math.min(Math.max((now - s0 - i * gap) / dur, 0), 1);
            if (t < 1) finished = false;
            const e = easeOutBack(t);
            const x = from[i].x + (to[i].x - from[i].x) * e;
            const y = from[i].y + (to[i].y - from[i].y) * e;
            const a = from[i].a * (1 - easeOutCubic(t));
            l.el.style.transform = placeAt(l, x, y, a);
          });
          if (!finished) {
            raf = requestAnimationFrame(tween);
            return;
          }
          cleanup();
          done();
        };
        raf = requestAnimationFrame(tween);
      },
      destroy() {
        cancelAnimationFrame(raf);
        cleanup();
      },
    };

    function cleanup() {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      layer.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("resize", onResize);
      Composite.clear(world, false);
      Engine.clear(engine);
      layer.remove();
      title.classList.remove("emptied");
    }
  }, []);

  useEffect(() => () => simRef.current?.destroy(), []);

  const toggle = async () => {
    if (state === "off") {
      setState("on");
      await start();
    } else if (state === "on" && simRef.current) {
      setState("returning");
      simRef.current.putBack(() => {
        simRef.current = null;
        setState("off");
      });
    }
  };

  const on = state !== "off";

  return (
    <div className="gname">
      <h1 ref={titleRef} aria-label={text}>
        {[...text].map((c, i) =>
          c === " " ? (
            <span key={i} className="sp" aria-hidden="true">
              {" "}
            </span>
          ) : (
            <span key={i} className="ch" aria-hidden="true">
              {c}
            </span>
          )
        )}
      </h1>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        className="gswitch"
        onClick={toggle}
        disabled={state === "returning"}
        title={on ? "Turn gravity off and put the letters back" : "Turn on gravity"}
      >
        <span className="track" aria-hidden="true">
          <span className="knob" />
        </span>
        <span className="g-label">
          gravity <span className="g-val">g = {on ? "9.81 m/s²" : "0"}</span>
        </span>
      </button>
      {state === "on" && (
        <button type="button" className="putback" onClick={toggle}>
          ↺ Put my name back
        </button>
      )}
    </div>
  );
}

function place(l) {
  return placeAt(l, l.body.position.x, l.body.position.y, l.body.angle);
}

function placeAt(l, x, y, a) {
  return `translate3d(${x - l.ox}px, ${y - l.oy}px, 0) rotate(${a}rad)`;
}

function wrap(a) {
  const t = Math.PI * 2;
  return ((((a + Math.PI) % t) + t) % t) - Math.PI;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

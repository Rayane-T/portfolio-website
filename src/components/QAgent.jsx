import { useEffect, useRef, useState } from "react";

// A small gridworld with one tabular Q-learning agent.
// The visitor clicks a cell to put the +1 reward there; the agent starts clueless
// (epsilon-greedy over an all-zero Q table) and gets better episode by episode.
// Each real step is followed by a few imagined ones drawn from a remembered model of
// the world (Dyna-Q, Sutton & Barto ch. 8), which makes the learning visible in seconds.
// When the reward moves, the model is out of date, so the agent first goes and checks
// the old spot, which is both correct behaviour and quite funny.

const ROWS = 5;
const ALPHA = 0.5;
const GAMMA = 0.9;
const STEP_COST = -0.01;
const BUMP_COST = -0.03;
const MAX_STEPS = 120;
const PLANNING = 25;
const MAX_CELL = 42;
const ACTIONS = [
  [0, -1], // up
  [1, 0], // right
  [0, 1], // down
  [-1, 0], // left
];

const LAYOUTS = {
  wide: {
    cols: 12,
    walls: [[3, 0], [3, 1], [3, 2], [7, 2], [7, 3], [7, 4], [10, 1], [10, 2]],
    start: [0, 4],
    goal: [11, 0],
  },
  narrow: {
    cols: 8,
    walls: [[2, 0], [2, 1], [2, 2], [5, 2], [5, 3], [5, 4]],
    start: [0, 4],
    goal: [7, 0],
  },
};

function makeWorld(layout) {
  const { cols, walls, start, goal } = LAYOUTS[layout];
  const wall = new Uint8Array(cols * ROWS);
  walls.forEach(([x, y]) => (wall[y * cols + x] = 1));
  return {
    cols,
    rows: ROWS,
    wall,
    start: start[1] * cols + start[0],
    goal: goal[1] * cols + goal[0],
    q: new Float32Array(cols * ROWS * 4),
    model: new Map(), // (s * 4 + a) -> [r, n, done]
    seen: [],
  };
}

function move(w, s, a) {
  const x = (s % w.cols) + ACTIONS[a][0];
  const y = Math.floor(s / w.cols) + ACTIONS[a][1];
  if (x < 0 || y < 0 || x >= w.cols || y >= w.rows) return s;
  const n = y * w.cols + x;
  return w.wall[n] ? s : n;
}

function maxQ(w, s) {
  const o = s * 4;
  return Math.max(w.q[o], w.q[o + 1], w.q[o + 2], w.q[o + 3]);
}

function greedy(w, s) {
  const o = s * 4;
  const m = maxQ(w, s);
  const best = [];
  for (let a = 0; a < 4; a++) if (w.q[o + a] >= m - 1e-9) best.push(a);
  return best[Math.floor(Math.random() * best.length)];
}

function choose(w, s, eps) {
  return Math.random() < eps ? Math.floor(Math.random() * 4) : greedy(w, s);
}

function update(w, s, a, r, n, done) {
  const target = done ? r : r + GAMMA * maxQ(w, n);
  w.q[s * 4 + a] += ALPHA * (target - w.q[s * 4 + a]);
}

function shortestPath(w) {
  const dist = new Int16Array(w.cols * w.rows).fill(-1);
  dist[w.start] = 0;
  const queue = [w.start];
  while (queue.length) {
    const s = queue.shift();
    if (s === w.goal) return dist[s];
    for (let a = 0; a < 4; a++) {
      const n = move(w, s, a);
      if (dist[n] < 0) {
        dist[n] = dist[s] + 1;
        queue.push(n);
      }
    }
  }
  return -1;
}

function epsilonFor(episodesSinceMove) {
  return Math.max(0.03, 0.5 * Math.pow(0.72, episodesSinceMove));
}

// learn from one real transition, then from PLANNING remembered ones
function learn(w, s, a, r, n, done) {
  update(w, s, a, r, n, done);
  const key = s * 4 + a;
  if (!w.model.has(key)) w.seen.push(key);
  w.model.set(key, [r, n, done]);
  for (let i = 0; i < PLANNING; i++) {
    const k = w.seen[Math.floor(Math.random() * w.seen.length)];
    const [pr, pn, pd] = w.model.get(k);
    update(w, k >> 2, k & 3, pr, pn, pd);
  }
}

// one whole episode with no animation (used for reduced motion)
function runEpisode(w, eps) {
  let s = w.start;
  for (let t = 0; t < MAX_STEPS; t++) {
    const a = choose(w, s, eps);
    const n = move(w, s, a);
    const done = n === w.goal;
    const r = done ? 1 : n === s ? BUMP_COST : STEP_COST;
    learn(w, s, a, r, n, done);
    s = n;
    if (done) break;
  }
}

function remarkFor(ev) {
  switch (ev.kind) {
    case "first":
      return "The agent knows nothing yet and is behaving accordingly.";
    case "timeout":
      return `Gave up after ${MAX_STEPS} steps without finding the reward. Morale was not measured.`;
    case "moved":
      return "Reward moved. The agent’s beliefs are now out of date, so it will check the old spot first.";
    case "wall":
      return "That cell is a wall. A reward there would be unreachable, which is a different paper.";
    case "start":
      return "That is where the agent starts. Rewarding it for existing would be too generous.";
    case "converged":
      return "Converged. Click any cell to move the reward and undo all of this.";
    case "optimal":
      return `${ev.steps} steps, which is optimal. One thing has been learned well.`;
    case "found":
      return ev.steps > 2 * ev.best
        ? `Found it in ${ev.steps} steps (shortest possible: ${ev.best}). A start.`
        : `${ev.steps} steps (shortest possible: ${ev.best}). Improving, if not elegantly.`;
    case "instant":
      return "Reduced motion is on, so 200 episodes were run instantly. Click a cell to move the reward.";
    default:
      return "";
  }
}

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name) => cs.getPropertyValue(name).trim();
  return {
    bg: v("--bg"),
    text: v("--text"),
    muted: v("--muted"),
    rule: v("--rule"),
    wall: v("--wall"),
    accent: v("--accent"),
  };
}

export default function QAgent() {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [stats, setStats] = useState({ episode: 1, eps: epsilonFor(0), last: null, best: null });
  const [remark, setRemark] = useState(remarkFor({ kind: "first" }));

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let colors = readColors();
    let w = makeWorld(wrap.clientWidth >= 560 ? "wide" : "narrow");
    let cell = 0;
    let dpr = 1;

    // learning state
    let s = w.start;
    let steps = 0;
    let episode = 1;
    let sinceMove = 0;
    let streak = 0;
    let best = shortestPath(w);

    // animation state
    let from = s;
    let to = s;
    let bump = null; // action index when walking into a wall
    let tStart = 0;
    let tDur = 1;
    let pause = 0; // ms to wait before the next step
    let party = 0; // timestamp of the last reward
    let puzzled = 0; // timestamp of the last timeout
    let hover = -1;
    let floatAt = [0, 0]; // where the last "+1" or "?" pops up
    let visible = true;
    let raf = 0;
    let last = performance.now();

    const publish = (ev) => {
      setStats({ episode, eps: epsilonFor(sinceMove), last: ev.steps ?? null, best });
      setRemark(remarkFor(ev));
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = wrap.clientWidth;
      cell = Math.min(MAX_CELL, width / w.cols);
      canvas.style.width = `${cell * w.cols}px`;
      canvas.style.height = `${cell * w.rows}px`;
      canvas.width = Math.round(cell * w.cols * dpr);
      canvas.height = Math.round(cell * w.rows * dpr);
      draw(performance.now());
    };

    const endEpisode = (ev) => {
      episode += 1;
      sinceMove += 1;
      s = w.start;
      steps = 0;
      publish(ev);
    };

    const step = (now) => {
      const eps = epsilonFor(sinceMove);
      const a = choose(w, s, eps);
      const n = move(w, s, a);
      const done = n === w.goal;
      const r = done ? 1 : n === s ? BUMP_COST : STEP_COST;
      learn(w, s, a, r, n, done);
      steps += 1;

      from = s;
      to = n;
      bump = n === s ? a : null;
      tStart = now;
      // later in a long episode, walk faster so nobody waits forever
      tDur = steps > 20 ? 45 : 120;
      s = n;

      if (done) {
        const optimal = steps === best;
        streak = optimal ? streak + 1 : 0;
        party = now + tDur;
        floatAt = center(n);
        pause = tDur + 650;
        const ev =
          streak >= 3
            ? { kind: "converged", steps }
            : optimal
            ? { kind: "optimal", steps }
            : { kind: "found", steps, best };
        const finished = steps;
        endEpisode({ ...ev, steps: finished });
        pendingReset = true;
      } else if (steps >= MAX_STEPS) {
        streak = 0;
        puzzled = now + tDur;
        floatAt = center(n);
        pause = tDur + 900;
        endEpisode({ kind: "timeout", steps: MAX_STEPS });
        pendingReset = true;
      } else {
        pause = tDur;
      }
    };
    let pendingReset = false;

    const placeGoal = (g) => {
      if (w.wall[g]) return publish({ kind: "wall" });
      if (g === w.start) return publish({ kind: "start" });
      if (g === w.goal) return;
      w.goal = g;
      best = shortestPath(w);
      // the agent is not told; its Q table and world model still point at the old spot
      sinceMove = 0;
      streak = 0;
      if (reduced) {
        for (let i = 0; i < 200; i++) runEpisode(w, epsilonFor(i));
        episode += 200;
        publish({ kind: "instant" });
        draw(performance.now());
        return;
      }
      // the current episode continues toward the new goal; just restart its bookkeeping
      steps = 0;
      publish({ kind: "moved" });
    };

    const cellAt = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = Math.floor((e.clientX - rect.left) / cell);
      const y = Math.floor((e.clientY - rect.top) / cell);
      if (x < 0 || y < 0 || x >= w.cols || y >= w.rows) return -1;
      return y * w.cols + x;
    };

    const onPointerMove = (e) => {
      hover = cellAt(e);
      if (reduced) draw(performance.now());
    };
    const onPointerLeave = () => {
      hover = -1;
      if (reduced) draw(performance.now());
    };
    const onClick = (e) => {
      const c = cellAt(e);
      if (c >= 0) placeGoal(c);
    };
    const onKey = (e) => {
      const dir = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key];
      if (dir === undefined) return;
      e.preventDefault();
      // move the reward one cell, hopping over walls and the start
      let g = w.goal;
      for (let i = 0; i < Math.max(w.cols, w.rows); i++) {
        const x = (g % w.cols) + ACTIONS[dir][0];
        const y = Math.floor(g / w.cols) + ACTIONS[dir][1];
        if (x < 0 || y < 0 || x >= w.cols || y >= w.rows) return;
        g = y * w.cols + x;
        if (!w.wall[g] && g !== w.start) return placeGoal(g);
      }
    };

    // drawing ------------------------------------------------------------
    const center = (c) => [((c % w.cols) + 0.5) * cell, (Math.floor(c / w.cols) + 0.5) * cell];

    function draw(now) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cell * w.cols, cell * w.rows);

      // learned values and greedy ticks
      for (let c = 0; c < w.cols * w.rows; c++) {
        const x = (c % w.cols) * cell;
        const y = Math.floor(c / w.cols) * cell;
        if (w.wall[c]) {
          ctx.fillStyle = colors.wall;
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
          continue;
        }
        const v = maxQ(w, c);
        if (v > 0.005 && c !== w.goal) {
          ctx.globalAlpha = Math.min(1, v) * 0.32;
          ctx.fillStyle = colors.accent;
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
          ctx.globalAlpha = Math.min(0.55, 0.15 + v * 0.5);
          const a = greedy(w, c);
          const [cx, cy] = center(c);
          const [dx, dy] = ACTIONS[a];
          const len = cell * 0.16;
          ctx.strokeStyle = colors.text;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(cx - dx * len, cy - dy * len);
          ctx.lineTo(cx + dx * len, cy + dy * len);
          // little arrow head
          ctx.lineTo(cx + dx * len - (dx + dy) * len * 0.45, cy + dy * len - (dy - dx) * len * 0.45);
          ctx.moveTo(cx + dx * len, cy + dy * len);
          ctx.lineTo(cx + dx * len - (dx - dy) * len * 0.45, cy + dy * len - (dy + dx) * len * 0.45);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // grid lines
      ctx.strokeStyle = colors.rule;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= w.cols; i++) {
        const x = Math.round(i * cell) + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, w.rows * cell);
      }
      for (let j = 0; j <= w.rows; j++) {
        const y = Math.min(Math.round(j * cell) + 0.5, w.rows * cell - 0.5);
        ctx.moveTo(0, y);
        ctx.lineTo(w.cols * cell, y);
      }
      ctx.stroke();

      // hovered cell
      if (hover >= 0 && !w.wall[hover] && hover !== w.start) {
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect((hover % w.cols) * cell + 3, Math.floor(hover / w.cols) * cell + 3, cell - 6, cell - 6);
        ctx.setLineDash([]);
      }

      // start marker
      {
        const [sx, sy] = center(w.start);
        ctx.fillStyle = colors.muted;
        ctx.font = `italic ${Math.max(10, cell * 0.22)}px "Source Serif 4", Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("start", sx, sy + cell * 0.36);
      }

      // reward
      {
        const [gx, gy] = center(w.goal);
        ctx.fillStyle = colors.accent;
        ctx.font = `600 ${Math.max(12, cell * 0.34)}px "Source Serif 4", Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("+1", gx, gy + 1);
      }

      // the agent
      const p = Math.min(1, Math.max(0, (now - tStart) / tDur));
      const ease = p * (2 - p);
      let [ax, ay] = center(from);
      const [bx, by] = center(to);
      ax += (bx - ax) * ease;
      ay += (by - ay) * ease;
      let sqx = 1;
      let sqy = 1;
      let look = [0, 0];
      if (bump !== null) {
        const k = Math.sin(Math.PI * p);
        const [dx, dy] = ACTIONS[bump];
        ax += dx * cell * 0.2 * k;
        ay += dy * cell * 0.2 * k;
        // squash against the wall
        sqx = 1 - Math.abs(dx) * 0.25 * k + Math.abs(dy) * 0.12 * k;
        sqy = 1 - Math.abs(dy) * 0.25 * k + Math.abs(dx) * 0.12 * k;
        look = [dx, dy];
      } else if (from !== to) {
        look = [Math.sign(bx - center(from)[0]), Math.sign(by - center(from)[1])];
      }
      const since = now - party;
      if (party && since > 0 && since < 650) {
        ay -= Math.sin((since / 650) * Math.PI * 2) ** 2 * cell * 0.22;
      }
      const r = cell * 0.27;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.scale(sqx, sqy);
      ctx.fillStyle = colors.text;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      // eyes
      const er = r * 0.3;
      const happy = party && since > 0 && since < 650;
      for (const side of [-1, 1]) {
        const ex = side * r * 0.38 + look[0] * r * 0.12;
        const ey = -r * 0.12 + look[1] * r * 0.12;
        if (happy) {
          ctx.strokeStyle = colors.bg;
          ctx.lineWidth = Math.max(1.2, r * 0.13);
          ctx.beginPath();
          ctx.arc(ex, ey + er * 0.3, er * 0.75, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
          continue;
        }
        ctx.fillStyle = colors.bg;
        ctx.beginPath();
        ctx.arc(ex, ey, er, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colors.text;
        ctx.beginPath();
        ctx.arc(ex + look[0] * er * 0.4, ey + look[1] * er * 0.4, er * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // floating "+1" or "?"
      const floatText = (text, t0, color) => {
        const d = now - t0;
        if (!t0 || d < 0 || d > 900) return;
        ctx.globalAlpha = 1 - d / 900;
        ctx.fillStyle = color;
        ctx.font = `600 ${Math.max(11, cell * 0.28)}px "Source Serif 4", Georgia, serif`;
        ctx.textAlign = "center";
        ctx.fillText(text, floatAt[0], floatAt[1] - r - 6 - (d / 900) * cell * 0.4);
        ctx.globalAlpha = 1;
      };
      floatText("+1", party, colors.accent);
      floatText("?", puzzled, colors.muted);
    }

    // loop ---------------------------------------------------------------
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = now - last;
      last = now;
      if (!visible || document.hidden) return;
      pause -= Math.min(dt, 100);
      if (pause <= 0) {
        if (pendingReset) {
          // teleport back to the start between episodes
          pendingReset = false;
          from = to = w.start;
          bump = null;
          pause = 220;
        } else {
          step(now);
        }
      }
      draw(now);
    };

    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(canvas);
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = () => {
      colors = readColors();
      draw(performance.now());
    };
    scheme.addEventListener("change", onScheme);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("click", onClick);
    canvas.addEventListener("keydown", onKey);

    if (reduced) {
      for (let i = 0; i < 200; i++) runEpisode(w, epsilonFor(i));
      episode = 201;
      sinceMove = 200;
      resize();
      publish({ kind: "instant" });
    } else {
      resize();
      pause = 700;
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      scheme.removeEventListener("change", onScheme);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("click", onClick);
      canvas.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <figure className="rl-figure">
      <div ref={wrapRef} className="rl-grid">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label="A small grid world. A round agent is learning, by trial and error, to walk from the start cell to a +1 reward. Click a cell, or use the arrow keys, to move the reward."
        />
      </div>
      <figcaption>
        <span className="rl-stats">
          Episode {stats.episode} &middot; &epsilon; = {stats.eps.toFixed(2)}
          {stats.last !== null ? <> &middot; last run {stats.last} steps</> : null}
        </span>
        <span className="rl-remark">{remark}</span>
        <span className="rl-legend">
          <strong>Figure 1.</strong> Tabular Q-learning (&alpha; = {ALPHA}, &gamma; = {GAMMA},
          &epsilon;-greedy) with Dyna-style planning in a small grid world. Shading is the learned value of each cell
          and the ticks are the current best guess of where to go. Click any cell to move the
          reward.
        </span>
      </figcaption>
    </figure>
  );
}

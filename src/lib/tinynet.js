// A 1-H-1 network with tanh hidden units, trained full-batch with Adam.
// f(x) = c + sum_i w_i * tanh(a_i * x + b_i)
// Small enough to train live in the browser at a few hundred steps per second.

function randn() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function createNet(hidden) {
  const n = hidden;
  const p = new Float64Array(3 * n + 1); // [a..., b..., w..., c]
  for (let i = 0; i < n; i++) {
    const a = (Math.random() < 0.5 ? -1 : 1) * (1.5 + 3 * Math.random());
    const centre = -1 + 2 * Math.random(); // where this unit bends
    p[i] = a;
    p[n + i] = -a * centre;
    p[2 * n + i] = 0.1 * randn();
  }
  p[3 * n] = 0;
  return {
    n,
    p,
    m: new Float64Array(p.length),
    v: new Float64Array(p.length),
    g: new Float64Array(p.length),
    t: 0,
  };
}

export function predict(net, x) {
  const { n, p } = net;
  let y = p[3 * n];
  for (let i = 0; i < n; i++) y += p[2 * n + i] * Math.tanh(p[i] * x + p[n + i]);
  return y;
}

// x where unit i crosses zero, i.e. where it "bends"
export function bendAt(net, i) {
  const a = net.p[i];
  return Math.abs(a) < 1e-6 ? NaN : -net.p[net.n + i] / a;
}

export function weightOf(net, i) {
  return net.p[2 * net.n + i];
}

// one full-batch Adam step on mean squared error; returns the loss before the step
export function step(net, xs, ys, lr = 0.02) {
  const { n, p, g, m, v } = net;
  const N = xs.length;
  g.fill(0);
  let loss = 0;
  const h = new Float64Array(n);
  for (let k = 0; k < N; k++) {
    const x = xs[k];
    let y = p[3 * n];
    for (let i = 0; i < n; i++) {
      h[i] = Math.tanh(p[i] * x + p[n + i]);
      y += p[2 * n + i] * h[i];
    }
    const e = y - ys[k];
    loss += e * e;
    const d = (2 * e) / N;
    g[3 * n] += d;
    for (let i = 0; i < n; i++) {
      const dz = d * p[2 * n + i] * (1 - h[i] * h[i]);
      g[i] += dz * x;
      g[n + i] += dz;
      g[2 * n + i] += d * h[i];
    }
  }
  net.t += 1;
  const b1 = 0.9;
  const b2 = 0.999;
  const c1 = 1 - Math.pow(b1, net.t);
  const c2 = 1 - Math.pow(b2, net.t);
  for (let j = 0; j < p.length; j++) {
    m[j] = b1 * m[j] + (1 - b1) * g[j];
    v[j] = b2 * v[j] + (1 - b2) * g[j] * g[j];
    p[j] -= (lr * (m[j] / c1)) / (Math.sqrt(v[j] / c2) + 1e-8);
  }
  return loss / N;
}

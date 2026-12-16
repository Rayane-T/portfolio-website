// A small 2-D longitudinal glider model for a paper airplane.
//
// State lives in screen pixels (x right, y down), but the aerodynamics run in
// SI units in a "flight frame": X points the way the plane was thrown
// (dir = +1 right, -1 left), Y points up. theta is the pitch angle of the
// nose in that frame, so a loop is theta going once around 2π.

export const PX_PER_M = 120;

const G = 9.81; // m/s²
const RHO = 1.2; // air density, kg/m³
const MASS = 0.005; // an A4 sheet is about 5 g
const AREA = 0.02; // wing area, m²
const LIFT_SLOPE = 3.6; // per radian, low aspect-ratio wing
const ALPHA_STALL = 0.3; // ~17°
const ALPHA_TRIM = 0.14; // angle of attack the plane settles at
const CD0 = 0.06;
const K_INDUCED = 0.1;
const K_PITCH = 26; // weathercock stiffness (1/m²)
const K_PITCH_DAMP = 4.2; // aerodynamic pitch damping (1/m)

export const MAX_THROW = 11; // m/s, anything faster is clamped

const wrap = (a) => {
  a = (a + Math.PI) % (2 * Math.PI);
  if (a < 0) a += 2 * Math.PI;
  return a - Math.PI;
};

export function coefficients(alpha) {
  const s = 1 / (1 + Math.exp(-(Math.abs(alpha) - ALPHA_STALL) / 0.035));
  const linear = LIFT_SLOPE * alpha;
  const plate = 1.05 * Math.sin(2 * alpha); // flat plate once stalled
  const cl = (1 - s) * linear + s * plate;
  const sa = Math.sin(alpha);
  const cd = CD0 + K_INDUCED * (1 - s) * linear * linear + 1.35 * sa * sa;
  return { cl, cd, stalled: s > 0.5 };
}

// Start a flight from a screen-space throw velocity (px/s).
export function launch(plane, vxPx, vyPx) {
  let U = vxPx / PX_PER_M;
  let V = -vyPx / PX_PER_M;
  const speed = Math.hypot(U, V);
  if (speed > MAX_THROW) {
    U *= MAX_THROW / speed;
    V *= MAX_THROW / speed;
  }
  if (Math.abs(U) > 0.15) plane.dir = U >= 0 ? 1 : -1;
  plane.vx = U * PX_PER_M;
  plane.vy = -V * PX_PER_M;
  const fu = plane.dir * U;
  // Point the nose along the throw, at trim angle of attack.
  plane.theta = speed > 0.3 ? Math.atan2(V, fu) + ALPHA_TRIM : plane.theta;
  plane.omega = 0;
}

// Advance the flight by dt seconds. Returns { stalled }.
export function step(plane, dt) {
  const U = (plane.dir * plane.vx) / PX_PER_M;
  const V = -plane.vy / PX_PER_M;
  const speed = Math.hypot(U, V);

  let ax = 0;
  let ay = -G;
  let stalled = false;

  if (speed > 1e-4) {
    const gamma = Math.atan2(V, U);
    const alpha = wrap(plane.theta - gamma);
    const c = coefficients(alpha);
    stalled = c.stalled;
    const q = 0.5 * RHO * speed * speed * AREA;
    const lift = (q * c.cl) / MASS;
    const drag = (q * c.cd) / MASS;
    const ux = U / speed;
    const uy = V / speed;
    // lift is perpendicular to the airflow, drag opposes it
    ax += lift * -uy - drag * ux;
    ay += lift * ux - drag * uy;

    // Tail fins turn the nose back toward the trim angle of attack.
    const domega =
      -K_PITCH * speed * speed * Math.sin(alpha - ALPHA_TRIM) -
      K_PITCH_DAMP * speed * plane.omega -
      0.6 * plane.omega;
    plane.omega += domega * dt;
  } else {
    plane.omega *= 0.98;
  }

  plane.theta += plane.omega * dt;

  // back to screen space
  plane.vx += plane.dir * ax * PX_PER_M * dt;
  plane.vy += -ay * PX_PER_M * dt;
  plane.x += plane.vx * dt;
  plane.y += plane.vy * dt;
  return { stalled };
}

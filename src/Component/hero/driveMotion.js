// Car motion for the gate entry. u = 0 (off screen) to 1 (stopped at the gate).
// The REAR axle follows the path, so the nose swings in like a real car.

const DEPTH = 0.5; // screen y is foreshortened: 1px of y = 2px of ground
const WHEELBASE = 140; // 1.46 car units * 96
const AXLE = 70; // car centre to rear axle
const WHEEL_R = 17.8;

const bez = (a, b, c, d, t) => {
  const m = 1 - t;
  return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d;
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Path of the rear axle: straight road, then one smooth left turn
const pts = [];
for (let i = 0; i <= 120; i++) pts.push([-210 + (810 * i) / 120, 768]);
for (let i = 1; i <= 160; i++) {
  const t = i / 160;
  pts.push([bez(600, 850, 1016, 1016, t), bez(768, 768, 745, 668.5, t)]);
}
const dist = [0];
for (let i = 1; i < pts.length; i++) {
  dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], (pts[i][1] - pts[i - 1][1]) / DEPTH));
}
const LENGTH = dist[dist.length - 1];

// Speed: cruise, brake before the turn, roll through it, brake to a stop
const speed = (u) => 1 - 0.55 * smooth(0.3, 0.55, u) - 0.45 * smooth(0.75, 1, u);

const N = 500;
const travelled = [0];
for (let i = 1; i <= N; i++) travelled.push(travelled[i - 1] + speed((i - 0.5) / N));

function sample(s) {
  const d = clamp(s, 0, LENGTH);
  let i = 1;
  while (i < dist.length - 1 && dist[i] < d) i++;
  const t = (d - dist[i - 1]) / (dist[i] - dist[i - 1]);
  const [ax, ay] = pts[i - 1];
  const [bx, by] = pts[i];
  return [ax + (bx - ax) * t, ay + (by - ay) * t];
}

function heading(s) {
  const c = clamp(s, 6, LENGTH - 6);
  const a = sample(c - 6);
  const b = sample(c + 6);
  return Math.atan2((a[1] - b[1]) / DEPTH, b[0] - a[0]);
}

export function driveState(u) {
  const k = clamp(u) * N;
  const i = Math.min(N - 1, Math.floor(k));
  const s = ((travelled[i] + (travelled[i + 1] - travelled[i]) * (k - i)) / travelled[N]) * LENGTH;

  const [rx, ry] = sample(s);
  const h = heading(s);
  const yaw = h + (Math.PI / 2 - h) * smooth(0.9, 1, u); // finish square to the gate
  const scale = 1 - 0.12 * clamp((768 - ry) / 99.5);
  const curvature = (heading(s + 20) - heading(s - 20)) / 40;
  const steer = clamp(Math.atan(WHEELBASE * curvature), -0.55, 0.55) * (1 - smooth(0.85, 1, u));
  const v = speed(u);
  const decel = (speed(u - 0.02) - speed(u + 0.02)) / 0.04;

  return {
    x: rx + Math.cos(yaw) * AXLE * scale,
    y: ry - Math.sin(yaw) * AXLE * scale * 0.238,
    yaw,
    scale,
    steer,
    wheelSpin: s / WHEEL_R,
    roll: Math.min(0.04, v * v * Math.abs(steer) * 0.25), // leans out of the turn
    dive: Math.max(0, decel) * 0.008, // nose dips under braking
    brake: (u > 0.3 && u < 0.55) || u > 0.75 ? 1 : 0,
    indicator: u > 0.25 && u < 0.85 && Math.floor(u * 12) % 2 === 0 ? 1 : 0,
    opacity: 1,
  };
}

// Post-scan entry: car accelerates from stopped at the gate (p = 0) through the open
// barricade, down the ramp, and into the basement parking entrance (p = 1).
export function enterSocietyState(p) {
  const t = clamp(p);
  // Ease-in acceleration from stop, then steady descent into the basement
  const eased = t < 0.35 ? (t * t) / 0.35 * 0.55 : 0.1925 + (t - 0.35) * 1.2423;
  const distNorm = clamp(eased);

  const rx = 1016;
  const ry = 668.5 - 110 * distNorm;
  const rampDip = smooth(0.55, 1, distNorm) * 6;
  const yaw = Math.PI / 2;
  const scale = 0.88 - 0.38 * distNorm;
  const groundDist = (110 * distNorm) / DEPTH;

  return {
    x: rx + Math.cos(yaw) * AXLE * scale,
    y: ry - Math.sin(yaw) * AXLE * scale * 0.238 + rampDip,
    yaw,
    scale,
    steer: 0,
    wheelSpin: (LENGTH + groundDist) / WHEEL_R,
    roll: 0,
    dive: 0,
    brake: 0,
    indicator: 0,
    opacity: 1 - smooth(0.74, 0.98, t),
  };
}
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

// ---------- Motorcycle motion ----------
const BIKE_AXLE = 37.4;
const BIKE_WHEEL_R = 14.9;
const VIEW_DEPTH = 0.3; // close to the renderer's pitch, so the bike points where it travels
const MAX_LEAN = 0.3; // rad, about 17 degrees
const STAND_LEAN = 0.07; // tips onto the left foot when stopped

// Wheels spin at half rate: faster, and the discs seem to stall or run backwards
const SPIN = 0.5 / BIKE_WHEEL_R;

// Cruise, ease off a little for the turn, carry that speed, then stop briskly
const bikeSpeed = (u) =>
  (1 - 0.18 * smooth(0.28, 0.52, u)) * (1 - Math.pow(clamp((u - 0.8) / 0.2), 1.8));

const bikeTravelled = [0];
for (let i = 1; i <= N; i++) bikeTravelled.push(bikeTravelled[i - 1] + bikeSpeed((i - 0.5) / N));

function bikeDistance(u) {
  const k = clamp(u) * N;
  const i = Math.min(N - 1, Math.floor(k));
  const d = bikeTravelled[i] + (bikeTravelled[i + 1] - bikeTravelled[i]) * (k - i);
  return (d / bikeTravelled[N]) * LENGTH;
}

// Averaged over a window of road, so changes ease in instead of snapping
function around(s, back, ahead, fn) {
  let sum = 0;
  for (let j = 0; j <= 12; j++) sum += fn(s - back + ((back + ahead) * j) / 12);
  return sum / 13;
}

const curvatureAt = (s) => (heading(s + 15) - heading(s - 15)) / 30;

// Lean starts slightly before the turn, as a rider tips in
const leanCurve = (s) => around(s, 60, 120, curvatureAt);
let PEAK_CURVE = 1e-6;
for (let s = 0; s <= LENGTH; s += 10) PEAK_CURVE = Math.max(PEAK_CURVE, Math.abs(leanCurve(s)));

// Direction of travel as it appears on screen
const viewYaw = (s) => {
  const h = heading(s);
  return Math.atan2(Math.sin(h) * DEPTH, Math.cos(h) * VIEW_DEPTH);
};

export function driveBikeState(u) {
  const s = bikeDistance(u);
  const [rx, ry] = sample(s);
  const v = bikeSpeed(u);
  const aimed = around(s, 30, 30, viewYaw);
  const yaw = aimed + (Math.PI / 2 - aimed) * smooth(0.9, 1, u); // square to the gate
  const scale = 1 - 0.12 * clamp((768 - ry) / 99.5);
  const turning = leanCurve(s) / PEAK_CURVE;
  const stopping = smooth(0.9, 1, u);
  const decel = (bikeSpeed(u - 0.02) - bikeSpeed(u + 0.02)) / 0.04;

  return {
    x: rx + Math.cos(yaw) * BIKE_AXLE * scale,
    y: ry - Math.sin(yaw) * BIKE_AXLE * scale * 0.238,
    yaw,
    scale,
    steer: turning * 0.08, // bikes turn by leaning; the bars barely move
    wheelSpin: s * SPIN,
    roll: MAX_LEAN * turning * Math.min(1, v / 0.6) + STAND_LEAN * stopping,
    dive: clamp(decel * 0.006, 0, 0.025) * (1 - smooth(0.95, 1, u)), // forks settle
    brake: (u > 0.28 && u < 0.52) || u > 0.8 ? 1 : 0,
    indicator: u > 0.2 && u < 0.82 && Math.floor(u * 14) % 2 === 0 ? 1 : 0,
    footDown: smooth(0.9, 0.99, u),
    opacity: 1,
  };
}

export function enterSocietyBikeState(p) {
  const t = clamp(p);
  // Foot comes up, then a smooth roll-off that builds speed
  const go = clamp((t - 0.1) / 0.9);
  const distNorm = go < 0.4 ? (go * go) / 0.64 : (go - 0.2) / 0.8;

  const rx = 1016;
  const ry = 668.5 - 110 * distNorm;
  const rampDip = smooth(0.55, 1, distNorm) * 6;
  const yaw = Math.PI / 2;
  const scale = 0.88 - 0.38 * distNorm;
  // Small balance wobble at low speed that dies out as the bike picks up
  const wobble = Math.sin(go * 22) * 0.035 * smooth(0, 0.08, go) * (1 - smooth(0.15, 0.55, go));

  return {
    x: rx + Math.cos(yaw) * BIKE_AXLE * scale,
    y: ry - Math.sin(yaw) * BIKE_AXLE * scale * 0.238 + rampDip,
    yaw,
    scale,
    steer: wobble * 0.8,
    wheelSpin: (LENGTH + (110 * distNorm) / DEPTH) * SPIN,
    roll: STAND_LEAN * (1 - smooth(0.05, 0.2, t)) + wobble,
    dive: 0,
    brake: t < 0.1 ? 1 : 0,
    indicator: 0,
    footDown: 1 - smooth(0.08, 0.24, t),
    opacity: 1 - smooth(0.74, 0.98, t),
  };
}

// Post-handover service bike exit: U-turn at the gate, then turn left (rider's left) onto the road heading right
const exitPts = [];
for (let i = 0; i <= 80; i++) {
  const t = i / 80;
  exitPts.push([bez(1016, 1016, 976, 976, t), bez(668.5, 646, 646, 706, t)]);
}
for (let i = 1; i <= 80; i++) {
  const t = i / 80;
  exitPts.push([bez(976, 976, 1040, 1120, t), bez(706, 755, 755, 755, t)]);
}
for (let i = 1; i <= 120; i++) {
  exitPts.push([1120 + (530 * i) / 120, 755]);
}
const exitDist = [0];
for (let i = 1; i < exitPts.length; i++) {
  exitDist.push(
    exitDist[i - 1] + Math.hypot(exitPts[i][0] - exitPts[i - 1][0], (exitPts[i][1] - exitPts[i - 1][1]) / DEPTH)
  );
}
const EXIT_LENGTH = exitDist[exitDist.length - 1];

const exitSpeed = (p) => smooth(0, 0.12, p) * (0.45 + 0.55 * smooth(0.35, 0.65, p));
const exitTravelled = [0];
for (let i = 1; i <= N; i++) exitTravelled.push(exitTravelled[i - 1] + exitSpeed((i - 0.5) / N));

function exitSample(s) {
  const d = clamp(s, 0, EXIT_LENGTH);
  let i = 1;
  while (i < exitDist.length - 1 && exitDist[i] < d) i++;
  const t = (d - exitDist[i - 1]) / (exitDist[i] - exitDist[i - 1] || 1);
  const [ax, ay] = exitPts[i - 1];
  const [bx, by] = exitPts[i];
  return [ax + (bx - ax) * t, ay + (by - ay) * t];
}

function exitHeading(s) {
  const c = clamp(s, 6, EXIT_LENGTH - 6);
  const a = exitSample(c - 6);
  const b = exitSample(c + 6);
  return Math.atan2((a[1] - b[1]) / DEPTH, b[0] - a[0]);
}

const exitViewYaw = (s) => {
  const h = exitHeading(s);
  return Math.atan2(Math.sin(h) * DEPTH, Math.cos(h) * VIEW_DEPTH);
};

export function exitServiceBikeState(p) {
  const t = clamp(p);
  const k = t * N;
  const i = Math.min(N - 1, Math.floor(k));
  const s = ((exitTravelled[i] + (exitTravelled[i + 1] - exitTravelled[i]) * (k - i)) / exitTravelled[N]) * EXIT_LENGTH;
  const [rx, ry] = exitSample(s);

  // Unwrap viewYaw continuously from +PI/2 -> +PI -> +3*PI/2 -> +2*PI
  const rawYaw = exitViewYaw(s);
  const yaw = rawYaw < Math.PI * 0.25 ? rawYaw + Math.PI * 2 : rawYaw;
  const blendedYaw = Math.PI / 2 + (yaw - Math.PI / 2) * smooth(0.02, 0.12, t);
  const scale = 1 - 0.12 * clamp((768 - ry) / 99.5);
  const leanAmt = smooth(0.05, 0.16, t) * (1 - smooth(0.45, 0.62, t));
  const roll = STAND_LEAN * (1 - smooth(0, 0.1, t)) + MAX_LEAN * 0.75 * leanAmt;

  return {
    x: rx + Math.cos(blendedYaw) * BIKE_AXLE * scale,
    y: ry - Math.sin(blendedYaw) * BIKE_AXLE * scale * 0.238,
    yaw: blendedYaw,
    scale,
    steer: leanAmt * 0.08,
    wheelSpin: (LENGTH + s) * SPIN,
    roll,
    dive: 0,
    brake: t < 0.05 ? 1 : 0,
    indicator: t > 0.06 && t < 0.58 && Math.floor(t * 18) % 2 === 0 ? 1 : 0,
    footDown: 1 - smooth(0.03, 0.14, t),
    opacity: 1,
  };
}
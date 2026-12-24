/** Walking-speed profile for the delivery driver. */

const HALF_STEP = 0.12;      // local units, ankle travel either side of the hip
const GROUND_Y = 0.2377;     // sin(PITCH): screen-y foreshortening of the ground
const SIZE = 96;

const CADENCE = 2.3;  // steps per second (walking speed: lower = slower)
const RAMP = 0.45;           // seconds to speed up / slow down

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };

/**
 * Turns a path into a walk with natural speed.
 * pointAt(t) returns {x, y} for t in 0..1. endYaw is the facing at the stop.
 */
export function createWalk(pointAt, { startYaw, endYaw, scale = 0.86, speedScale = 1 }) {
  const N = 160;
  const pts = Array.from({ length: N + 1 }, (_, i) => pointAt(i / N));
  const arc = [0];
  for (let i = 1; i <= N; i++) {
    arc.push(arc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, (pts[i].y - pts[i - 1].y) / GROUND_Y));
  }
  const total = arc[N];
  const step = 2 * HALF_STEP * SIZE * scale;
  const speed = step * CADENCE * speedScale;
  const ramp = RAMP / speedScale;
  const duration = total / speed + ramp;

  const atDist = (d) => {
    const s = clamp(d, 0, total);
    let i = 1;
    while (i < N && arc[i] < s) i++;
    const f = (s - arc[i - 1]) / (arc[i] - arc[i - 1] || 1);
    return {
      x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f,
      y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f,
    };
  };
  const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  /** p = linear timeline progress 0..1 */
  const sample = (p) => {
    const t = clamp(p) * duration;
    const left = duration - t;
    const dist = t < ramp ? (speed * t * t) / (2 * ramp)
      : left < ramp ? total - (speed * left * left) / (2 * ramp)
        : speed * (t - ramp / 2);
    const pace = clamp(Math.min(t, left) / ramp);
    const { x, y } = atDist(dist);
    const a = atDist(dist - 8);
    const b = atDist(dist + 8);
    const pathYaw = Math.atan2(-(b.y - a.y) / GROUND_Y, b.x - a.x);
    let yaw = turn(startYaw, pathYaw, smooth(dist / (step * 1.5)));
    yaw = turn(yaw, endYaw, smooth((dist / total - 0.8) / 0.2));
    return {
      x,
      y,
      yaw,
      walkPhase: (dist / step) * Math.PI,
      walkBlend: smooth(pace * 2),
    };
  };

  return { duration, sample };
}
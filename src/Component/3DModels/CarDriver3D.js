/**
 * Articulated car driver (visitor) renderer for HTML5 Canvas.
 * Matches Car3D.js driver palette (white/light shirt, tan skin, dark hair)
 * and Guard3D.js projection (PITCH = 0.24).
 * Local axes: +x forward, +y up, ±z sides.
 */
import { legPose } from "./driverGait";

const PITCH = 0.24;
const COS_P = Math.cos(PITCH);
const SIN_P = Math.sin(PITCH);

const PAL = {
  trouser: ["#3b475c", "#232b38", "#10141c"],
  shoe: ["#3b3634", "#1c1918", "#090808"],
  shirt: ["#f5f7fa", "#e2e7ee", "#b2bcc9"],
  belt: ["#3a312c", "#1e1916", "#0d0a08"],
  skin: ["#e0a982", "#c68a62", "#8a573b"],
  hair: ["#2c221d", "#17110e", "#090705"],
};

function project(lx, ly, lz, yaw, cx, cy, size) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const rx = lx * cos + lz * sin;
  const rz = -lx * sin + lz * cos;
  const persp = 5.2 / (5.2 - rz * 0.55);
  return {
    sx: cx + rx * size * persp,
    sy: cy - (ly * COS_P - rz * SIN_P) * size * persp,
    depth: rz * COS_P + ly * SIN_P,
  };
}

function hull(points) {
  const p = [...points].sort((a, b) => a.sx - b.sx || a.sy - b.sy);
  const cross = (o, a, b) =>
    (a.sx - o.sx) * (b.sy - o.sy) - (a.sy - o.sy) * (b.sx - o.sx);
  const half = (list) => {
    const h = [];
    for (const q of list) {
      while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half([...p].reverse())];
}

function fillPoly(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)));
  ctx.closePath();
  ctx.fill();
}

function loft(ctx, P, rings, [light, base, shadow]) {
  const loops = rings.map(([x, y, z, a, b]) =>
    Array.from({ length: 18 }, (_, i) => {
      const t = (i / 18) * Math.PI * 2;
      return P(x + Math.cos(t) * a, y, z + Math.sin(t) * b);
    })
  );
  const xs = loops.flat().map((p) => p.sx);
  const min = Math.min(...xs);
  const g = ctx.createLinearGradient(min, 0, Math.max(...xs, min + 1), 0);
  g.addColorStop(0, base);
  g.addColorStop(0.3, light);
  g.addColorStop(0.62, base);
  g.addColorStop(1, shadow);

  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i < loops.length - 1; i++) {
    hull([...loops[i], ...loops[i + 1]]).forEach((p, j) =>
      j ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)
    );
    ctx.closePath();
  }
  ctx.fill();
}

const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/**
 * Draw the car driver stepping out of the car and walking to the guard.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state - { x, y, yaw, scale, walkPhase, walkBlend, opacity, crouch, closeDoor, greet }
 */
export function drawCarDriver3D(ctx, state) {
  const {
    x,
    y,
    yaw = 0,
    scale = 1,
    walkPhase = 0,
    walkBlend = 0,
    opacity = 1,
    crouch = 0,
    closeDoor = 0,
    greet = 0,
  } = state;

  if (opacity <= 0.01) return;

  const size = 96 * scale;
  const legs = [-1, 1].map((side) =>
    legPose(walkPhase + (side < 0 ? 0 : Math.PI), walkBlend, side)
  );
  const lift = legs[0].hip[1] - 0.32 - crouch * 0.065;
  const swayZ = Math.cos(walkPhase) * 0.008 * walkBlend;
  const forwardLean = 0.05 * walkBlend + crouch * 0.14;

  const twist = Math.sin(walkPhase) * walkBlend * 0.085;
  const bodyYaw = yaw + twist;
  const headYaw = bodyYaw - twist * 0.55;
  const PLeg = (lx, ly, lz) => project(lx, ly - crouch * 0.025, lz, yaw, x, y, size);
  const PBody = (lx, ly, lz, targetYaw = bodyYaw) => {
    const dy = Math.max(0, ly - 0.3);
    return project(lx + dy * forwardLean, ly + lift, lz + swayZ, targetYaw, x, y, size);
  };
  const P = (lx, ly, lz) => PBody(lx, ly, lz, bodyYaw);
  const PHead = (lx, ly, lz) => PBody(lx, ly, lz, headYaw);
  const front = -Math.sin(headYaw);

  ctx.save();
  ctx.globalAlpha *= opacity;

  // Ground shadow
  const o = project(0, 0, 0, yaw, x, y, size);
  ctx.save();
  ctx.translate(o.sx, o.sy);
  ctx.scale(size * 0.16, size * 0.052);
  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  sg.addColorStop(0, "rgba(2,12,16,0.5)");
  sg.addColorStop(1, "rgba(2,12,16,0)");
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const drawLeg = ({ hip, kn, an, footPitch }) => {
    const z = hip[2];
    const mid = (a, b, t) => a + (b - a) * t;
    const cosF = Math.cos(footPitch);
    const sinF = Math.sin(footPitch);
    const rotFoot = (dx, dy) => [an[0] + dx * cosF - dy * sinF, an[1] + dx * sinF + dy * cosF];
    const f1 = rotFoot(0.006, -0.016);
    const f2 = rotFoot(0.022, -0.031);
    loft(
      ctx,
      PLeg,
      [
        [hip[0], hip[1] + 0.01, z, 0.033, 0.033],
        [mid(hip[0], kn[0], 0.45), mid(hip[1], kn[1], 0.45), z, 0.029, 0.028],
        [kn[0], kn[1], z, 0.022, 0.021],
        [mid(kn[0], an[0], 0.3), mid(kn[1], an[1], 0.3), z, 0.021, 0.02],
        [an[0], an[1], z, 0.017, 0.017],
      ],
      PAL.trouser
    );
    loft(
      ctx,
      PLeg,
      [
        [an[0], an[1] + 0.012, z, 0.019, 0.019],
        [f1[0], f1[1], z, 0.027, 0.021],
        [f2[0], f2[1], z, 0.042, 0.021],
      ],
      PAL.shoe
    );
  };

  const arms = [-1, 1].map((side) => {
    const swing = Math.sin(walkPhase + (side < 0 ? Math.PI : 0));
    const a = swing * 0.32 * walkBlend;
    const b = a + 0.14 + Math.max(0, swing) * 0.28 * walkBlend;
    const sh = [-0.004, 0.475, side * 0.076];
    let el = [sh[0] + Math.sin(a) * 0.105, sh[1] - Math.cos(a) * 0.105, side * 0.09];
    let hand = [el[0] + Math.sin(b) * 0.095, el[1] - Math.cos(b) * 0.095, side * 0.088];

    // Left arm reaches slightly toward the car door while closing it
    if (closeDoor > 0.01 && side < 0) {
      el = lerp3(el, [0.06, 0.42, -0.095], closeDoor);
      hand = lerp3(hand, [0.145, 0.405, -0.075], closeDoor);
    }

    // Right arm lifts slightly in a polite conversational/greeting gesture near the guard
    if (greet > 0.01 && side > 0) {
      el = lerp3(el, [0.055, 0.415, 0.088], greet);
      hand = lerp3(hand, [0.13, 0.475, 0.055], greet);
    }

    return { sh, el, hand, depth: (P(...el).depth + P(...hand).depth) / 2 };
  });

  const drawArm = ({ sh, el, hand }) => {
    loft(
      ctx,
      P,
      [
        [sh[0], sh[1] + 0.012, sh[2] * 0.95, 0.018, 0.017],
        [sh[0], sh[1] - 0.012, sh[2] * 1.07, 0.023, 0.021],
        [el[0], el[1], el[2], 0.017, 0.016],
        [hand[0], hand[1], hand[2], 0.011, 0.011],
      ],
      PAL.shirt
    );
    loft(
      ctx,
      P,
      [
        [hand[0], hand[1], hand[2], 0.009, 0.008],
        [hand[0] + 0.004, hand[1] - 0.018, hand[2], 0.013, 0.009],
        [hand[0] + 0.008, hand[1] - 0.036, hand[2], 0.006, 0.005],
      ],
      PAL.skin
    );
  };

  const drawTorso = () => {
    loft(
      ctx,
      P,
      [
        [0, 0.295, 0, 0.032, 0.05],
        [0, 0.335, 0, 0.035, 0.057],
        [0, 0.365, 0, 0.031, 0.048],
      ],
      PAL.trouser
    );
    loft(
      ctx,
      P,
      [
        [0, 0.348, 0, 0.033, 0.049],
        [0.003, 0.385, 0, 0.035, 0.052],
        [0.006, 0.445, 0, 0.043, 0.068],
        [0, 0.48, 0, 0.037, 0.076],
        [-0.003, 0.5, 0, 0.025, 0.05],
        [0, 0.512, 0, 0.018, 0.022],
      ],
      PAL.shirt
    );
    loft(
      ctx,
      P,
      [
        [0, 0.346, 0, 0.036, 0.051],
        [0, 0.358, 0, 0.036, 0.051],
      ],
      PAL.belt
    );
  };

  const drawHead = () => {
    // Neck
    loft(
      ctx,
      PHead,
      [
        [0, 0.495, 0, 0.017, 0.018],
        [0.004, 0.548, 0, 0.017, 0.017],
      ],
      PAL.skin
    );

    // Head
    loft(
      ctx,
      PHead,
      [
        [0.012, 0.538, 0, 0.017, 0.015],
        [0.008, 0.551, 0, 0.029, 0.025],
        [0.004, 0.57, 0, 0.034, 0.03],
        [0.002, 0.592, 0, 0.035, 0.032],
        [0, 0.611, 0, 0.022, 0.023],
      ],
      PAL.skin
    );

    // Hair cap & back of hair
    loft(
      ctx,
      PHead,
      [
        [-0.006, 0.585, 0, 0.032, 0.031],
        [-0.004, 0.606, 0, 0.034, 0.033],
        [-0.002, 0.62, 0, 0.024, 0.024],
      ],
      PAL.hair
    );

    // Subtle facial features when facing toward camera
    if (front > -0.3) {
      for (const s of [-1, 1]) {
        const eye = PHead(0.034, 0.582, s * 0.012);
        ctx.fillStyle = PAL.hair[1];
        ctx.beginPath();
        ctx.arc(eye.sx, eye.sy, Math.max(0.8, size * 0.0045), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const torsoDepth = P(0, 0.4, 0).depth;
  arms.filter((a) => a.depth < torsoDepth).forEach(drawArm);
  [...legs]
    .sort((a, b) => PLeg(...a.kn).depth - PLeg(...b.kn).depth)
    .forEach(drawLeg);
  drawTorso();
  drawHead();
  arms.filter((a) => a.depth >= torsoDepth).forEach(drawArm);

  ctx.restore();
}

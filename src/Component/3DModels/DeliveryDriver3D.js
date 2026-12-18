/**
 * Articulated delivery driver renderer for HTML5 Canvas.
 * Matches Bike3D.js rider outfit and Guard3D.js projection (PITCH = 0.24).
 * Local axes: +x forward, +y up, ±z sides.
 */
import { legPose } from "./driverGait";

const PITCH = 0.24;
const COS_P = Math.cos(PITCH);
const SIN_P = Math.sin(PITCH);

const PAL = {
  pants: ["#45546e", "#283142", "#141923"],
  boot: ["#3a3c40", "#1c1e22", "#090a0c"],
  jacket: ["#1b9cb2", "#007488", "#004450"],
  vest: ["#ffb84d", "#ff9900", "#b36800"],
  reflect: ["#f4f7f6", "#d6dede", "#829194"],
  glove: ["#34373c", "#181a1e", "#08090b"],
  helmet: ["#445870", "#243140", "#101720"],
  visor: ["#22384d", "#0c1620", "#050a10"],
  parcel: ["#d9a773", "#be8954", "#8a5c30"],
  tape: ["#f3e4cc", "#dfd0b6", "#b8a78c"],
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

function drawParcelBox(ctx, P, center) {
  const [cx, cy, cz] = center;
  const hx = 0.062;
  const hy = 0.048;
  const hz = 0.072;

  const corners = [
    [cx - hx, cy - hy, cz - hz],
    [cx + hx, cy - hy, cz - hz],
    [cx + hx, cy + hy, cz - hz],
    [cx - hx, cy + hy, cz - hz],
    [cx - hx, cy - hy, cz + hz],
    [cx + hx, cy - hy, cz + hz],
    [cx + hx, cy + hy, cz + hz],
    [cx - hx, cy + hy, cz + hz],
  ].map((pt) => P(...pt));

  const faces = [
    { idx: [0, 1, 2, 3], color: PAL.parcel[2] }, // left/back
    { idx: [4, 5, 6, 7], color: PAL.parcel[1] }, // right
    { idx: [0, 4, 7, 3], color: PAL.parcel[2] }, // back
    { idx: [1, 5, 6, 2], color: PAL.parcel[1] }, // front
    { idx: [3, 2, 6, 7], color: PAL.parcel[0] }, // top
  ].map((f) => ({
    pts: f.idx.map((i) => corners[i]),
    depth: f.idx.reduce((acc, i) => acc + corners[i].depth, 0) / 4,
    color: f.color,
  }));

  faces.sort((a, b) => a.depth - b.depth);
  for (const f of faces) {
    fillPoly(ctx, f.pts, f.color);
  }

  // Packing tape across the top
  fillPoly(
    ctx,
    [
      P(cx - hx, cy + hy + 0.002, cz - 0.015),
      P(cx + hx, cy + hy + 0.002, cz - 0.015),
      P(cx + hx, cy + hy + 0.002, cz + 0.015),
      P(cx - hx, cy + hy + 0.002, cz + 0.015),
    ],
    PAL.tape[0]
  );
}

/**
 * Draw the delivery driver standing/walking/carrying a parcel.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state - { x, y, yaw, scale, walkPhase, walkBlend, opacity, reachBag, carryParcel }
 */
export function drawDeliveryDriver3D(ctx, state) {
  const {
    x,
    y,
    yaw = 0,
    scale = 1,
    walkPhase = 0,
    walkBlend = 0,
    opacity = 1,
    reachBag = 0,
    carryParcel = 0,
    giveParcel = 0,
  } = state;

  if (opacity <= 0.01) return;

  const size = 96 * scale;
  const legs = [-1, 1].map((side) =>
    legPose(walkPhase + (side < 0 ? 0 : Math.PI), walkBlend, side)
  );
  const lift = legs[0].hip[1] - 0.32;
  const swayZ = Math.cos(walkPhase) * 0.009 * walkBlend;
  const forwardLean = 0.055 * walkBlend * (1 - 0.45 * carryParcel);

  const twist = Math.sin(walkPhase) * walkBlend * (0.09 - 0.04 * carryParcel);
  const bodyYaw = yaw + twist;
  const headYaw = bodyYaw - twist * 0.55;
  const PLeg = (lx, ly, lz) => project(lx, ly, lz, yaw, x, y, size);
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
  ctx.scale(size * 0.17, size * 0.055);
  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  sg.addColorStop(0, "rgba(2,12,16,0.52)");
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
    loft(ctx, PLeg, [
      [hip[0], hip[1] + 0.01, z, 0.034, 0.034],
      [mid(hip[0], kn[0], 0.45), mid(hip[1], kn[1], 0.45), z, 0.03, 0.029],
      [kn[0], kn[1], z, 0.023, 0.022],
      [mid(kn[0], an[0], 0.3), mid(kn[1], an[1], 0.3), z, 0.023, 0.022],
      [an[0], an[1], z, 0.018, 0.018],
    ], PAL.pants);
    loft(ctx, PLeg, [
      [an[0], an[1] + 0.012, z, 0.02, 0.02],
      [f1[0], f1[1], z, 0.028, 0.022],
      [f2[0], f2[1], z, 0.043, 0.022],
    ], PAL.boot);
  };

  const holdBlend = Math.max(carryParcel, reachBag * 0.4, giveParcel * 0.6);
  const carryBob = Math.cos(walkPhase * 2) * 0.004 * walkBlend * carryParcel;
  const carrySway = Math.sin(walkPhase) * 0.005 * walkBlend * carryParcel;
  const arms = [-1, 1].map((side) => {
    const swing = Math.sin(walkPhase + (side < 0 ? Math.PI : 0)) * (1 - holdBlend);
    const a = swing * 0.32 * walkBlend;
    const b = a + 0.14 + Math.max(0, swing) * 0.3 * walkBlend;
    const sh = [-0.004, 0.475, side * 0.08];
    let el = [sh[0] + Math.sin(a) * 0.105, sh[1] - Math.cos(a) * 0.105, side * 0.094];
    let hand = [el[0] + Math.sin(b) * 0.095, el[1] - Math.cos(b) * 0.095, side * 0.092];

    if (carryParcel > 0.01) {
      el = lerp3(el, [0.05, 0.4 + carryBob * 0.6, side * 0.092 + carrySway], carryParcel);
      hand = lerp3(hand, [0.115, 0.415 + carryBob, side * 0.072 + carrySway], carryParcel);
    }
    if (giveParcel > 0.01) {
      el = lerp3(el, [0.095, 0.435, side * 0.085], giveParcel);
      hand = lerp3(hand, [0.185, 0.455, side * 0.068], giveParcel);
    }
    if (reachBag > 0.01) {
      el = lerp3(el, [0.075, 0.475, side * 0.085], reachBag);
      hand = lerp3(hand, [0.17, 0.525, side * 0.055], reachBag);
    }

    return { sh, el, hand, depth: (P(...el).depth + P(...hand).depth) / 2 };
  });

  const drawArm = ({ sh, el, hand }) => {
    loft(ctx, P, [
      [sh[0], sh[1] + 0.012, sh[2] * 0.95, 0.019, 0.018],
      [sh[0], sh[1] - 0.012, sh[2] * 1.07, 0.025, 0.023],
      [el[0], el[1], el[2], 0.018, 0.017],
      [hand[0], hand[1], hand[2], 0.012, 0.012],
    ], PAL.jacket);
    loft(ctx, P, [
      [hand[0], hand[1], hand[2], 0.011, 0.01],
      [hand[0] + 0.008, hand[1] - 0.015, hand[2], 0.013, 0.01],
    ], PAL.glove);
  };

  const drawTorso = () => {
    loft(ctx, P, [
      [0, 0.295, 0, 0.034, 0.053],
      [0, 0.34, 0, 0.037, 0.06],
      [0, 0.47, 0, 0.04, 0.078],
      [0, 0.51, 0, 0.02, 0.024],
    ], PAL.jacket);
    // Hi-vis orange vest + reflective band
    loft(ctx, P, [
      [0.003, 0.365, 0, 0.039, 0.056],
      [0.005, 0.41, 0, 0.045, 0.064],
      [0.006, 0.455, 0, 0.049, 0.07],
      [0.002, 0.488, 0, 0.038, 0.059],
    ], PAL.vest);
    loft(ctx, P, [
      [0.005, 0.395, 0, 0.045, 0.062],
      [0.005, 0.409, 0, 0.046, 0.063],
    ], PAL.reflect);
  };

  const drawHelmet = () => {
    // Neck
    loft(ctx, PHead, [
      [0, 0.5, 0, 0.018, 0.019],
      [0.002, 0.545, 0, 0.018, 0.018],
    ], PAL.glove);
    // Full-face helmet shell
    loft(ctx, PHead, [
      [0.004, 0.535, 0, 0.036, 0.033],
      [0.003, 0.562, 0, 0.044, 0.04],
      [0.001, 0.59, 0, 0.045, 0.041],
      [-0.002, 0.616, 0, 0.038, 0.035],
      [-0.004, 0.632, 0, 0.022, 0.021],
    ], PAL.helmet);
    // Orange top stripe
    loft(ctx, PHead, [
      [-0.02, 0.625, 0, 0.012, 0.006],
      [0.0, 0.635, 0, 0.015, 0.006],
      [0.022, 0.622, 0, 0.011, 0.006],
    ], PAL.vest);
    // Visor wrap on front
    if (front > -0.5) {
      fillPoly(
        ctx,
        [
          PHead(0.03, 0.594, -0.028),
          PHead(0.044, 0.594, 0),
          PHead(0.03, 0.594, 0.028),
          PHead(0.032, 0.562, 0.03),
          PHead(0.047, 0.562, 0),
          PHead(0.032, 0.562, -0.03),
        ],
        PAL.visor[1]
      );
    }
  };

  const torsoDepth = P(0, 0.4, 0).depth;
  const parcelCenter = reachBag > 0.01
    ? lerp3([0.125, 0.425 + carryBob, carrySway], [0.19, 0.515, 0], reachBag)
    : giveParcel > 0.01
      ? lerp3([0.125, 0.425 + carryBob, carrySway], [0.205, 0.465, 0], giveParcel)
      : [0.125, 0.425 + carryBob, carrySway];
  const parcelDepth = P(...parcelCenter).depth;

  arms.filter((a) => a.depth < torsoDepth).forEach(drawArm);
  [...legs]
    .sort((a, b) => PLeg(...a.kn).depth - PLeg(...b.kn).depth)
    .forEach(drawLeg);
  if (carryParcel > 0.25 && parcelDepth < torsoDepth) {
    drawParcelBox(ctx, P, parcelCenter);
  }
  drawTorso();
  drawHelmet();
  if (carryParcel > 0.25 && parcelDepth >= torsoDepth) {
    drawParcelBox(ctx, P, parcelCenter);
  }
  arms.filter((a) => a.depth >= torsoDepth).forEach(drawArm);

  ctx.restore();
}

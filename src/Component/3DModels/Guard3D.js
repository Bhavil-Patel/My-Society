/**
 * Articulated security guard renderer for HTML5 Canvas.
 * Matches Car3D.js projection (PITCH = 0.24) and key light.
 * Body parts are lofted from elliptical cross-sections for smooth, human shapes.
 * Local axes: +x forward, +y up, ±z sides. About 0.63 units tall.
 */

const PITCH = 0.24;
const COS_P = Math.cos(PITCH);
const SIN_P = Math.sin(PITCH);

const PAL = {
  trouser: ["#323b47", "#1c232d", "#0b0f15"],
  shirt: ["#4a6076", "#2b3d51", "#15202c"],
  vest: ["#2cc3c4", "#0f8f95", "#07575d"],
  reflect: ["#f4f7f6", "#b9c4c4", "#76878a"],
  skin: ["#e3ae88", "#bd8262", "#80503b"],
  hair: ["#38291f", "#1f1611", "#0e0a08"],
  cap: ["#2c3a4a", "#17212d", "#090d13"],
  leather: ["#3a3c40", "#17181b", "#050506"],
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

// Convex hull (monotone chain); consistent winding so overlapping hulls merge.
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

// rings: [x, y, z, halfDepth, halfWidth], ordered along the body part.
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

const ease = (p, a, b) => {
  const t = Math.min(1, Math.max(0, (p - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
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
    { idx: [0, 1, 2, 3], color: PAL.parcel[2] },
    { idx: [4, 5, 6, 7], color: PAL.parcel[1] },
    { idx: [0, 4, 7, 3], color: PAL.parcel[2] },
    { idx: [1, 5, 6, 2], color: PAL.parcel[1] },
    { idx: [3, 2, 6, 7], color: PAL.parcel[0] },
  ].map((f) => ({
    pts: f.idx.map((i) => corners[i]),
    depth: f.idx.reduce((acc, i) => acc + corners[i].depth, 0) / 4,
    color: f.color,
  }));

  faces.sort((a, b) => a.depth - b.depth);
  for (const f of faces) {
    fillPoly(ctx, f.pts, f.color);
  }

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

// Phone held upright; (x, y, z) is its centre. The screen faces the guard.
function drawPhone(ctx, P, [x, y, z], front) {
  const face = (px) => [
    P(px, y - 0.032, z - 0.017), P(px, y - 0.032, z + 0.017),
    P(px, y + 0.032, z + 0.017), P(px, y + 0.032, z - 0.017),
  ];
  const back = face(x + 0.004);
  const screen = face(x - 0.004);
  fillPoly(ctx, hull([...back, ...screen]), "#0c0e12");
  if (front < -0.05) fillPoly(ctx, screen, "#8fd8ee");
  if (front > 0.05) {
    fillPoly(ctx, back, "#2a2f38");
    const l = P(x + 0.005, y + 0.02, z - 0.008);
    fillPoly(ctx, [
      { sx: l.sx - 1.2, sy: l.sy }, { sx: l.sx, sy: l.sy - 1.2 },
      { sx: l.sx + 1.2, sy: l.sy }, { sx: l.sx, sy: l.sy + 1.2 },
    ], "#9fb4c8");
  }
}

// Leg joints for one phase of the gait. The knee flexes while the leg swings forward.
function legPose(phase, blend, side) {
  const hipA = Math.sin(phase) * 0.36 * blend;
  const knee = (0.06 + Math.max(0, Math.cos(phase)) * 0.85) * blend;
  const shinA = hipA - knee;
  const hip = [0, 0.32, side * 0.034];
  const kn = [Math.sin(hipA) * 0.145, hip[1] - Math.cos(hipA) * 0.145, hip[2]];
  const an = [kn[0] + Math.sin(shinA) * 0.14, kn[1] - Math.cos(shinA) * 0.14, hip[2]];
  return { hip, kn, an };
}

/**
 * Draw the security guard.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state - { x, y, yaw, scale, walkPhase, walkBlend, opacity, photo }
 *   photo: 0 to 1 plays pocket > raise phone > flash > pocket. He stands still meanwhile.
 */
export function drawGuard3D(ctx, state) {
  const {
    x,
    y,
    yaw = Math.PI * 0.85,
    scale = 1,
    walkPhase = 0,
    walkBlend: walkInput = 1,
    opacity = 1,
    photo = 0,
    phoneFlash = true,
    scanTarget = null,
    carryParcel = 0,
    receiveParcel = 0,
  } = state;

  if (opacity <= 0.01) return;

  const size = 96 * scale;
  const active = photo > 0 && photo < 1;
  // Legs settle before the hand reaches the pocket, and restart after.
  const walkBlend = active
    ? walkInput * (1 - ease(photo, 0, 0.1) * (1 - ease(photo, 0.92, 1)))
    : walkInput;
  const reach = active ? ease(photo, 0.04, 0.18) * (1 - ease(photo, 0.9, 0.99)) : 0;
  const raise = active ? ease(photo, 0.22, 0.44) * (1 - ease(photo, 0.74, 0.9)) : 0;
  const support = active ? ease(photo, 0.34, 0.46) * (1 - ease(photo, 0.7, 0.82)) : 0;
  // Use the hand nearest the camera
  const phoneSide = Math.cos(yaw) >= 0 ? 1 : -1;
  const legs = [-1, 1].map((side) =>
    legPose(walkPhase + (side < 0 ? 0 : Math.PI), walkBlend, side)
  );
  // Keep the lower foot planted; this also produces the natural body bob.
  const lift = 0.035 - Math.min(legs[0].an[1], legs[1].an[1]);

  const twist = Math.sin(walkPhase) * walkBlend * 0.08;
  const bodyYaw = yaw + twist;
  const PLeg = (lx, ly, lz) => project(lx, ly + lift, lz, yaw, x, y, size);
  const P = (lx, ly, lz) => project(lx, ly + lift, lz, bodyYaw, x, y, size);
  const front = -Math.sin(bodyYaw); // > 0 when the chest faces the camera

  ctx.save();
  ctx.globalAlpha *= opacity;

  // Ground shadow
  const o = project(0, 0, 0, yaw, x, y, size);
  ctx.save();
  ctx.translate(o.sx, o.sy);
  ctx.scale(size * 0.17, size * 0.055);
  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  sg.addColorStop(0, "rgba(2,12,16,0.55)");
  sg.addColorStop(1, "rgba(2,12,16,0)");
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const drawLeg = ({ hip, kn, an }) => {
    const z = hip[2];
    const mid = (a, b, t) => a + (b - a) * t;
    loft(ctx, PLeg, [
      [hip[0], hip[1] + 0.01, z, 0.033, 0.033],
      [mid(hip[0], kn[0], 0.45), mid(hip[1], kn[1], 0.45), z, 0.029, 0.028],
      [kn[0], kn[1], z, 0.022, 0.021],
      [mid(kn[0], an[0], 0.3), mid(kn[1], an[1], 0.3), z, 0.023, 0.022],
      [an[0], an[1], z, 0.017, 0.017],
    ], PAL.trouser);
    if (Math.sign(z) === phoneSide) {
      const a = PLeg(0.022, hip[1] - 0.005, z + phoneSide * 0.026);
      const b = PLeg(0.008, hip[1] - 0.06, z + phoneSide * 0.031);
      ctx.strokeStyle = PAL.trouser[2];
      ctx.lineWidth = size * 0.005;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
    loft(ctx, PLeg, [
      [an[0], an[1] + 0.012, z, 0.019, 0.019],
      [an[0] + 0.006, an[1] - 0.016, z, 0.028, 0.022],
      [an[0] + 0.022, an[1] - 0.031, z, 0.043, 0.022],
    ], PAL.leather);
  };

  const holdBlend = Math.max(carryParcel, receiveParcel * 0.5);
  const carryBob = Math.cos(walkPhase * 2) * 0.004 * walkBlend * carryParcel;
  const carrySway = Math.sin(walkPhase) * 0.005 * walkBlend * carryParcel;
  const arms = [-1, 1].map((side) => {
    const swing = Math.sin(walkPhase + (side < 0 ? Math.PI : 0)) * (1 - holdBlend);
    const a = swing * 0.3 * walkBlend;
    const b = a + 0.14 + Math.max(0, swing) * 0.3 * walkBlend;
    const sh = [-0.004, 0.475, side * 0.078];
    let el = [sh[0] + Math.sin(a) * 0.105, sh[1] - Math.cos(a) * 0.105, side * 0.091];
    let hand = [el[0] + Math.sin(b) * 0.095, el[1] - Math.cos(b) * 0.095, side * 0.09];
    if (carryParcel > 0.01) {
      el = lerp3(el, [0.05, 0.4 + carryBob * 0.6, side * 0.09 + carrySway], carryParcel);
      hand = lerp3(hand, [0.115, 0.415 + carryBob, side * 0.07 + carrySway], carryParcel);
    }
    if (receiveParcel > 0.01) {
      el = lerp3(el, [0.095, 0.435, side * 0.085], receiveParcel);
      hand = lerp3(hand, [0.185, 0.455, side * 0.068], receiveParcel);
    }
    if (side === phoneSide) {
      el = lerp3(el, [-0.035, 0.38, side * 0.108], reach);
      hand = lerp3(hand, [0.022, 0.29, side * 0.07], reach);
      el = lerp3(el, [0.07, 0.42, side * 0.09], raise);
      hand = lerp3(hand, [0.12, 0.52, side * 0.022], raise);
    } else {
      el = lerp3(el, [0.065, 0.415, side * 0.085], support);
      hand = lerp3(hand, [0.118, 0.505, side * 0.008], support);
    }
    return { sh, el, hand, depth: (P(...el).depth + P(...hand).depth) / 2 };
  });

  const drawArm = ({ sh, el, hand }) => {
    loft(ctx, P, [
      [sh[0], sh[1] + 0.012, sh[2] * 0.95, 0.018, 0.017],
      [sh[0], sh[1] - 0.012, sh[2] * 1.07, 0.024, 0.022],
      [el[0], el[1], el[2], 0.017, 0.016],
      [hand[0], hand[1], hand[2], 0.011, 0.011],
    ], PAL.shirt);
    loft(ctx, P, [
      [hand[0], hand[1], hand[2], 0.009, 0.008],
      [hand[0] + 0.004, hand[1] - 0.018, hand[2], 0.014, 0.009],
      [hand[0] + 0.008, hand[1] - 0.038, hand[2], 0.006, 0.005],
    ], PAL.skin);
  };

  const drawTorso = () => {
    loft(ctx, P, [
      [0, 0.295, 0, 0.033, 0.052],
      [0, 0.335, 0, 0.036, 0.06],
      [0, 0.37, 0, 0.032, 0.049],
    ], PAL.trouser);
    loft(ctx, P, [
      [0, 0.35, 0, 0.034, 0.05],
      [0.003, 0.385, 0, 0.035, 0.052],
      [0.006, 0.445, 0, 0.047, 0.07],
      [0, 0.48, 0, 0.038, 0.079],
      [-0.003, 0.5, 0, 0.026, 0.052],
      [0, 0.512, 0, 0.018, 0.022],
    ], PAL.shirt);
    loft(ctx, P, [
      [0.003, 0.365, 0, 0.038, 0.054],
      [0.004, 0.39, 0, 0.039, 0.055],
      [0.007, 0.445, 0, 0.05, 0.069],
      [0.002, 0.485, 0, 0.038, 0.058],
    ], PAL.vest);
    loft(ctx, P, [
      [0.004, 0.382, 0, 0.0405, 0.0565],
      [0.0045, 0.394, 0, 0.0415, 0.0575],
    ], PAL.reflect);
    loft(ctx, P, [
      [0, 0.346, 0, 0.037, 0.053],
      [0, 0.36, 0, 0.037, 0.053],
    ], PAL.leather);

    for (const side of [-1, 1]) {
      fillPoly(ctx, [
        P(-0.014, 0.503, side * 0.03), P(0.012, 0.503, side * 0.03),
        P(0.012, 0.49, side * 0.066), P(-0.014, 0.49, side * 0.066),
      ], PAL.leather[1]);
    }

    if (front > 0.1) {
      // Shoulder radio
      fillPoly(ctx, [
        P(0.048, 0.478, -0.046), P(0.048, 0.478, -0.028),
        P(0.053, 0.444, -0.028), P(0.053, 0.444, -0.046),
      ], PAL.leather[1]);
      // Shirt collar, vest zip, badge and belt buckle
      fillPoly(ctx, [P(0.033, 0.497, -0.024), P(0.05, 0.458, 0), P(0.033, 0.497, 0.024)], PAL.shirt[1]);
      ctx.strokeStyle = PAL.vest[2];
      ctx.lineWidth = size * 0.005;
      ctx.beginPath();
      [[0.052, 0.458], [0.056, 0.43], [0.043, 0.368]].forEach(([px, py], i) => {
        const p = P(px, py, 0);
        ctx[i ? "lineTo" : "moveTo"](p.sx, p.sy);
      });
      ctx.stroke();
      fillPoly(ctx, [
        P(0.05, 0.448, 0.022), P(0.05, 0.448, 0.038), P(0.052, 0.432, 0.03),
      ], "#e8b64c");
      fillPoly(ctx, [
        P(0.038, 0.359, -0.01), P(0.038, 0.359, 0.01),
        P(0.038, 0.347, 0.01), P(0.038, 0.347, -0.01),
      ], "#a9b0b4");
    }
  };

  const drawHead = () => {
    loft(ctx, P, [
      [0, 0.495, 0, 0.018, 0.019],
      [0.004, 0.548, 0, 0.018, 0.018],
    ], PAL.skin);

    const skull = () => loft(ctx, P, [
      [0.012, 0.538, 0, 0.017, 0.015],
      [0.008, 0.551, 0, 0.029, 0.025],
      [0.004, 0.57, 0, 0.034, 0.03],
      [0.002, 0.592, 0, 0.035, 0.032],
      [0, 0.611, 0, 0.022, 0.023],
    ], PAL.skin);
    const hair = () => loft(ctx, P, [
      [-0.013, 0.556, 0, 0.02, 0.026],
      [-0.006, 0.578, 0, 0.03, 0.032],
      [-0.002, 0.605, 0, 0.032, 0.032],
    ], PAL.hair);

    if (front > 0) { hair(); skull(); } else { skull(); hair(); }

    for (const side of [-1, 1]) {
      // Ear on the camera side
      if (side * Math.cos(bodyYaw) > 0.2) {
        loft(ctx, P, [
          [-0.002, 0.585, side * 0.031, 0.008, 0.004],
          [-0.002, 0.565, side * 0.031, 0.005, 0.003],
        ], PAL.skin);
      }
      // Eyes and brows, only when turned toward the camera
      const facing = -Math.sin(bodyYaw + side * -0.4);
      if (facing > 0.25) {
        const e = P(0.035, 0.578, side * 0.012);
        ctx.fillStyle = PAL.hair[1];
        ctx.beginPath();
        ctx.arc(e.sx, e.sy, size * 0.0038, 0, Math.PI * 2);
        ctx.fill();
        fillPoly(ctx, [
          P(0.035, 0.589, side * 0.005), P(0.033, 0.59, side * 0.021),
          P(0.033, 0.585, side * 0.021), P(0.035, 0.585, side * 0.005),
        ], PAL.hair[0]);
      }
    }
    if (front > 0.25) {
      fillPoly(ctx, [P(0.036, 0.579, 0), P(0.045, 0.563, 0), P(0.036, 0.561, 0.006)], PAL.skin[2]);
      fillPoly(ctx, [
        P(0.033, 0.552, -0.01), P(0.035, 0.553, 0), P(0.033, 0.552, 0.01), P(0.034, 0.549, 0),
      ], "#8a4b42");
    }

    // Peaked cap: brim, crown, band and badge
    const brim = () => {
      const edge = [-3, -2, -1, 0, 1, 2, 3].map((i) =>
        P(0.033 + Math.cos(i * 0.4) * 0.034, 0.595, Math.sin(i * 0.4) * 0.04)
      );
      fillPoly(ctx, [P(0.025, 0.599, -0.031), ...edge, P(0.025, 0.599, 0.031)], PAL.leather[1]);
    };
    if (front <= 0) brim();
    loft(ctx, P, [
      [0, 0.597, 0, 0.037, 0.034],
      [0.001, 0.618, 0, 0.042, 0.039],
      [-0.001, 0.629, 0, 0.031, 0.029],
    ], PAL.cap);
    loft(ctx, P, [
      [0, 0.597, 0, 0.0378, 0.0348],
      [0, 0.604, 0, 0.0385, 0.0355],
    ], PAL.leather);
    if (front > 0) {
      brim();
      const b = P(0.042, 0.614, 0);
      ctx.fillStyle = "#e8b64c";
      ctx.beginPath();
      ctx.arc(b.sx, b.sy, size * 0.007, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // Paint back to front: far arm, legs, torso, head, near arm
  const torsoDepth = P(0, 0.4, 0).depth;
  const parcelCenter = receiveParcel > 0.01
    ? lerp3([0.125, 0.425 + carryBob, carrySway], [0.205, 0.465, 0], receiveParcel)
    : [0.125, 0.425 + carryBob, carrySway];
  const parcelDepth = P(...parcelCenter).depth;

  arms.filter((a) => a.depth < torsoDepth).forEach(drawArm);
  [...legs]
    .sort((a, b) => PLeg(...a.kn).depth - PLeg(...b.kn).depth)
    .forEach(drawLeg);
  if (carryParcel > 0.25 && parcelDepth < torsoDepth) {
    drawParcelBox(ctx, P, parcelCenter);
  }
  // The phone appears once the hand is in the pocket
  const holder = arms[phoneSide < 0 ? 0 : 1];
  const hasPhone = active && photo >= 0.2 && photo <= 0.9;
  const phoneAt = [holder.hand[0] + 0.006, holder.hand[1] + 0.012, holder.hand[2] * (1 - raise)];
  const behind = front < -0.6;
  if (hasPhone && behind) drawPhone(ctx, P, phoneAt, front);
  drawTorso();
  drawHead();
  if (carryParcel > 0.25 && parcelDepth >= torsoDepth) {
    drawParcelBox(ctx, P, parcelCenter);
  }
  arms.filter((a) => a.depth >= torsoDepth).forEach(drawArm);
  if (hasPhone && !behind) drawPhone(ctx, P, phoneAt, front);

  // Mobile plate scan beam while phone is raised
  const scan = active && phoneFlash ? ease(photo, 0.42, 0.5) * (1 - ease(photo, 0.72, 0.78)) : 0;
  if (scan > 0.01 && scanTarget) {
    const f = P(phoneAt[0] + 0.01, phoneAt[1] + 0.02, phoneAt[2]);
    const tx = scanTarget.x;
    const ty = scanTarget.y;
    const spreadX = 15 * scale;
    const spreadY = 5 * scale;

    ctx.save();
    const beam = ctx.createLinearGradient(f.sx, f.sy, tx, ty);
    beam.addColorStop(0, `rgba(143, 243, 228, ${0.65 * scan})`);
    beam.addColorStop(1, `rgba(15, 163, 168, ${0.12 * scan})`);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(f.sx, f.sy);
    ctx.lineTo(tx - spreadX, ty - spreadY);
    ctx.lineTo(tx + spreadX, ty + spreadY);
    ctx.closePath();
    ctx.fill();

    // Sweeping scan line + target bracket on the number plate
    const sweep = ((photo - 0.42) / 0.34) % 1;
    const sweepY = ty - spreadY + sweep * spreadY * 2;
    ctx.strokeStyle = `rgba(143, 243, 228, ${0.9 * scan})`;
    ctx.lineWidth = Math.max(1.2, 1.8 * scale);
    ctx.beginPath();
    ctx.moveTo(tx - spreadX, sweepY);
    ctx.lineTo(tx + spreadX, sweepY);
    ctx.stroke();

    ctx.strokeStyle = `rgba(143, 243, 228, ${0.6 * scan})`;
    ctx.lineWidth = Math.max(1, 1.3 * scale);
    ctx.strokeRect(tx - spreadX, ty - spreadY, spreadX * 2, spreadY * 2);
    ctx.restore();
  }

  // Camera flash
  const flash = active && phoneFlash ? ease(photo, 0.58, 0.6) * (1 - ease(photo, 0.6, 0.68)) : 0;
  if (flash > 0) {
    const f = P(phoneAt[0] + 0.01, phoneAt[1] + 0.02, phoneAt[2]);
    const g = ctx.createRadialGradient(f.sx, f.sy, 0, f.sx, f.sy, size * 0.22);
    g.addColorStop(0, `rgba(255,255,255,${flash})`);
    g.addColorStop(0.25, `rgba(220,245,255,${flash * 0.6})`);
    g.addColorStop(1, "rgba(220,245,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.sx, f.sy, size * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
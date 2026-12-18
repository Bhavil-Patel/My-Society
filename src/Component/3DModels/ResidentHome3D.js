/**
 * Reusable 3D Resident Home & Character renderer for HTML5 Canvas.
 * Matches Society3D.js, Guard3D.js, and Car3D.js projection (PITCH = 0.24) and key light.
 *
 * Exports: drawSofa3D, drawPhone3D, drawResidentHome3D
 *
 * v4 – accurate dark modern luxury loft: exposed-beam ceiling with track spots &
 * dual linear LED bars, tall recessed left window with outdoor greenery, textured
 * petrol-blue & vertical-fluted dark walls, unobstructed amber-backlit shelving niches,
 * right-wall LED cove light, expansive perspective grey stone tiles with daylight
 * reflections, distressed vintage rug, wide low-profile U-shaped slate-teal sectional
 * with quilted burnt-orange chaise, and round matte-black wireframe coffee table.
 * Static room is cached in an offscreen canvas; only animated elements redraw.
 */
import { drawResidentMan3D } from "./ResidentMan3D";

const PITCH = 0.24;
const COS_P = Math.cos(PITCH);
const SIN_P = Math.sin(PITCH);

const norm = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((n) => n / l);
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
const lerp = (a, b, t) => a + (b - a) * t;

/** Deterministic PRNG so textures look identical every frame / reload. */
function rng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KEY = norm([-0.34, 0.88, 0.34]);
const VIEW = [0, SIN_P, COS_P];
const HALF = norm(KEY.map((n, i) => n + VIEW[i]));

function rotateY([x, y, z], yaw) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [x * c + z * s, y, -x * s + z * c];
}

function project(lx, ly, lz, yaw, cx, cy, size) {
  const [rx, , rz] = rotateY([lx, ly, lz], yaw);
  const persp = 5.2 / (5.2 - rz * 0.55);
  return {
    sx: cx + rx * size * persp,
    sy: cy - (ly * COS_P - rz * SIN_P) * size * persp,
    depth: rz * COS_P + ly * SIN_P,
  };
}

function shade(base, normal, { ambient = 0.42, diffAmt = 0.58, specAmt = 0.08, shininess = 20 } = {}) {
  const d = clamp(dot(normal, KEY));
  const sp = specAmt > 0 ? Math.pow(clamp(dot(normal, HALF)), shininess) * specAmt : 0;
  const lit = base.map((v) => clamp(v * (ambient + d * diffAmt), 0, 255));
  return sp > 0 ? mix(lit, [235, 245, 255], clamp(sp)) : lit;
}

function fillPoly(ctx, pts, fill, stroke = null, lineWidth = 1) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

/** Box with optional rounded (upholstered) edges and crisp top-down shading. */
function drawBox3D(ctx, P, yaw, x0, x1, y0, y1, z0, z1, baseColor, round = 0, size = 0, seamAlpha = 0.22) {
  const r = Math.min(round, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2);
  x0 += r; x1 -= r; y0 += r; y1 -= r; z0 += r; z1 -= r;
  const projected = [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ].map(([x, y, z]) => P(x, y, z));
  const faces = [
    { idx: [0, 1, 2, 3], n: [0, 0, -1] },
    { idx: [4, 5, 6, 7], n: [0, 0, 1] },
    { idx: [0, 3, 7, 4], n: [-1, 0, 0] },
    { idx: [1, 2, 6, 5], n: [1, 0, 0] },
    { idx: [3, 2, 6, 7], n: [0, 1, 0] },
    { idx: [0, 1, 5, 4], n: [0, -1, 0] },
  ];
  const visible = faces
    .map((f) => {
      const wn = rotateY(f.n, yaw);
      if (wn[2] * COS_P + wn[1] * SIN_P <= -0.02) return null;
      const pts = f.idx.map((i) => projected[i]);
      return { pts, wn, isTop: f.n[1] === 1, depth: pts.reduce((s, p) => s + p.depth, 0) / 4 };
    })
    .filter(Boolean)
    .sort((a, b) => a.depth - b.depth);

  ctx.lineJoin = "round";
  for (const f of visible) {
    const c = shade(baseColor, f.wn);
    const ys = f.pts.map((p) => p.sy);
    const col = ctx.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys) + 1);
    col.addColorStop(0, rgb(c.map((v) => Math.min(255, v * (f.isTop ? 1.2 : 1.1)))));
    col.addColorStop(1, rgb(c.map((v) => v * (f.isTop ? 0.88 : 0.72))));
    fillPoly(ctx, f.pts, col, col, Math.max(0.8, 2 * r * size));
    if (seamAlpha > 0) {
      ctx.strokeStyle = `rgba(4, 10, 15, ${seamAlpha})`;
      ctx.lineWidth = Math.max(0.8, size * 0.008);
      ctx.stroke();
    }
  }
}

function drawShadow(ctx, x, y, rx, ry, alpha = 0.35) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(4,8,12,${alpha})`);
  g.addColorStop(0.68, `rgba(4,8,12,${alpha * 0.38})`);
  g.addColorStop(1, "rgba(4,8,12,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Softly pinched, shadowed throw pillow (solid or woven B&W diamond knit). */
function drawThrowPillow(ctx, P, size, lx, ly, lz, w, h, tiltZ, color, patterned = false) {
  const c = P(lx, ly, lz);
  const hw = w * size;
  const hh = h * size;
  ctx.save();
  ctx.translate(c.sx, c.sy);
  ctx.rotate(tiltZ);

  // Contact shadow tucked behind/under pillow
  ctx.fillStyle = "rgba(4, 8, 12, 0.42)";
  ctx.beginPath();
  ctx.ellipse(hw * 0.06, hh * 0.88, hw * 0.92, hh * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Softly pinched pillow contour
  ctx.beginPath();
  ctx.moveTo(-hw * 0.96, -hh * 0.9);
  ctx.quadraticCurveTo(0, -hh * 0.78, hw * 0.96, -hh * 0.9);
  ctx.quadraticCurveTo(hw * 0.86, 0, hw * 0.98, hh * 0.9);
  ctx.quadraticCurveTo(0, hh * 0.98, -hw * 0.98, hh * 0.9);
  ctx.quadraticCurveTo(-hw * 0.86, 0, -hw * 0.96, -hh * 0.9);
  ctx.closePath();

  const g = ctx.createLinearGradient(-hw * 0.7, -hh, hw * 0.8, hh);
  g.addColorStop(0, rgb(color.map((v) => Math.min(255, v * 1.24))));
  g.addColorStop(0.45, rgb(color));
  g.addColorStop(1, rgb(color.map((v) => v * 0.48)));
  ctx.fillStyle = g;
  ctx.fill();

  if (patterned) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#181d22";
    ctx.fillRect(-hw * 1.1, -hh * 1.1, hw * 2.2, hh * 2.2);
    ctx.strokeStyle = "rgba(236, 240, 244, 0.85)";
    ctx.lineWidth = Math.max(1.2, hw * 0.085);
    const step = Math.max(4.5, hw * 0.24);
    for (let py = -hh * 1.2; py < hh * 1.2; py += step) {
      for (let px = -hw * 1.2; px < hw * 1.2; px += step) {
        ctx.beginPath();
        ctx.moveTo(px, py - step * 0.34);
        ctx.lineTo(px + step * 0.34, py);
        ctx.lineTo(px, py + step * 0.34);
        ctx.lineTo(px - step * 0.34, py);
        ctx.closePath();
        ctx.stroke();
      }
    }
    const sh = ctx.createRadialGradient(-hw * 0.2, -hh * 0.25, hw * 0.1, 0, 0, hw * 1.3);
    sh.addColorStop(0, "rgba(255,255,255,0.16)");
    sh.addColorStop(0.65, "rgba(0,0,0,0.12)");
    sh.addColorStop(1, "rgba(0,0,0,0.58)");
    ctx.fillStyle = sh;
    ctx.fillRect(-hw * 1.2, -hh * 1.2, hw * 2.4, hh * 2.4);
    ctx.restore();
  } else {
    // Subtle fabric crease highlight across center
    ctx.save();
    ctx.clip();
    const hl = ctx.createRadialGradient(-hw * 0.25, -hh * 0.35, 1, 0, 0, hw * 1.25);
    hl.addColorStop(0, "rgba(255,255,255,0.22)");
    hl.addColorStop(0.6, "rgba(255,255,255,0)");
    hl.addColorStop(1, "rgba(0,0,0,0.34)");
    ctx.fillStyle = hl;
    ctx.fillRect(-hw * 1.2, -hh * 1.2, hw * 2.4, hh * 2.4);
    ctx.restore();
  }

  ctx.strokeStyle = "rgba(0,0,0,0.32)";
  ctx.lineWidth = Math.max(0.8, size * 0.008);
  ctx.stroke();
  ctx.restore();
}

/**
 * Reusable 3D Wide Low-Profile U-Shaped Modular Sectional Sofa.
 * Local axes: +x forward (toward viewer when yaw = -Math.PI / 2), +y up, +z left / -z right.
 */
export function drawSofa3D(ctx, {
  x,
  y,
  yaw = -Math.PI / 2,
  scale = 1,
  fabricColor = [19, 44, 58],
  cushionColor = [44, 72, 86],
  accentColor = [232, 72, 6],
  accentTopColor = [255, 104, 14],
  pillowColor = [252, 92, 12],
  woodColor = [110, 86, 62],
}) {
  const size = 140 * scale;
  const P = (lx, ly, lz) => project(lx, ly, lz, yaw, x, y, size);
  const box = (x0, x1, y0, y1, z0, z1, color, round = 0.045, seam = 0.22) =>
    drawBox3D(ctx, P, yaw, x0, x1, y0, y1, z0, z1, color, round, size, seam);

  // Ground contact shadows under all three wings
  drawShadow(ctx, x, y + 6 * scale, 3.2 * size, 0.34 * size, 0.52);
  const leftFoot = P(1.65, 0, 2.38);
  const rightFoot = P(1.65, 0, -2.38);
  drawShadow(ctx, leftFoot.sx, leftFoot.sy + 6 * scale, 1.12 * size, 0.24 * size, 0.56);
  drawShadow(ctx, rightFoot.sx, rightFoot.sy + 6 * scale, 1.12 * size, 0.24 * size, 0.56);

  // Slim tapered brass-wood legs
  const legs = [
    [-0.45, 2.74], [-0.45, 1.56], [-0.45, 0.0], [-0.45, -1.56], [-0.45, -2.74],
    [0.34, 1.56], [0.34, -1.56],
    [1.22, 2.9], [1.22, 1.64], [2.18, 2.9], [2.18, 1.64],
    [2.05, -1.62], [2.05, -2.86],
  ];
  for (const [lx, lz] of legs) {
    box(lx - 0.028, lx + 0.028, 0, 0.13, lz - 0.028, lz + 0.028, woodColor, 0.008, 0.1);
  }

  /* ---------- 1. Back / Center Section (3 sleek wide seats) ---------- */
  // Low frame base & slim back shell
  box(-0.52, 0.38, 0.12, 0.29, -2.8, 2.8, fabricColor, 0.03);
  box(-0.54, -0.34, 0.29, 0.66, -2.8, 2.8, fabricColor, 0.05);

  // Center 3 seat cushions
  for (const [za, zb] of [[0.56, 1.62], [-0.54, 0.54], [-1.62, -0.56]]) {
    box(-0.34, 0.42, 0.28, 0.42, za, zb, cushionColor, 0.048);
  }
  // Center 3 sleek rectangular back cushions (low enough so shelving niche shows cleanly!)
  for (const [za, zb] of [[0.57, 1.61], [-0.53, 0.53], [-1.61, -0.57]]) {
    box(-0.36, -0.1, 0.41, 0.77, za, zb, cushionColor, 0.068);
  }

  /* ---------- 2. Left Wing (Slate-teal corner + Sculpted Burnt-Orange Chaise) ---------- */
  box(-0.52, 1.18, 0.12, 0.29, 1.62, 2.8, fabricColor, 0.03);
  box(-0.52, 1.08, 0.29, 0.65, 2.52, 2.8, fabricColor, 0.05);
  // Corner & mid-left slate-teal seat cushions
  box(-0.34, 0.42, 0.28, 0.42, 1.63, 2.54, cushionColor, 0.048);
  box(0.43, 1.18, 0.28, 0.42, 1.63, 2.54, cushionColor, 0.048);
  // Left corner & side back cushions
  box(-0.35, -0.1, 0.41, 0.76, 1.64, 2.52, cushionColor, 0.065);
  box(-0.1, 0.94, 0.41, 0.73, 2.26, 2.56, cushionColor, 0.065);

  // Angled burnt-orange side armrest/backrest behind the tufted chaise
  box(0.86, 1.38, 0.28, 0.64, 2.56, 2.94, accentColor, 0.06, 0.16);
  // Sloped front transition wedge on orange armrest
  const arTop = [P(1.16, 0.62, 2.6), P(1.38, 0.62, 2.92), P(1.56, 0.44, 2.92), P(1.38, 0.44, 2.6)];
  fillPoly(ctx, arTop, "#e8500a", "rgba(120,30,0,0.3)", 1);

  // Prominent Front-Left Burnt-Orange Tufted Chaise / Ottoman
  // Deep burnt-orange lower tier
  box(1.18, 2.26, 0.12, 0.29, 1.6, 2.96, [172, 46, 2], 0.032, 0.18);
  // Bright plush quilted upper cushion
  box(1.17, 2.27, 0.28, 0.47, 1.59, 2.97, accentTopColor, 0.072, 0.14);

  // Realistic quilted tufting (soft pillowed highlights + deep dimples)
  const tuftXs = [1.44, 1.72, 2.0];
  const tuftZs = [1.88, 2.26, 2.64];
  ctx.save();
  // Soft diamond/grid creases
  ctx.strokeStyle = "rgba(130, 32, 0, 0.22)";
  ctx.lineWidth = Math.max(1, 1.2 * scale);
  for (const tx of tuftXs) {
    const a = P(tx, 0.474, 1.66);
    const b = P(tx, 0.474, 2.9);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }
  for (const tz of tuftZs) {
    const a = P(1.24, 0.474, tz);
    const b = P(2.2, 0.474, tz);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }
  // Subtle quilted puffs between tufts
  for (let i = 0; i < tuftXs.length - 1; i++) {
    for (let j = 0; j < tuftZs.length - 1; j++) {
      const mid = P((tuftXs[i] + tuftXs[i + 1]) / 2, 0.476, (tuftZs[j] + tuftZs[j + 1]) / 2);
      ctx.fillStyle = "rgba(255, 175, 95, 0.16)";
      ctx.beginPath();
      ctx.ellipse(mid.sx, mid.sy, 14 * scale, 5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Recessed tuft buttons
  for (const tx of tuftXs) {
    for (const tz of tuftZs) {
      const tp = P(tx, 0.475, tz);
      ctx.fillStyle = "rgba(115, 24, 0, 0.62)";
      ctx.beginPath();
      ctx.ellipse(tp.sx, tp.sy, 4.4 * scale, 2.0 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 190, 120, 0.24)";
      ctx.beginPath();
      ctx.ellipse(tp.sx, tp.sy + 1.4 * scale, 3.2 * scale, 1.0 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  /* ---------- 3. Right Wing (Slate-teal chaise & crisp wide square armrest) ---------- */
  box(-0.52, 2.12, 0.12, 0.29, -2.86, -1.62, fabricColor, 0.03);
  box(-0.52, 1.84, 0.29, 0.65, -2.86, -2.56, fabricColor, 0.05);
  // Right seat cushions
  box(-0.34, 0.42, 0.28, 0.42, -2.58, -1.63, cushionColor, 0.048);
  box(0.43, 1.22, 0.28, 0.42, -2.58, -1.63, cushionColor, 0.048);
  box(1.23, 1.84, 0.28, 0.42, -2.58, -1.63, cushionColor, 0.048);
  // Right corner & side back cushions
  box(-0.35, -0.1, 0.41, 0.76, -2.56, -1.64, cushionColor, 0.065);
  box(-0.1, 1.48, 0.41, 0.73, -2.58, -2.28, cushionColor, 0.065);
  // Crisp wide modern front-right armrest
  box(1.74, 2.16, 0.13, 0.5, -2.9, -1.6, [15, 36, 48], 0.042, 0.26);

  /* ---------- 4. Accent Throw Pillows (tucked naturally into corners) ---------- */
  // Left wing: vibrant orange, B&W woven diamond, teal accent
  drawThrowPillow(ctx, P, size, -0.02, 0.56, 1.84, 0.2, 0.19, -0.14, pillowColor, false);
  drawThrowPillow(ctx, P, size, 0.36, 0.54, 2.08, 0.18, 0.17, -0.22, [34, 42, 48], true);
  drawThrowPillow(ctx, P, size, 0.76, 0.52, 2.24, 0.17, 0.16, -0.16, [52, 92, 108], false);

  // Center-right: bright burnt-orange accent pillow
  drawThrowPillow(ctx, P, size, -0.04, 0.56, -1.24, 0.2, 0.19, 0.07, pillowColor, false);

  // Right wing: bright orange, B&W woven diamond, teal accent
  drawThrowPillow(ctx, P, size, 0.26, 0.56, -1.9, 0.2, 0.19, 0.14, pillowColor, false);
  drawThrowPillow(ctx, P, size, 0.72, 0.54, -2.12, 0.18, 0.17, 0.2, [34, 42, 48], true);
  drawThrowPillow(ctx, P, size, 1.2, 0.51, -2.26, 0.17, 0.16, 0.15, [52, 92, 108], false);
}

/** Reusable 3D Mobile Phone model resting on a surface. */
export function drawPhone3D(ctx, {
  x,
  y,
  yaw = -Math.PI * 0.42,
  scale = 1,
  tilt = 0,
  notified = false,
  pulsePhase = 0,
  vibratePhase = 0,
}) {
  const size = 140 * scale;
  const vibAmp =
    vibratePhase > 0 && vibratePhase < 1
      ? Math.sin(vibratePhase * Math.PI * 12) * (1 - vibratePhase)
      : 0;
  const vibX = x + vibAmp * 2.4 * scale;
  const vibYaw = yaw + vibAmp * 0.028;

  const tiltAngle = tilt * 1.02;
  const cosT = Math.cos(tiltAngle);
  const sinT = Math.sin(tiltAngle);
  const P = (lx, ly, lz) => {
    if (!tiltAngle) return project(lx, ly, lz, vibYaw, vibX, y, size);
    const dy = ly - 0.016;
    const ty = 0.016 + dy * cosT - lz * sinT;
    const tz = dy * sinT + lz * cosT;
    return project(lx, ty, tz, vibYaw, vibX, y, size);
  };
  const quad = (x0, x1, y0, z0, z1 = -z0) => {
    const za = Math.min(z0, z1);
    const zb = Math.max(z0, z1);
    return [P(x0, y0, za), P(x1, y0, za), P(x1, y0, zb), P(x0, y0, zb)];
  };

  if (notified) {
    const c = P(0, 0.036, 0);
    const glowR = 0.46 * size;
    const g = ctx.createRadialGradient(c.sx, c.sy, 0, c.sx, c.sy, glowR);
    g.addColorStop(0, "rgba(255, 138, 60, 0.48)");
    g.addColorStop(0.5, "rgba(249, 115, 22, 0.16)");
    g.addColorStop(1, "rgba(249, 115, 22, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.sx, c.sy, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Single expanding notification ripple (plays once)
    if (pulsePhase > 0 && pulsePhase < 1) {
      const r = (0.14 + pulsePhase * 0.36) * size;
      ctx.strokeStyle = `rgba(255, 175, 110, ${(1 - pulsePhase) * 0.85})`;
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.ellipse(c.sx, c.sy, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.lineJoin = "round";
  if (tilt < 0.15) {
    fillPoly(ctx, quad(-0.16, 0.175, 0, -0.265, 0.265), "rgba(6, 10, 14, 0.32)", "rgba(6, 10, 14, 0.16)", 4 * scale);
    fillPoly(ctx, quad(-0.146, 0.154, 0, -0.248, 0.248), "rgba(4, 8, 12, 0.52)", "rgba(4, 8, 12, 0.36)", 1.5 * scale);
  }

  // Titanium/graphite phone chassis
  if (tilt < 0.15) {
    drawBox3D(ctx, P, vibYaw, -0.142, 0.142, 0, 0.03, -0.242, 0.242, [34, 38, 46], 0.012, size, 0.1);
  } else {
    fillPoly(ctx, quad(-0.142, 0.142, 0.016, -0.242, 0.242), "#22262e", "#111317", 1.8 * scale);
  }

  // OLED screen surface
  const screenPts = quad(-0.124, 0.124, 0.032, -0.22, 0.22);
  if (notified) {
    const topP = P(0, 0.032, -0.22);
    const botP = P(0, 0.032, 0.22);
    const wallG = ctx.createLinearGradient(topP.sx, topP.sy, botP.sx, botP.sy);
    wallG.addColorStop(0, "#3a3519");
    wallG.addColorStop(0.45, "#1b1918");
    wallG.addColorStop(1, "#0f1722");
    fillPoly(ctx, screenPts, wallG);

    // Lock screen clock hint
    fillPoly(ctx, quad(-0.045, 0.045, 0.033, -0.145, -0.108), "rgba(244, 237, 228, 0.72)");

    // Dark glassmorphic notification banner matching lock screen UI
    fillPoly(
      ctx,
      quad(-0.106, 0.106, 0.034, -0.045, 0.045),
      "rgba(26, 24, 22, 0.94)",
      "rgba(255, 255, 255, 0.16)",
      0.8 * scale
    );
    const badge = P(-0.068, 0.035, 0);
    ctx.fillStyle = "#10a392";
    ctx.beginPath();
    ctx.arc(badge.sx, badge.sy, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    fillPoly(ctx, quad(-0.035, 0.075, 0.035, -0.022, -0.006), "rgba(237, 228, 218, 0.9)");
    fillPoly(ctx, quad(-0.035, 0.055, 0.035, 0.008, 0.022), "rgba(220, 211, 201, 0.58)");
  } else {
    fillPoly(ctx, screenPts, "#0a0d12");
  }

  // Punch-hole camera & subtle OLED glass reflection
  const cam = P(0, 0.035, -0.196);
  ctx.fillStyle = "#05070a";
  ctx.beginPath();
  ctx.arc(cam.sx, cam.sy, 1.4 * scale, 0, Math.PI * 2);
  ctx.fill();
  fillPoly(ctx, [screenPts[0], P(0.03, 0.033, -0.22), P(-0.06, 0.033, 0.22), screenPts[3]], "rgba(255,255,255,0.06)");
}

/* ------------------------------------------------------------------ */
/*  Room helpers                                                       */
/* ------------------------------------------------------------------ */

/** Design space is 1440x900, scaled to "cover" the canvas. */
function makeKit(c, wCss, hCss) {
  const isPortrait = wCss < hCss * 1.1;
  const s = isPortrait
    ? Math.max(wCss / 920, hCss / 1280)
    : Math.max(wCss / 1440, hCss / 900);
  const ox = (wCss - 1440 * s) / 2;
  const oy = isPortrait ? hCss * 0.38 - 520 * s : (hCss - 900 * s) / 2;
  const X = (wx) => ox + wx * s;
  const Y = (wy) => oy + wy * s;
  const rect = (x, y, w, h, fill) => {
    c.fillStyle = fill;
    c.fillRect(X(x), Y(y), w * s, h * s);
  };
  const oval = (x, y, rx, ry, fill, angle = 0) => {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(X(x), Y(y), rx * s, ry * s, angle, 0, Math.PI * 2);
    c.fill();
  };
  const poly = (points, fill, stroke = null, lw = 1) => {
    fillPoly(c, points.map(([px, py]) => ({ sx: X(px), sy: Y(py) })), fill, stroke, lw * s);
  };
  const lin = (x0, y0, x1, y1, stops) => {
    const g = c.createLinearGradient(X(x0), Y(y0), X(x1), Y(y1));
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
  };
  const rad = (x, y, r0, r1, stops) => {
    const g = c.createRadialGradient(X(x), Y(y), r0 * s, X(x), Y(y), r1 * s);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
  };
  return { s, ox, oy, X, Y, rect, oval, poly, lin, rad };
}

const blurred = (c, px, fn) => {
  if (typeof c.filter === "string") {
    c.filter = `blur(${px}px)`;
    fn();
    c.filter = "none";
  } else {
    fn();
  }
};

/** Large-format matte grey stone tiles in true 1-point perspective with window sheen. */
function paintFloor(c, k, wCss, hCss) {
  const { X, Y, s, poly, lin, oval } = k;
  const vx = 720, vy = 375, H = 525;
  const rnd = rng(42);
  const tiles = [
    [104, 112, 120], [94, 102, 110], [114, 122, 130],
    [88, 96, 104], [108, 116, 124], [98, 106, 114],
  ];
  const pt = (xb, z) => {
    const y = vy + H / z;
    const f = (y - vy) / H;
    return { sx: X(vx + (xb - vx) * f), sy: Y(y) };
  };

  c.save();
  c.beginPath();
  c.rect(0, Y(538), wCss, hCss - Y(538));
  c.clip();
  c.fillStyle = "#2b323a";
  c.fillRect(0, Y(538), wCss, hCss - Y(538));
  c.lineJoin = "miter";

  const TILE_W = 245;
  const TILE_D = 0.52;
  let colIdx = 0;
  for (let xb = -1225; xb < 2695; xb += TILE_W) {
    const stagger = (colIdx++ % 2) * (TILE_D * 0.5);
    for (let z0 = 0.48 - stagger; z0 < 3.4; z0 += TILE_D) {
      const za = Math.max(z0, 0.48);
      const zb = z0 + TILE_D;
      if (zb <= za) continue;

      const base = tiles[Math.floor(rnd() * tiles.length)];
      const jitter = 0.92 + rnd() * 0.16;
      const depthFade = clamp(1.18 - (za + zb) * 0.15, 0.52, 1.1);
      const near = base.map((v) => Math.min(255, v * jitter * depthFade * 1.06));
      const far = base.map((v) => v * jitter * depthFade * 0.86);

      const p00 = pt(xb, zb), p10 = pt(xb + TILE_W, zb);
      const p11 = pt(xb + TILE_W, za), p01 = pt(xb, za);
      const g = c.createLinearGradient(0, p00.sy, 0, p01.sy);
      g.addColorStop(0, rgb(far));
      g.addColorStop(1, rgb(near));
      fillPoly(c, [p00, p10, p11, p01], g, "rgba(26,31,37,0.72)", 1.3 * s);

      // Subtle mottled concrete cloud inside tile
      if (rnd() > 0.35) {
        const mx = (p00.sx + p10.sx + p11.sx + p01.sx) / 4;
        const my = (p00.sy + p10.sy + p11.sy + p01.sy) / 4;
        const radW = Math.max(8, Math.abs(p11.sx - p01.sx) * 0.35);
        const radH = Math.max(4, Math.abs(p01.sy - p00.sy) * 0.32);
        c.fillStyle = rnd() > 0.5 ? "rgba(230,240,250,0.035)" : "rgba(18,22,28,0.045)";
        c.beginPath();
        c.ellipse(mx, my, radW, radH, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
  }

  // Cool daylight reflection sweeping from left industrial window across floor tiles
  c.save();
  c.globalCompositeOperation = "screen";
  poly(
    [[0, 540], [560, 540], [660, 900], [0, 900]],
    lin(20, 620, 540, 760, [
      [0, "rgba(175,222,248,0.34)"],
      [0.35, "rgba(145,195,225,0.16)"],
      [1, "rgba(120,165,195,0)"],
    ])
  );
  // Subtle warm bounce from the right LED cove
  poly(
    [[1020, 540], [1440, 540], [1440, 900], [920, 900]],
    lin(1440, 660, 980, 760, [
      [0, "rgba(255,155,68,0.16)"],
      [1, "rgba(255,155,68,0)"],
    ])
  );
  // Subtle orange reflection on the glossy stone tile directly under the orange chaise
  oval(240, 742, 130, 26, "rgba(255,92,16,0.12)");
  c.restore();

  // Floor depth shadow near back wall
  c.fillStyle = lin(0, 538, 0, 625, [[0, "rgba(6,10,14,0.68)"], [1, "rgba(6,10,14,0)"]]);
  c.fillRect(0, Y(538), wCss, 87 * s);
  c.restore();
}

/** Everything that never animates, painted once into a cache. */
function paintStatic(c, wCss, hCss) {
  const k = makeKit(c, wCss, hCss);
  const { s, X, Y, rect, oval, poly, lin, rad } = k;

  // Room perspective corners:
  // Back wall: x 295..1065, y 202..540
  const bx0 = 295, bx1 = 1065, by0 = 202, by1 = 540;

  /* ---------- 1. Dark Exposed-Beam Ceiling ---------- */
  c.fillStyle = "#05080b";
  c.fillRect(0, 0, wCss, Y(by0 + 20));

  // Perspective longitudinal ceiling beams
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    const xTop = lerp(35, 1405, t);
    const xBack = lerp(bx0, bx1, t);
    poly(
      [[xTop - 16, 0], [xTop + 16, 0], [xBack + 7, by0], [xBack - 7, by0]],
      "#0a0f14",
      "rgba(56,74,92,0.22)",
      1
    );
  }
  // Horizontal cross beams + small dark ceiling spotlights
  for (const [cy, h] of [[24, 18], [94, 15], [152, 11]]) {
    const frac = cy / by0;
    const lx = lerp(0, bx0, frac);
    const rx = lerp(1440, bx1, frac);
    rect(lx, cy, rx - lx, h, "#090d12");
    rect(lx, cy + h - 1.5, rx - lx, 1.5, "rgba(255,255,255,0.06)");
  }
  // Small dark architectural downlights on ceiling beams
  for (const [sx, sy] of [[575, 154], [845, 154], [520, 98], [900, 98]]) {
    rect(sx - 5, sy, 10, 16, "#141a21");
    oval(sx, sy + 16, 5, 2, "rgba(255,210,150,0.35)");
  }

  /* ---------- 2. Back Wall (Textured Petrol-Blue Left + Fluted Charcoal Right) ---------- */
  // Left architectural dark petrol-blue concrete/plaster wall (x: 295..615)
  rect(
    bx0, by0, 320, by1 - by0,
    lin(bx0, by0, 615, by1, [[0, "#122938"], [0.5, "#19374a"], [1, "#0d1f2b"]])
  );
  // Subtle Venetian plaster / concrete mottling
  const wr = rng(77);
  c.save();
  c.beginPath();
  c.rect(X(bx0), Y(by0), 320 * s, (by1 - by0) * s);
  c.clip();
  for (let i = 0; i < 42; i++) {
    const mx = bx0 + wr() * 320;
    const my = by0 + wr() * (by1 - by0);
    oval(mx, my, 24 + wr() * 56, 18 + wr() * 44, wr() > 0.5 ? "rgba(110,175,205,0.035)" : "rgba(4,10,16,0.06)");
  }
  c.restore();

  // Crisp vertical architectural panel seams
  for (const sx of [402, 512]) {
    rect(sx, by0, 1.8, by1 - by0, "rgba(4,9,14,0.48)");
    rect(sx + 1.8, by0, 1.2, by1 - by0, "rgba(120,180,210,0.09)");
  }
  // Cool window light bounce across left back wall
  c.save();
  c.globalCompositeOperation = "screen";
  rect(
    bx0, by0, 315, by1 - by0,
    rad(335, 360, 10, 320, [[0, "rgba(115,190,225,0.18)"], [1, "rgba(115,190,225,0)"]])
  );
  c.restore();

  // Right-center fluted dark charcoal wall (x: 615..1065)
  rect(615, by0, bx1 - 615, by1 - by0, "#0e1217");
  for (let fx = 618; fx < bx1; fx += 6.5) {
    rect(fx, by0, 2.8, by1 - by0, "rgba(255,255,255,0.028)");
    rect(fx + 2.8, by0, 2, by1 - by0, "rgba(0,0,0,0.38)");
  }

  /* ---------- 3. Recessed Amber-Backlit Shelving Niche (Unobstructed above sofa!) ---------- */
  const nx = 634, ny = 342, nw = 382, nh = 148;
  // Outer recessed dark frame
  rect(nx - 4, ny - 4, nw + 8, nh + 8, "#070a0e");
  rect(nx, ny, nw, nh, "#16181c");

  // Warm orange-amber LED wash inside left & right alcoves
  const splitX = nx + 196;
  for (const [ax, aw] of [[nx, 192], [splitX + 6, nw - 202]]) {
    rect(
      ax, ny, aw, nh,
      lin(0, ny, 0, ny + nh, [
        [0, "#ffb03a"],
        [0.14, "#f0720c"],
        [0.44, "#7a350a"],
        [0.78, "#281710"],
        [1, "#141418"],
      ])
    );
    // Glowing concealed LED tube strip at top of each alcove
    rect(ax + 4, ny + 2, aw - 8, 4.5, "#ffe9b8");
  }
  // Center vertical divider
  rect(splitX, ny, 6, nh, "#10141a");

  // Left alcove: upper horizontal shelf + dark ceramic vase + middle books + lower shelf
  rect(nx, ny + 48, 192, 5.5, "#2b3038");
  rect(nx, ny + 53.5, 192, 10, lin(0, ny + 53.5, 0, ny + 63.5, [[0, "rgba(0,0,0,0.52)"], [1, "rgba(0,0,0,0)"]]));
  // Dark round ceramic vase on upper left shelf
  oval(nx + 168, ny + 36, 11, 12, "#13161b");
  rect(nx + 163, ny + 22, 10, 7, "#13161b");
  oval(nx + 164, ny + 33, 3, 4.5, "rgba(255,180,95,0.28)");

  // Books on middle shelf (clearly visible above sofa!)
  const books = [
    [nx + 18, 9, 27, "#252b33"], [nx + 29, 8, 30, "#cfc5b6"], [nx + 39, 10, 25, "#1d2229"],
    [nx + 51, 8, 28, "#824b28"], [nx + 61, 9, 24, "#dcd0be"],
  ];
  for (const [bx, bw, bh, col] of books) {
    rect(bx, ny + 96 - bh, bw, bh, col);
  }
  // Leaning book & small dark vessel
  poly([[nx + 74, ny + 96], [nx + 82, ny + 96], [nx + 92, ny + 70], [nx + 84, ny + 70]], "#363e48");
  oval(nx + 114, ny + 86, 8, 10, "#161a20");
  // Lower shelf
  rect(nx, ny + 96, 192, 5, "#22272e");
  oval(nx + 96, ny + 132, 16, 6, "#9c4b1a");

  // Right alcove: lower dark cabinet + framed abstract red/orange art + decor
  rect(splitX + 54, ny + 96, 126, 52, "#131b23");
  rect(splitX + 54, ny + 96, 126, 2, "rgba(255,185,105,0.22)");
  for (let i = 0; i < 5; i++) {
    rect(splitX + 64 + i * 8, ny + 112, 6, 28, i % 2 ? "#cfc7bc" : "#2a313a");
  }
  // Framed dark red-orange abstract artwork
  rect(splitX + 94, ny + 38, 52, 58, "#0e1115");
  rect(splitX + 98, ny + 42, 44, 50, lin(0, ny + 42, 0, ny + 92, [[0, "#8a2414"], [1, "#2a1210"]]));
  oval(splitX + 124, ny + 63, 13, 14, "#e04c18");
  oval(splitX + 112, ny + 73, 10, 11, "#181518");
  // Small amber bottle & sculpture beside frame
  rect(splitX + 74, ny + 72, 8, 24, "#c27024");
  rect(splitX + 154, ny + 64, 10, 32, "#242a32");

  // Soft amber glow spilling softly onto fluted wall around niche
  c.save();
  c.globalCompositeOperation = "screen";
  rect(
    nx - 24, ny - 24, nw + 48, nh + 36,
    rad(nx + nw / 2, ny + 40, 20, 240, [[0, "rgba(255,135,35,0.16)"], [1, "rgba(255,135,35,0)"]])
  );
  c.restore();

  /* ---------- 4. Left Wall & Tall Recessed Industrial Window ---------- */
  poly(
    [[0, 0], [bx0, by0], [bx0, by1], [0, 620]],
    lin(0, 300, bx0, 300, [[0, "#08131c"], [0.55, "#112838"], [1, "#0a1721"]])
  );

  // Recessed tall industrial window opening
  const wPoly = [[60, 142], [225, 224], [225, 558], [60, 594]];
  c.save();
  c.beginPath();
  wPoly.forEach(([px, py], i) => (i ? c.lineTo(X(px), Y(py)) : c.moveTo(X(px), Y(py))));
  c.closePath();
  c.clip();

  // Bright daylight sky + faint architectural tower + greenery outside
  rect(55, 135, 180, 470, lin(0, 140, 0, 580, [[0, "#e2f2fa"], [0.55, "#f7fcff"], [1, "#d2e0e6"]]));
  rect(98, 330, 38, 140, "#b8cdd8");
  oval(86, 488, 46, 54, "#8da896");
  oval(152, 506, 40, 46, "#7a9685");
  rect(55, 534, 180, 70, "#b8c6cc");
  c.restore();

  // Deep petrol-blue window reveal (right & top inside recess)
  poly(
    [[162, 194], [225, 224], [225, 558], [162, 574]],
    lin(162, 0, 225, 0, [[0, "#1c4257"], [1, "#0b1a25"]])
  );
  poly([[60, 142], [225, 224], [162, 194], [60, 158]], "#0d202d");

  // Crisp black industrial window mullions & transoms
  poly([[124, 174], [134, 179], [134, 580], [124, 584]], "#080c10");
  poly([[60, 318], [166, 346], [166, 355], [60, 329]], "#080c10");
  poly([[60, 476], [166, 482], [166, 490], [60, 486]], "#080c10");
  poly(wPoly, "rgba(0,0,0,0)", "#070b0f", 6);

  /* ---------- 5. Right Wall (Fluted Charcoal + Flush Door + Warm LED Cove) ---------- */
  poly(
    [[bx1, by0], [1440, 118], [1440, 622], [bx1, by1]],
    lin(bx1, 0, 1440, 0, [[0, "#12161c"], [0.5, "#192029"], [1, "#0d1116"]])
  );

  c.save();
  c.beginPath();
  c.moveTo(X(bx1), Y(by0));
  c.lineTo(X(1440), Y(118));
  c.lineTo(X(1440), Y(622));
  c.lineTo(X(bx1), Y(by1));
  c.closePath();
  c.clip();

  // Perspective vertical flutes along right wall
  for (let i = 0; i < 40; i++) {
    const t = Math.pow(i / 39, 1.35);
    const fx = lerp(bx1, 1440, t);
    const fw = lerp(3.4, 10.5, t);
    rect(fx, 110, fw * 0.45, 520, "rgba(255,255,255,0.032)");
    rect(fx + fw * 0.45, 110, fw * 0.55, 520, "rgba(0,0,0,0.44)");
  }

  // Tall flush architectural door on right wall
  poly([[1198, 250], [1248, 234], [1248, 576], [1198, 562]], "#11161d", "#05070a", 2.8);
  // Sleek metallic door handle
  rect(1233, 444, 13, 2.8, "#7e8a96");
  rect(1243, 436, 2.4, 17, "#6c7682");

  // Warm amber-orange LED cove wash cascading down the fluted wall
  c.save();
  c.globalCompositeOperation = "screen";
  poly(
    [[bx1, by0], [1440, 118], [1440, 425], [bx1, 375]],
    lin(1240, 155, 1240, 415, [
      [0, "rgba(255,172,78,0.78)"],
      [0.2, "rgba(255,122,32,0.38)"],
      [0.58, "rgba(230,90,15,0.1)"],
      [1, "rgba(230,90,15,0)"],
    ])
  );
  c.restore();
  c.restore();

  // Bright warm LED cove strip line along top edge of right wall
  c.save();
  c.strokeStyle = "#ffebc2";
  c.lineWidth = 4.4 * s;
  c.lineCap = "round";
  c.shadowColor = "#ff8c24";
  c.shadowBlur = 18 * s;
  c.beginPath();
  c.moveTo(X(bx1 + 2), Y(by0 + 2));
  c.lineTo(X(1440), Y(120));
  c.stroke();
  c.restore();

  /* ---------- 6. Dual Linear Suspended Ceiling LED Bars ---------- */
  const drawLedBar = (x0, x1, yBar, thickness, glowR) => {
    c.strokeStyle = "rgba(130,150,170,0.2)";
    c.lineWidth = 1.1 * s;
    for (const wx of [x0 + 38, x1 - 38]) {
      c.beginPath();
      c.moveTo(X(wx), 0);
      c.lineTo(X(wx), Y(yBar));
      c.stroke();
    }
    c.save();
    c.globalCompositeOperation = "screen";
    blurred(c, glowR * s, () => {
      rect(x0 - 16, yBar - thickness * 1.5, x1 - x0 + 32, thickness * 4.2, "rgba(255,182,98,0.5)");
    });
    c.restore();
    rect(x0, yBar, x1 - x0, thickness, "#fff6e2");
    rect(x0, yBar + thickness, x1 - x0, 1.4, "#ffae4e");
  };

  drawLedBar(568, 872, 206, 3.6, 7);
  drawLedBar(464, 976, 114, 5.0, 10);

  /* ---------- 7. Expansive Perspective Stone Tiled Floor ---------- */
  paintFloor(c, k, wCss, hCss);

  /* ---------- 8. Distressed Vintage Persian Area Rug ---------- */
  const rugPts = [[470, 616], [970, 616], [1110, 728], [330, 728]];
  // Rug contact shadow
  poly([[466, 620], [974, 620], [1118, 734], [322, 734]], "rgba(4,8,12,0.48)");
  // Base warm oatmeal/cream weave
  poly(
    rugPts,
    lin(720, 616, 720, 728, [
      [0, "#c6b59e"],
      [0.48, "#dac8b0"],
      [1, "#bfa88c"],
    ]),
    "#8e7a64",
    1.8
  );

  c.save();
  c.beginPath();
  rugPts.forEach(([px, py], i) => (i ? c.lineTo(X(px), Y(py)) : c.moveTo(X(px), Y(py))));
  c.closePath();
  c.clip();

  // Intricate distressed borders
  poly([[492, 626], [948, 626], [1068, 716], [372, 716]], "rgba(135,112,92,0.18)", "rgba(104,90,78,0.46)", 1.8);
  poly([[516, 634], [924, 634], [1028, 708], [412, 708]], "rgba(238,224,202,0.36)", "rgba(154,124,92,0.36)", 1.4);

  // Distressed vintage warm ochre + slate-grey medallion & organic mottling
  oval(720, 672, 240, 32, "rgba(196,144,92,0.24)");
  oval(720, 672, 168, 23, "rgba(112,122,130,0.22)");
  oval(720, 672, 98, 13, "rgba(242,228,206,0.46)");

  const rr = rng(108);
  // Subtle organic distressed Persian motif speckles
  for (let i = 0; i < 110; i++) {
    const rx = 355 + rr() * 730;
    const ry = 622 + rr() * 100;
    const rw = 8 + rr() * 26;
    const rh = 2 + rr() * 5;
    const col = i % 3 === 0
      ? "rgba(182,126,74,0.12)"
      : i % 3 === 1
        ? "rgba(92,102,110,0.11)"
        : "rgba(245,235,218,0.16)";
    oval(rx, ry, rw, rh, col);
  }
  for (let ry = 618; ry < 728; ry += 2.8) {
    rect(330, ry, 780, 1, `rgba(88,70,52,${0.04 + rr() * 0.05})`);
  }
  // Directional room lighting gradient across rug
  poly(
    rugPts,
    lin(330, 672, 1110, 672, [
      [0, "rgba(215,238,255,0.16)"],
      [0.5, "rgba(255,245,228,0.05)"],
      [1, "rgba(255,175,105,0.12)"],
    ])
  );
  c.restore();
}

/* Cached static layer ------------------------------------------------ */
let staticCache = { key: "", canvas: null };

function getStatic(ctx, wCss, hCss) {
  if (typeof document === "undefined") return null;
  const t = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  const dpr = Math.max(1, (t && t.a) || 1);
  const key = `${wCss}x${hCss}@${dpr}`;
  if (staticCache.key !== key || !staticCache.canvas) {
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(wCss * dpr));
    cv.height = Math.max(1, Math.round(hCss * dpr));
    const c = cv.getContext("2d");
    c.scale(dpr, dpr);
    paintStatic(c, wCss, hCss);
    staticCache = { key, canvas: cv };
  }
  return staticCache.canvas;
}

let grain = null;

/** Round matte-black wireframe coffee table with sculptural ceramic vase & decor. */
function drawCoffeeTable(ctx, k, cx, cy, s) {
  const { X, Y, oval, lin } = k;
  const tx = X(cx);
  const ty = Y(cy);

  // Realistic grounded shadow on the rug
  drawShadow(ctx, tx, ty + 54 * s, 114 * s, 26 * s, 0.48);

  // Slim matte-black wireframe legs + crossed bottom X-brace
  ctx.save();
  ctx.strokeStyle = "#101318";
  ctx.lineWidth = 2.4 * s;
  ctx.lineCap = "round";
  const topY = ty + 6 * s;
  const botY = ty + 54 * s;
  const legs = [
    [-80, 0, -76, 47],
    [80, 0, 76, 47],
    [-44, 11, -40, 56],
    [44, 11, 40, 56],
  ];
  for (const [x0, y0, x1, y1] of legs) {
    ctx.beginPath();
    ctx.moveTo(tx + x0 * s, topY + y0 * s);
    ctx.lineTo(tx + x1 * s, topY + y1 * s);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(tx - 76 * s, botY - 1 * s);
  ctx.lineTo(tx + 40 * s, botY + 8 * s);
  ctx.moveTo(tx + 76 * s, botY - 1 * s);
  ctx.lineTo(tx - 40 * s, botY + 8 * s);
  ctx.stroke();
  ctx.restore();

  // Matte-black tabletop rim & surface
  oval(cx, cy + 5, 106, 21, "#0b0e12");
  oval(
    cx, cy, 106, 20,
    lin(cx - 106, cy - 20, cx + 106, cy + 20, [
      [0, "#313840"],
      [0.45, "#21262c"],
      [1, "#13161b"],
    ])
  );
  // Crisp rim specular highlight
  ctx.save();
  ctx.strokeStyle = "rgba(215,232,246,0.18)";
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.ellipse(tx, ty, 105 * s, 19.5 * s, 0, Math.PI * 1.04, Math.PI * 1.96);
  ctx.stroke();
  ctx.restore();

  // Decor: flat ceramic tray/coaster stack on right
  oval(cx + 36, cy + 1, 23, 5.8, "#16191e");
  oval(cx + 36, cy - 2, 22, 5.2, "#dcd5c9");
  oval(cx + 36, cy - 4, 19.5, 4.4, "#282c33");

  // Decor: sculptural cream ceramic vase with dark dried botanical twigs
  oval(cx - 16, cy + 3, 18, 5, "rgba(0,0,0,0.48)");
  ctx.save();
  ctx.strokeStyle = "#2d241e";
  ctx.lineWidth = 1.25 * s;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(X(cx - 16), Y(cy - 18));
    ctx.quadraticCurveTo(X(cx - 14 + i * 7), Y(cy - 33), X(cx - 10 + i * 11), Y(cy - 42 - Math.abs(i) * 3));
    ctx.stroke();
  }
  ctx.restore();
  oval(
    cx - 16, cy - 12, 15.5, 14.5,
    lin(cx - 32, cy - 24, cx, cy, [
      [0, "#f4eee4"],
      [0.52, "#cfc5b6"],
      [1, "#72685e"],
    ])
  );
  oval(cx - 16, cy - 24, 5.5, 2.2, "#3e352e");

  // Small bronze/amber accent cup beside vase
  oval(cx + 3, cy - 4, 8.5, 9.5, lin(cx - 5, cy - 12, cx + 11, cy + 4, [[0, "#cf9f74"], [1, "#4e3622"]]));
}

/** Full-screen 3D Living Room scene. Pass time (seconds) to animate. */
export function drawResidentHome3D(ctx, wCss, hCss, {
  notified = false, pulsePhase = 0, vibratePhase = 0, phoneAction = 0, time = 0,
} = {}) {
  const cached = getStatic(ctx, wCss, hCss);
  if (cached) ctx.drawImage(cached, 0, 0, wCss, hCss);
  else paintStatic(ctx, wCss, hCss);

  const k = makeKit(ctx, wCss, hCss);
  const { s, X, Y, oval, poly, lin } = k;

  /* ---------- Subtle animated window daylight beam & floating motes ---------- */
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const ledPulse = 0.05 + 0.025 * Math.sin(time * 1.4);
  poly(
    [[130, 210], [450, 680], [210, 730], [100, 540]],
    lin(120, 240, 380, 700, [
      [0, `rgba(190,228,250,${0.12 + ledPulse * 0.3})`],
      [1, "rgba(190,228,250,0)"],
    ])
  );
  for (let i = 0; i < 14; i++) {
    const r1 = (i * 0.6180339) % 1;
    const r2 = (i * 0.7548776) % 1;
    const t = (r1 + time * 0.01 * (0.6 + r2)) % 1;
    const px = lerp(115, 410, t) + Math.sin(time * 0.6 + i) * 5;
    const py = lerp(240, 670, t) + Math.cos(time * 0.5 + i) * 4;
    oval(px, py, 1 + r1 * 1.3, 1 + r1 * 1.3, `rgba(215,240,255,${Math.sin(Math.PI * t) * 0.38})`);
  }
  ctx.restore();

  /* ---------- Wide Low-Profile U-Shaped Sectional, Resident Man & Phone ---------- */
  const sofaYaw = -Math.PI / 2;
  const sofaScale = 1.24 * s;
  const sofaX = X(720);
  const sofaY = Y(596);

  drawSofa3D(ctx, { x: sofaX, y: sofaY, yaw: sofaYaw, scale: sofaScale });

  // Man seated naturally on the center cushion, phone resting beside him within arm's reach
  const manPos = project(0.05, 0, 0.42, sofaYaw, sofaX, sofaY, 140 * sofaScale);
  const manScale = 1.16 * s;
  const manSize = 140 * manScale;
  const seat = project(0.14, 0.422, -0.18, sofaYaw, sofaX, sofaY, 140 * sofaScale);
  const phoneTarget = {
    ux: (seat.sx - manPos.sx) / manSize,
    uy: (manPos.sy - seat.sy) / (COS_P * manSize),
  };

  drawResidentMan3D(ctx, {
    x: manPos.sx,
    y: manPos.sy,
    yaw: sofaYaw + 0.05,
    scale: manScale,
    pose: "seated",
    headTurn: notified ? 1 : 0,
    phoneAction,
    phoneTarget,
    time,
  });

  // Phone rests on cushion until hand reaches it (0.34), then follows hand arc up to viewing pose
  const smooth01 = (v) => {
    const t = clamp(v, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const liftT = smooth01((phoneAction - 0.34) / 0.36);
  const tapT = phoneAction > 0.76 ? Math.sin(clamp((phoneAction - 0.76) / 0.2, 0, 1) * Math.PI) : 0;
  const holdUx = 0.38;
  const holdUy = 0.94 - tapT * 0.018;
  const phoneUx = lerp(phoneTarget.ux, holdUx, liftT);
  const phoneUy = lerp(phoneTarget.uy, holdUy, liftT) + Math.sin(liftT * Math.PI) * 0.06;

  drawPhone3D(ctx, {
    x: manPos.sx + phoneUx * manSize,
    y: manPos.sy - phoneUy * COS_P * manSize,
    yaw: lerp(sofaYaw - 0.16, sofaYaw + 0.22, liftT),
    tilt: liftT,
    scale: 0.88 * s,
    notified,
    pulsePhase,
    vibratePhase,
  });

  /* ---------- Round Matte-Black Coffee Table (centered on rug) ---------- */
  drawCoffeeTable(ctx, k, 720, 636, s);

  /* ---------- Cinematic Film Grade: fine grain & dark vignette ---------- */
  if (typeof document !== "undefined") {
    if (!grain) {
      grain = document.createElement("canvas");
      grain.width = grain.height = 128;
      const g = grain.getContext("2d");
      for (let i = 0; i < 4200; i++) {
        g.fillStyle = i % 2 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.05)";
        g.fillRect((i * 73 + ((i * i) % 97)) % 128, (i * 151 + ((i * i) % 89)) % 128, 1, 1);
      }
    }
    ctx.fillStyle = ctx.createPattern(grain, "repeat");
    ctx.fillRect(0, 0, wCss, hCss);
  }

  const vg = ctx.createRadialGradient(
    wCss / 2, hCss * 0.52, Math.min(wCss, hCss) * 0.36,
    wCss / 2, hCss * 0.52, Math.hypot(wCss, hCss) * 0.62
  );
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(3,6,10,0.44)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, wCss, hCss);
}
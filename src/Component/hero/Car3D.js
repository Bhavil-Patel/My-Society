/**
 * Premium luxury-sedan renderer for HTML5 Canvas.
 * Same API as before: drawCar3D(ctx, { x, y, yaw, scale, wheelSpin, brake, indicator })
 * yaw = 0 is the side profile, yaw ~ 79 deg is the rear view.
 */

const PITCH = 0.24;
const COS_P = Math.cos(PITCH);
const SIN_P = Math.sin(PITCH);

// Change these to repaint the car.
const PAINT = {
  shadow: [3, 20, 24],
  base: [13, 58, 64],
  light: [92, 168, 172],
  gloss: [235, 252, 252],
};
const CHROME = "#e7dcc0"; // champagne chrome

function projectPoint(lx, ly, lz, yaw, cx, cy, size, roll = 0) {
  let y1 = ly;
  let z1 = lz;
  if (roll) {
    const cosR = Math.cos(roll);
    const sinR = Math.sin(roll);
    const dy = ly - 0.25;
    y1 = 0.25 + dy * cosR - lz * sinR;
    z1 = dy * sinR + lz * cosR;
  }
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const rx = lx * cosY + z1 * sinY;
  const rz = -lx * sinY + z1 * cosY;
  const persp = 5.2 / (5.2 - rz * 0.55);
  return {
    sx: cx + rx * size * persp,
    sy: cy - (y1 * COS_P - rz * SIN_P) * size * persp,
    depth: rz * COS_P + y1 * SIN_P,
  };
}

/* ---------- Shape: smooth side profile ---------- */

// Catmull-Rom interpolation through [x, value] keys
function curve(keys, x) {
  let i = 0;
  while (i < keys.length - 2 && x > keys[i + 1][0]) i++;
  const p0 = keys[Math.max(0, i - 1)][1];
  const [x1, p1] = keys[i];
  const [x2, p2] = keys[i + 1];
  const p3 = keys[Math.min(keys.length - 1, i + 2)][1];
  const t = Math.min(1, Math.max(0, (x - x1) / (x2 - x1)));
  return 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t +
    (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
}

const BELT = [[-1.14, 0.37], [-1.08, 0.43], [-0.8, 0.45], [-0.3, 0.435], [0.4, 0.42], [0.85, 0.385], [1.1, 0.34], [1.16, 0.28]];
const WIDTH = [[-1.14, 0.36], [-1.0, 0.43], [-0.6, 0.465], [0, 0.45], [0.65, 0.465], [1.0, 0.43], [1.16, 0.33]];
const ROOF = [[-0.82, 0.45], [-0.6, 0.57], [-0.32, 0.665], [-0.04, 0.68], [0.18, 0.645], [0.34, 0.54], [0.54, 0.42]];

const WHEELS = [-0.72, 0.74];
const WHEEL_Y = 0.18;
const WHEEL_R = 0.185;
const ARCH_R = 0.218;

function sill(x) {
  let y = Math.abs(x) > 1.0 ? 0.13 + (Math.abs(x) - 1.0) * 0.3 : 0.125;
  for (const wx of WHEELS) {
    const d = x - wx;
    if (Math.abs(d) < ARCH_R) y = Math.max(y, WHEEL_Y + Math.sqrt(ARCH_R ** 2 - d * d));
  }
  return y;
}

// Cross-section of lower body, bottom-left over the deck to bottom-right
function bodySection(x) {
  const w = curve(WIDTH, x);
  const top = curve(BELT, x);
  const bot = sill(x);
  const h = top - bot;
  const half = [
    [bot, w * 0.95],
    [bot + h * 0.3, w],
    [bot + h * 0.72, w * 1.005],
    [top - h * 0.07, w * 0.955],
    [top + 0.012, w * 0.8],
    [top + 0.028, w * 0.4],
  ];
  return [
    ...half.map(([y, z]) => [x, y, -z]),
    [x, top + 0.032, 0],
    ...half.slice().reverse().map(([y, z]) => [x, y, z]),
  ];
}

// Cross-section of cabin (glasshouse + roof)
function cabinSection(x) {
  const belt = curve(BELT, x) + 0.01;
  const top = Math.max(belt, curve(ROOF, x));
  const h = top - belt;
  const wb = curve(WIDTH, x) * 0.82;
  const wt = wb - h * 0.34;
  const half = [
    [belt, wb],
    [belt + h * 0.86, wt],
    [top, wt * 0.82],
  ];
  return [
    ...half.map(([y, z]) => [x, y, -z]),
    [x, top + 0.014, 0],
    ...half.slice().reverse().map(([y, z]) => [x, y, z]),
  ];
}

/* ---------- Lighting ---------- */

const norm = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((n) => n / l);
};
const KEY = norm([-0.35, 0.85, 0.45]);
const VIEW = [0, SIN_P, COS_P];
const HALF = norm(KEY.map((n, i) => n + VIEW[i]));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (c) => `rgb(${c.map(Math.round).join(",")})`;
const clamp = (v) => Math.min(1, Math.max(0, v));

function rotate([x, y, z], yaw) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [x * c + z * s, y, -x * s + z * c];
}

// Outward normal of a quad (checked against the body's core)
function normalOf(q) {
  const u = q[2].map((v, i) => v - q[0][i]);
  const v = q[3].map((n, i) => n - q[1][i]);
  let n = norm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const mx = (q[0][0] + q[2][0]) / 2;
  const out = [mx - Math.max(-0.85, Math.min(0.85, mx)), (q[0][1] + q[2][1]) / 2 - 0.27, (q[0][2] + q[2][2]) / 2];
  if (dot(n, out) < 0) n = n.map((a) => -a);
  return n;
}

function paintColor(n) {
  const diff = clamp(dot(n, KEY));
  const spec = Math.pow(clamp(dot(n, HALF)), 28);
  let c = mix(PAINT.shadow, PAINT.base, clamp(diff * 1.5));
  c = mix(c, PAINT.light, Math.pow(diff, 3) * 0.75);
  // horizon reflection: the streak that makes gloss paint look deep
  c = mix(c, PAINT.light, Math.exp(-(((n[1] - 0.22) / 0.14) ** 2)) * 0.4);
  return rgb(mix(c, PAINT.gloss, spec * 0.8));
}

function glassColor(n) {
  const sky = Math.pow(clamp(dot(n, HALF)), 6);
  return rgb(mix(mix([4, 13, 18], [34, 74, 84], clamp(n[1] + 0.2)), [170, 214, 220], sky * 0.55));
}

/* ---------- Drawing helpers ---------- */

function path(ctx, pts, close = true) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)));
  if (close) ctx.closePath();
}

function fillPoly(ctx, pts, fill, seal = false) {
  path(ctx, pts);
  ctx.fillStyle = fill;
  ctx.fill();
  if (seal) {
    // hides hairline gaps between neighbouring quads
    ctx.strokeStyle = fill;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
}

function line(ctx, pts, color, width) {
  path(ctx, pts, false);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawPlate(ctx, p0, p1, p2, text) {
  const W = 96;
  const H = 22;
  if (Math.hypot(p1.sx - p0.sx, p1.sy - p0.sy) < 4) return;
  ctx.save();
  ctx.transform((p1.sx - p0.sx) / W, (p1.sy - p0.sy) / W, (p2.sx - p0.sx) / H, (p2.sy - p0.sy) / H, p0.sx, p0.sy);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#1d4ed8";
  ctx.fillRect(0, 0, 13, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.font = "bold 5.5px sans-serif";
  ctx.fillText("IND", 6.5, H / 2 + 4);
  ctx.fillStyle = "#0f172a";
  ctx.font = "800 10px 'Bricolage Grotesque', sans-serif";
  ctx.fillText(text, 54, H / 2 + 0.5);
  ctx.restore();
}

function drawWheel(ctx, P, wx, side, spin, size, steer = 0) {
  const cosS = Math.cos(steer);
  const sinS = Math.sin(steer);
  const pivotZ = side * 0.4;
  const wheelP = (dx, y, z) => {
    const dz = side * z - pivotZ;
    return P(wx + dx * cosS + dz * sinS, y, pivotZ - dx * sinS + dz * cosS);
  };
  const ring = (r, z, n = 36) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return wheelP(Math.cos(a) * r, WHEEL_Y + Math.sin(a) * r, z);
    });
  const at = (r, a, z = 0.466) => wheelP(Math.cos(a) * r, WHEEL_Y + Math.sin(a) * r, z);

  // tyre: stacked slices give a rounded tread
  for (let k = 0; k <= 6; k++) fillPoly(ctx, ring(WHEEL_R, 0.34 + k * 0.019), "#07090b", true);
  fillPoly(ctx, ring(WHEEL_R * 0.97, 0.456), "#14181b");
  fillPoly(ctx, ring(WHEEL_R * 0.73, 0.46), "#d9dee2"); // polished lip
  fillPoly(ctx, ring(WHEEL_R * 0.66, 0.462), "#12171a");

  // twin-spoke diamond-cut alloy
  ctx.lineCap = "round";
  for (let s = 0; s < 10; s++) {
    const a = -spin + (Math.floor(s / 2) * Math.PI * 2) / 5;
    const off = s % 2 ? 0.14 : -0.14;
    line(ctx, [at(WHEEL_R * 0.14, a), at(WHEEL_R * 0.65, a + off)], "#c3cbd0", Math.max(1, size * 0.014));
  }
  fillPoly(ctx, ring(WHEEL_R * 0.17, 0.468, 20), "#e8ecee");
  fillPoly(ctx, ring(WHEEL_R * 0.09, 0.47, 16), "#0d3a40");
}

/* ---------- Main ---------- */

export function drawCar3D(ctx, state) {
  const { x, y, yaw, scale, wheelSpin, brake, indicator, steer = 0, roll = 0 } = state;
  const size = 96 * scale;
  const P = (lx, ly, lz) => projectPoint(lx, ly, lz, yaw, x, y, size, roll);
  const PWheel = (lx, ly, lz) => projectPoint(lx, ly, lz, yaw, x, y, size, 0);
  const Q = (list) => list.map((c) => P(...c));
  const faces = (n) => dot(rotate(n, yaw), VIEW) > 0.02;

  ctx.save();
  ctx.lineJoin = "round";

  // Soft contact shadow (radial gradient, works without ctx.filter)
  const c = P(0, 0, 0);
  const ex = P(1.3, 0, 0);
  const ez = P(0, 0, 0.72);
  ctx.save();
  ctx.transform(ex.sx - c.sx, ex.sy - c.sy, ez.sx - c.sx, ez.sy - c.sy, c.sx, c.sy);
  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  sg.addColorStop(0, "rgba(0,8,10,0.75)");
  sg.addColorStop(0.6, "rgba(0,8,10,0.45)");
  sg.addColorStop(1, "rgba(0,8,10,0)");
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const items = [];
  const push = (quad, color, bias = 0) => {
    const n = rotate(normalOf(quad), yaw);
    if (dot(n, VIEW) < -0.04) return; // back face
    const pts = Q(quad);
    const depth = pts.reduce((s, p) => s + p.depth, 0) / pts.length + bias;
    items.push({ depth, draw: () => fillPoly(ctx, pts, color(n), true) });
  };

  const loft = (from, to, steps, section, colorFor, bias) => {
    for (let i = 0; i < steps; i++) {
      const xa = from + ((to - from) * i) / steps;
      const xb = from + ((to - from) * (i + 1)) / steps;
      const a = section(xa);
      const b = section(xb);
      for (let j = 0; j < a.length - 1; j++) {
        push([a[j], b[j], b[j + 1], a[j + 1]], colorFor((xa + xb) / 2, j, a.length - 2), bias);
      }
    }
  };

  loft(-1.14, 1.16, 58, bodySection, () => paintColor, 0);
  loft(-0.82, 0.54, 36, cabinSection, (mx, j, last) => {
    const side = j === 0 || j === last;
    const roof = !side && mx > -0.4 && mx < 0.12;
    if (side) return Math.abs(mx + 0.09) < 0.022 || mx < -0.54 ? paintColor : glassColor;
    return roof ? paintColor : glassColor;
  }, 0.04);

  // End caps
  const rear = bodySection(-1.14);
  const front = bodySection(1.16);
  if (faces([-1, 0, 0])) {
    items.push({ depth: P(-1.14, 0.27, 0).depth, draw: () => fillPoly(ctx, Q(rear), paintColor(rotate(norm([-1, 0.25, 0]), yaw)), true) });
  }
  if (faces([1, 0, 0])) {
    items.push({ depth: P(1.16, 0.24, 0).depth, draw: () => fillPoly(ctx, Q(front), paintColor(rotate([1, 0, 0], yaw)), true) });
  }

  // Wheels with dark arch liners (smooth depth bias avoids z-order pop during turns)
  for (const wx of WHEELS) {
    const wheelSteer = wx > 0 ? steer : 0;
    for (const side of [-1, 1]) {
      const faceDot = dot(rotate([0, 0, side], yaw), VIEW);
      const bias = faceDot > 0 ? Math.min(1, faceDot / 0.15) * 0.05 : faceDot * 0.25;
      items.push({
        depth: PWheel(wx, WHEEL_Y, side * 0.44).depth + bias,
        draw: () => drawWheel(ctx, PWheel, wx, side, wheelSpin, size, wheelSteer),
      });
    }
  }

  items.sort((a, b) => a.depth - b.depth).forEach((i) => i.draw());

  // Side details: chrome window line, shoulder crease, handles, mirror
  const along = (from, to, fn) => Array.from({ length: 31 }, (_, i) => fn(from + ((to - from) * i) / 30));
  for (const side of [-1, 1]) {
    if (!faces([0, 0.1, side])) continue;
    const w = (px) => curve(WIDTH, px);
    const belt = (px) => curve(BELT, px);

    const dlo = [
      ...along(-0.54, 0.46, (px) => cabinSection(px)[side < 0 ? 0 : 6]),
      ...along(0.46, -0.54, (px) => cabinSection(px)[side < 0 ? 1 : 5]),
    ];
    path(ctx, Q(dlo));
    ctx.strokeStyle = CHROME;
    ctx.lineWidth = Math.max(0.8, size * 0.009);
    ctx.stroke();

    line(ctx, Q(along(-1.02, 1.04, (px) => [px, belt(px) - 0.055, side * w(px) * 1.01])), "rgba(190,238,240,0.55)", Math.max(0.8, size * 0.008));
    line(ctx, Q(along(-0.48, 0.5, (px) => [px, 0.158, side * w(px) * 0.99])), CHROME, Math.max(1, size * 0.014));
    for (const sx of [-0.09, 0.4]) {
      line(ctx, Q([[sx, belt(sx) - 0.02, side * w(sx)], [sx - 0.01, 0.17, side * w(sx)]]), "rgba(0,8,10,0.6)", 1);
    }
    for (const hx of [-0.3, 0.19]) {
      line(ctx, Q([[hx, 0.355, side * w(hx) * 1.02], [hx + 0.11, 0.355, side * w(hx + 0.11) * 1.02]]), CHROME, Math.max(1.2, size * 0.016));
    }
    const m = [[0.34, 0.43, 0.43], [0.34, 0.475, 0.54], [0.45, 0.472, 0.53], [0.47, 0.425, 0.43]].map(([a, b, d]) => [a, b, d * side]);
    fillPoly(ctx, Q(m), paintColor(rotate(norm([0, 0.6, side]), yaw)));
    line(ctx, Q([m[1], m[2]]), CHROME, 1);
  }

  const onEnd = (ex, list) => Q(list.map(([ly, lz]) => [ex, ly, lz]));

  // Rear: full-width LED signature, diffuser, exhausts, plate
  if (faces([-1, 0, 0])) {
    const on = brake > 0.5;
    ctx.save();
    ctx.shadowColor = "#ff2b3d";
    ctx.shadowBlur = on ? 18 : 5;
    const red = on ? "#ff3346" : "#c4152a";
    line(ctx, onEnd(-1.145, [[0.352, -0.345], [0.362, -0.29], [0.362, 0.29], [0.352, 0.345]]), red, Math.max(1.5, size * (on ? 0.022 : 0.015)));
    for (const s of [-1, 1]) {
      line(ctx, onEnd(-1.145, [[0.325, s * 0.2], [0.325, s * 0.32], [0.352, s * 0.345]]), red, Math.max(1.2, size * 0.012));
    }
    if (indicator > 0.5) {
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 14;
      line(ctx, onEnd(-1.147, [[0.3, -0.33], [0.3, -0.21]]), "#fbbf24", Math.max(2, size * 0.022));
    }
    ctx.restore();

    fillPoly(ctx, onEnd(-1.146, [[0.215, -0.31], [0.215, 0.31], [0.165, 0.27], [0.165, -0.27]]), "#05090b");
    for (const s of [-1, 1]) {
      const tip = onEnd(-1.148, [[0.208, s * 0.18], [0.208, s * 0.27], [0.175, s * 0.255], [0.175, s * 0.19]]);
      fillPoly(ctx, tip, "#010203");
      path(ctx, tip);
      ctx.strokeStyle = "#dfe5e8";
      ctx.lineWidth = Math.max(1, size * 0.009);
      ctx.stroke();
    }
    drawPlate(ctx, P(-1.15, 0.308, -0.165), P(-1.15, 0.308, 0.165), P(-1.15, 0.232, -0.165), "MH 12 AB 4026");
  }

  // Front: chrome grille and slim LED headlamps
  if (faces([1, 0, 0])) {
    fillPoly(ctx, onEnd(1.165, [[0.27, -0.14], [0.27, 0.14], [0.17, 0.1], [0.17, -0.1]]), "#05090b");
    for (const gy of [0.19, 0.215, 0.24, 0.265]) {
      line(ctx, onEnd(1.167, [[gy, -0.11], [gy, 0.11]]), CHROME, 1);
    }
    ctx.save();
    ctx.shadowColor = "#dff6ff";
    ctx.shadowBlur = 12;
    for (const s of [-1, 1]) {
      line(ctx, onEnd(1.165, [[0.275, s * 0.17], [0.285, s * 0.3]]), "#f4fcff", Math.max(1.5, size * 0.02));
    }
    ctx.restore();
  }

  // Side view: headlamp and tail-lamp wraps stay visible in profile
  for (const side of [-1, 1]) {
    if (!faces([0, 0, side])) continue;
    const wrap = (a, b, ly) => Q([a, b].map((px) => [px, ly, side * curve(WIDTH, px) * 1.01]));
    line(ctx, wrap(1.03, 1.13, 0.305), "#eafaff", Math.max(1.5, size * 0.018));
    line(ctx, wrap(-1.12, -0.99, 0.36), brake > 0.5 ? "#ff3346" : "#c4152a", Math.max(1.5, size * 0.018));
  }

  ctx.restore();
}
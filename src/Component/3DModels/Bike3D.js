/**
 * Parcel-delivery motorcycle and rider for HTML5 Canvas.
 * Same projection and units as Car3D.js / Guard3D.js (PITCH = 0.24):
 *   +x front, +y up (ground at 0), +z right side.
 * The bike is a polygon mesh in ONE depth-sorted list. The rider is the
 * character from Driving.fbx, posed on this bike and pre-rendered
 * (rider-bike.webp in your public folder). No three.js needed.
 *
 * Optional state.boxLogo: a loaded image (your official brand artwork),
 * mapped onto the sides and rear of the carrier box.
 */

const PITCH = 0.24;
const COS_P = Math.cos(PITCH), SIN_P = Math.sin(PITCH);

// ---- rider sprite sheet (these numbers must match the bake) ----
const CELL = 224, YAWS = 32, SPAN = 1.02, ORIGIN_Y = 0.86;
const STEERS = [-0.4, -0.2, 0, 0.2, 0.4];
const SHEET = typeof Image === "undefined" ? null : new Image();
if (SHEET) SHEET.src = "/models/rider-bike.webp";

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const mean = (pts) => mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);

const KEY = norm([-0.35, 0.85, 0.45]);
const VIEW = [0, SIN_P, COS_P];
const HALF = norm(add(KEY, VIEW));

// [r, g, b, specular strength, shininess]
const M = {
  paint: [30, 52, 78, 0.85, 34],
  plastic: [27, 33, 40, 0.18, 10],
  rubber: [22, 24, 27, 0.08, 6],
  seat: [30, 31, 36, 0.12, 8],
  engine: [72, 79, 86, 0.45, 18],
  alloy: [146, 156, 166, 0.6, 22],
  chrome: [186, 196, 204, 1, 40],
  gold: [178, 140, 66, 0.8, 30],
  orange: [255, 153, 0, 0.3, 16],
  kraft: [190, 137, 84, 0.08, 6],
  lid: [36, 48, 63, 0.25, 14],
  white: [236, 240, 242, 0.2, 10],
};

function shade([r, g, b, ks, sh], n) {
  const diff = Math.max(0, dot(n, KEY));
  const sky = 0.5 + 0.5 * n[1]; // soft ambient from above
  const light = 0.34 + 0.26 * sky + 0.68 * diff;
  const spec = Math.pow(Math.max(0, dot(n, HALF)), sh) * ks * 190;
  const rim = Math.pow(1 - Math.max(0, dot(n, VIEW)), 3) * ks * 45;
  const c = (v, tint) => Math.round(Math.min(255, v * light + spec + rim * tint));
  return `rgb(${c(r, 0.8)},${c(g, 1)},${c(b, 1.25)})`;
}

// Draws the pre-rendered rider over the finished bike
function drawRider(ctx, { x, y, yaw, size, lean, steer, footDown }) {
  if (!SHEET || !SHEET.complete || !SHEET.naturalWidth) return;
  const cY = Math.cos(yaw), sY = Math.sin(yaw);
  // screen position of a point on the bike's centre line, relative to (x, y)
  const project = (ly, angle) => {
    const h = 0.1 + (ly - 0.1) * Math.cos(angle), side = (ly - 0.1) * Math.sin(angle);
    const k = (size * 5.2) / (5.2 - side * cY * 0.55);
    return [side * sY * k, -(h * COS_P - side * cY * SIN_P) * k];
  };
  // lean the sprite with the bike
  const pivot = project(0.1, 0), up = project(0.6, 0), tilted = project(0.6, lean);
  const u = [up[0] - pivot[0], up[1] - pivot[1]], v = [tilted[0] - pivot[0], tilted[1] - pivot[1]];

  const row = ((Math.round((yaw / (Math.PI * 2)) * YAWS) % YAWS) + YAWS) % YAWS;
  let col = footDown > 0.75 ? 6 : footDown > 0.25 ? 5 : 0;
  if (!col) STEERS.forEach((s, i) => { if (Math.abs(s - steer) < Math.abs(STEERS[col] - steer)) col = i; });
  const w = SPAN * size;

  ctx.save();
  ctx.shadowBlur = 0;
  ctx.translate(x + pivot[0], y + pivot[1]);
  ctx.rotate(Math.atan2(v[1], v[0]) - Math.atan2(u[1], u[0]));
  const k = Math.hypot(...v) / (Math.hypot(...u) || 1);
  ctx.scale(k, k);
  ctx.translate(-pivot[0], -pivot[1]);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(SHEET, col * CELL, row * CELL, CELL, CELL, -w / 2, -ORIGIN_Y * w, w, w);
  ctx.restore();
}

export function drawBike3D(ctx, state) {
  const {
    x, y, yaw, scale = 1, wheelSpin = 0, brake = 0, indicator = 0,
    steer = 0, roll = 0, headlights = 0, driver = true, helmet = true,
    boxLogo = null, plateNumber = "MH 12 AZ 2048", footDown = 0, bagOpen = 0, parcelInBag = false,
  } = state;

  const size = 96 * scale;
  const lean = -roll - steer * 0.08;
  const cR = Math.cos(lean), sR = Math.sin(lean);
  const cY = Math.cos(yaw), sY = Math.sin(yaw);
  const cS = Math.cos(steer), sS = Math.sin(steer);
  const items = [];

  // model -> world (lean, then yaw)
  const world = ([lx, ly, lz]) => {
    const dy = ly - 0.1;
    const y1 = 0.1 + dy * cR - lz * sR;
    const z1 = dy * sR + lz * cR;
    return [lx * cY + z1 * sY, y1, -lx * sY + z1 * cY];
  };
  const screen = ([wx, wy, wz]) => {
    const persp = 5.2 / (5.2 - wz * 0.55);
    return [x + wx * size * persp, y - (wy * COS_P - wz * SIN_P) * size * persp];
  };
  const depthOf = (w) => w[2] * COS_P + w[1] * SIN_P;

  // Steering: rotate about the raked axis through the headstock
  const HEAD = [0.27, 0.48, 0];
  const AXIS = norm([-0.12, 0.36, 0]);
  const turn = (p) => {
    const v = sub(p, HEAD);
    return add(HEAD, add(add(mul(v, cS), mul(cross(AXIS, v), sS)), mul(AXIS, dot(AXIS, v) * (1 - cS))));
  };

  // ---- primitives ----
  function face(pts, mat, inside, { bias = 0, fill = null, glow = 0 } = {}) {
    const w = pts.map(world);
    let n = [0, 0, 0];
    for (let i = 0; i < w.length; i++) n = add(n, cross(w[i], w[(i + 1) % w.length]));
    n = norm(n);
    const mid = mean(w);
    if (inside && dot(n, sub(mid, world(inside))) < 0) n = mul(n, -1);
    if (dot(n, VIEW) < -0.02) return;
    items.push({ p: w.map(screen), depth: depthOf(mid) + bias, color: fill || shade(mat, n), glow });
  }

  // Skin a series of equal-length rings into a surface
  function skin(rings, mat, caps = true) {
    const centres = rings.map(mean);
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i], b = rings[i + 1], inside = mean([centres[i], centres[i + 1]]);
      for (let j = 0; j < a.length; j++) {
        const k = (j + 1) % a.length;
        face([a[j], a[k], b[k], b[j]], mat, inside);
      }
    }
    if (caps) {
      face(rings[0], mat, centres[1]);
      face(rings[rings.length - 1], mat, centres[rings.length - 2]);
    }
  }

  // Tube along a path. radius = number | [r per point] | [[side, up] per point]
  function tube(path, radius, mat, seg = 8, move = (p) => p) {
    const rings = path.map((p, i) => {
      const dir = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
      let side = cross(dir, [0, 1, 0]);
      side = Math.hypot(...side) < 0.2 ? [0, 0, 1] : norm(side);
      const up = norm(cross(side, dir));
      const r = Array.isArray(radius) ? radius[i] : radius;
      const [a, b] = Array.isArray(r) ? r : [r, r];
      return Array.from({ length: seg }, (_, j) => {
        const t = (j / seg) * Math.PI * 2;
        return move(add(p, add(mul(side, Math.cos(t) * a), mul(up, Math.sin(t) * b))));
      });
    });
    skin(rings, mat);
  }

  // Rounded box
  function box([x0, x1, y0, y1, hz], mat, r = 0.018) {
    const ring = (yy, inset) => {
      const a = x0 + inset, b = x1 - inset, c = hz - inset;
      return [[a, -c + r], [a, c - r], [a + r, c], [b - r, c], [b, c - r], [b, -c + r], [b - r, -c], [a + r, -c]]
        .map(([px, pz]) => [px, yy, pz]);
    };
    skin([ring(y0, 0.008), ring(y0 + 0.012, 0), ring(y1 - 0.012, 0), ring(y1, 0.008)], mat);
  }

  // ---- wheels ----
  function wheel(cx, halfW, move) {
    const N = 28, CY = 0.155;
    const at = (a, r, z) => move([cx + Math.cos(a) * r, CY + Math.sin(a) * r, z]);
    const hoop = (major, rr, hw, mat) => {
      const rings = Array.from({ length: N + 1 }, (_, i) => {
        const a = (i / N) * Math.PI * 2;
        return Array.from({ length: 10 }, (_, j) => {
          const t = (j / 10) * Math.PI * 2;
          return at(a, major + Math.cos(t) * rr, Math.sin(t) * hw);
        });
      });
      skin(rings, mat, false);
    };
    hoop(0.124, 0.031, halfW, M.rubber);
    hoop(0.094, 0.008, halfW * 0.6, M.alloy);
    for (let k = 0; k < 6; k++) {
      const a = -wheelSpin + (k * Math.PI) / 3;
      for (const z of [-0.012, 0.012]) tube([at(a, 0.015, z), at(a - 0.12, 0.092, z * 0.5)], 0.0055, M.engine, 5);
    }
    tube([at(0, 0, -0.04), at(0, 0, 0.04)], 0.018, M.chrome, 10);
    // brake disc
    for (let i = 0; i < 20; i++) {
      const a = -wheelSpin + (i / 20) * Math.PI * 2, b = a + Math.PI / 10;
      face([at(a, 0.038, 0.026), at(b, 0.038, 0.026), at(b, 0.064, 0.026), at(a, 0.064, 0.026)], i % 2 ? M.alloy : M.chrome);
    }
    // mudguard
    const arc = [0.55, 0.95, 1.35, 1.75, 2.15, 2.55].map((a) => at(a, 0.17, 0));
    tube(arc, arc.map(() => [halfW + 0.012, 0.006]), M.paint, 10);
  }
  wheel(-0.39, 0.04, (p) => p);
  wheel(0.39, 0.033, turn);

  // ---- front end ----
  for (const s of [-1, 1]) {
    const z = s * 0.047;
    tube([[0.39, 0.155, z], [0.345, 0.29, z]], 0.017, M.alloy, 8, turn);
    tube([[0.345, 0.29, z], [0.27, 0.515, z]], 0.012, M.gold, 8, turn);
    tube([[0.27, 0.515, z], [0.255, 0.54, s * 0.11], [0.245, 0.542, s * 0.15]], 0.008, M.chrome, 6, turn);
    tube([[0.247, 0.542, s * 0.135], [0.238, 0.542, s * 0.19]], 0.014, M.rubber, 8, turn);
    tube([[0.255, 0.545, s * 0.115], [0.275, 0.62, s * 0.165]], 0.004, M.plastic, 5, turn);
    tube([[0.262, 0.628, s * 0.17], [0.278, 0.63, s * 0.17]], [[0.032, 0.019], [0.028, 0.016]], M.plastic, 10, turn);
    tube([[0.318, 0.455, s * 0.055], [0.322, 0.455, s * 0.1]], [0.007, 0.014], indicator > 0.5 ? M.orange : M.alloy, 8, turn);
  }
  // headlamp nacelle, lens and flyscreen
  tube([[0.27, 0.47, 0], [0.31, 0.475, 0], [0.36, 0.47, 0]], [[0.035, 0.035], [0.066, 0.055], [0.052, 0.046]], M.paint, 14, turn);
  const lens = Array.from({ length: 14 }, (_, j) => {
    const t = (j / 14) * Math.PI * 2;
    return turn([0.362, 0.47 + Math.sin(t) * 0.036, Math.cos(t) * 0.043]);
  });
  face(lens, M.white, turn([0.3, 0.47, 0]), { fill: headlights > 0.5 ? "#ffffff" : "#cfe8f4", glow: headlights > 0.5 ? 24 : 5, bias: 0.01 });
  face([[0.33, 0.52, -0.047], [0.33, 0.52, 0.047], [0.27, 0.605, 0.034], [0.27, 0.605, -0.034]].map(turn), M.white, null, { fill: "rgba(120,165,190,0.38)" });

  // ---- frame, engine, exhaust ----
  tube([[0.27, 0.5, 0], [0.16, 0.34, 0], [0.12, 0.2, 0], [-0.08, 0.19, 0], [-0.17, 0.35, 0], [-0.5, 0.38, 0]], 0.014, M.plastic, 6);
  for (const s of [-1, 1]) {
    tube([[-0.39, 0.155, s * 0.05], [-0.08, 0.2, s * 0.05]], 0.014, M.engine, 6);
    const a = [-0.34, 0.18, s * 0.066], b = [-0.25, 0.36, s * 0.066];
    tube([a, b], 0.008, M.chrome, 6);
    for (let k = 0; k < 6; k++) {
      const t = 0.25 + k * 0.1, p = add(a, mul(sub(b, a), t));
      tube([p, add(p, mul(sub(b, a), 0.05))], 0.017, M.orange, 8);
    }
    tube([[0.02, 0.17, s * 0.06], [0.02, 0.17, s * 0.13]], 0.009, M.rubber, 6); // foot peg
    tube([[0.0, 0.215, s * 0.055], [0.0, 0.215, s * 0.078]], 0.06, M.alloy, 16); // crankcase cover
  }
  box([-0.075, 0.11, 0.17, 0.265, 0.056], M.engine);
  for (let k = 0; k < 5; k++) box([0.015, 0.125, 0.265 + k * 0.017, 0.274 + k * 0.017, 0.05], M.alloy, 0.012); // cooling fins
  tube([[0.11, 0.29, 0.05], [0.16, 0.22, 0.075], [0.09, 0.135, 0.085], [-0.14, 0.13, 0.09]], 0.014, M.chrome);
  tube([[-0.14, 0.13, 0.092], [-0.2, 0.14, 0.094], [-0.45, 0.2, 0.098]], [0.015, 0.028, 0.033], M.chrome, 12);
  tube([[-0.45, 0.2, 0.098], [-0.47, 0.205, 0.098]], 0.025, M.rubber, 10);

  // ---- tank, side panels, seat, tail ----
  tube(
    [[-0.04, 0.375, 0], [0.04, 0.405, 0], [0.12, 0.42, 0], [0.2, 0.425, 0], [0.255, 0.43, 0]],
    [[0.045, 0.025], [0.078, 0.052], [0.092, 0.06], [0.076, 0.054], [0.035, 0.03]], M.paint, 16
  );
  for (const s of [-1, 1]) {
    tube([[0.03, 0.405, s * 0.078], [0.12, 0.425, s * 0.092], [0.21, 0.43, s * 0.072]], 0.006, M.orange, 6);
    tube([[-0.2, 0.33, s * 0.055], [-0.1, 0.32, s * 0.064], [-0.01, 0.34, s * 0.055]], [[0.008, 0.02], [0.012, 0.045], [0.008, 0.028]], M.paint, 10);
  }
  tube(
    [[-0.36, 0.392, 0], [-0.26, 0.385, 0], [-0.13, 0.372, 0], [-0.03, 0.382, 0]],
    [[0.055, 0.018], [0.072, 0.027], [0.068, 0.024], [0.042, 0.018]], M.seat, 14
  );
  tube([[-0.53, 0.365, 0], [-0.42, 0.355, 0], [-0.28, 0.345, 0]], [[0.03, 0.018], [0.062, 0.028], [0.055, 0.025]], M.paint, 12);
  tube([[-0.45, 0.33, 0], [-0.53, 0.28, 0], [-0.56, 0.2, 0]], [[0.05, 0.007], [0.052, 0.007], [0.045, 0.007]], M.plastic, 10);
  const braking = brake > 0.5;
  face(
    [[-0.545, 0.375, -0.038], [-0.545, 0.375, 0.038], [-0.545, 0.348, 0.038], [-0.545, 0.348, -0.038]],
    M.white, [0, 0.36, 0], { fill: braking ? "#ff3346" : "#a3151f", glow: braking ? 18 : 0 }
  );
  for (const s of [-1, 1]) tube([[-0.52, 0.335, s * 0.05], [-0.53, 0.335, s * 0.095]], [0.006, 0.013], indicator > 0.5 ? M.orange : M.alloy);
  // number plates (front one turns with the handlebars)
  function plate(tl, tr, br, bl, inside) {
    const before = items.length;
    face([tl, tr, br, bl], M.white, inside, { bias: 0.04 });
    if (items.length > before) {
      const [o, u, , v] = items[items.length - 1].p;
      items[items.length - 1].plate = [o, u, v];
    }
  }
  plate([-0.578, 0.285, -0.08], [-0.578, 0.285, 0.08], [-0.59, 0.215, 0.08], [-0.59, 0.215, -0.08], [0, 0.25, 0]);
  plate(...[[0.378, 0.425, 0.075], [0.378, 0.425, -0.075], [0.382, 0.38, -0.075], [0.382, 0.38, 0.075]].map(turn), turn([0.3, 0.4, 0]));

  // ---- carrier rack and box ----
  for (const s of [-1, 1]) tube([[-0.58, 0.395, s * 0.09], [-0.34, 0.395, s * 0.09], [-0.28, 0.34, s * 0.06]], 0.008, M.plastic, 6);
  box([-0.62, -0.29, 0.405, 0.615, 0.125], M.kraft);
  if (bagOpen > 0.01) {
    // Open bag interior
    face(
      [[-0.6, 0.616, -0.105], [-0.31, 0.616, -0.105], [-0.31, 0.616, 0.105], [-0.6, 0.616, 0.105]],
      M.plastic, [-0.455, 0.5, 0], { bias: 0.02, fill: "#1d1612" }
    );
    if (parcelInBag) {
      box([-0.55, -0.37, 0.56, 0.67, 0.075], M.kraft, 0.01);
    }
    // Hinged lid tilted up around the front edge [-0.282, 0.615]
    const lidAng = bagOpen * 1.15;
    const cL = Math.cos(lidAng), sL = Math.sin(lidAng);
    const rotLid = ([px, py, pz]) => {
      const dx = px - (-0.282), dy = py - 0.615;
      return [-0.282 + dx * cL - dy * sL, 0.615 + dx * sL + dy * cL, pz];
    };
    const r = 0.018;
    const lidRing = (yy, inset) => {
      const a = -0.628 + inset, b = -0.282 - inset, c = 0.133 - inset;
      return [[a, -c + r], [a, c - r], [a + r, c], [b - r, c], [b, c - r], [b, -c + r], [b - r, -c], [a + r, -c]]
        .map(([px, pz]) => rotLid([px, yy, pz]));
    };
    skin([lidRing(0.615, 0.008), lidRing(0.627, 0), lidRing(0.638, 0), lidRing(0.65, 0.008)], M.lid);
  } else {
    box([-0.628, -0.282, 0.615, 0.65, 0.133], M.lid);
  }

  // Decal helper: a quad on a box face, or your logo image mapped onto it
  function decal(tl, tr, br, bl, inside) {
    const before = items.length;
    face([tl, tr, br, bl], boxLogo ? M.white : M.orange, inside, { bias: 0.09 });
    if (boxLogo && items.length > before) {
      const [a, b, , d] = items[items.length - 1].p;
      items[items.length - 1].image = { a, b, d };
    }
  }
  const [hi, lo] = boxLogo ? [0.575, 0.445] : [0.485, 0.455];
  const IN = [-0.455, 0.5, 0];
  decal([-0.575, hi, 0.127], [-0.335, hi, 0.127], [-0.335, lo, 0.127], [-0.575, lo, 0.127], IN);
  decal([-0.335, hi, -0.127], [-0.575, hi, -0.127], [-0.575, lo, -0.127], [-0.335, lo, -0.127], IN);
  decal([-0.622, hi, -0.09], [-0.622, hi, 0.09], [-0.622, lo, 0.09], [-0.622, lo, -0.09], IN);

  // ---- paint: shadow, then everything back to front, then the rider ----
  ctx.save();
  ctx.lineJoin = "round";
  const flat = ([px, pz]) => screen([px * cY + pz * sY, 0.002, -px * sY + pz * cY]);
  for (const [rx, rz, alpha] of [[0.68, 0.2, 0.12], [0.6, 0.13, 0.14], [0.5, 0.07, 0.18]]) {
    ctx.beginPath();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      ctx.lineTo(...flat([-0.03 + Math.cos(a) * rx, Math.sin(a) * rz]));
    }
    ctx.fillStyle = `rgba(2,16,20,${alpha})`;
    ctx.fill();
  }

  items.sort((a, b) => a.depth - b.depth);
  for (const it of items) {
    ctx.beginPath();
    it.p.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.shadowColor = it.color;
    ctx.shadowBlur = it.glow;
    ctx.fillStyle = it.color;
    ctx.fill();
    if (it.color.startsWith("rgb(")) {
      ctx.strokeStyle = it.color; // hides seams between polygons
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
    if (it.plate) {
      const [o, u, v] = it.plate;
      ctx.save();
      ctx.transform((u[0] - o[0]) / 100, (u[1] - o[1]) / 100, (v[0] - o[0]) / 36, (v[1] - o[1]) / 36, o[0], o[1]);
      ctx.fillStyle = "#000000";
      ctx.font = "900 21px Arial, Helvetica, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, 96, 32);
      ctx.fillText(plateNumber, 50, 19, 92);
      ctx.restore();
    }
    if (it.image) {
      const { a, b, d } = it.image;
      ctx.save();
      ctx.transform(b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1], a[0], a[1]);
      ctx.drawImage(boxLogo, 0, 0, 1, 1);
      ctx.restore();
    }
  }
  if (driver) {
    drawRider(ctx, { x, y, yaw, size, lean, steer, footDown });
    if (helmet) drawHelmet();
  }
  ctx.restore();

  // Draws a smooth, glossy 3D-oriented full-face motorcycle helmet
  function drawHelmet() {
    const H = [-0.01, 0.742, 0];
    const rx = 0.106, ry = 0.095, rz = 0.088;

    const wH = world(H);
    const [cx, cy] = screen(wH);
    const perspH = 5.2 / (5.2 - wH[2] * 0.55);
    const px = size * perspH;

    const frontW = norm(sub(world(add(H, [1, 0, 0])), wH));
    const rightW = norm(sub(world(add(H, [0, 0, 1])), wH));

    // How directly the helmet faces toward (+) or away from (-) the camera
    const fw = dot(frontW, VIEW);
    // Direction the front of the helmet points on screen (+1 right, -1 left)
    const dirX = frontW[0] >= 0 ? 1 : -1;
    const sideAmt = Math.sqrt(Math.max(0, 1 - fw * fw));

    // Smoothly tilted 2D frame aligned with the bike's lean on screen
    const upScreen = sub(screen(world(add(H, [0, 0.2, 0]))), [cx, cy]);
    const tilt = Math.atan2(upScreen[0], -upScreen[1]);

    const hw = Math.hypot(rx * sideAmt, rz * fw) * px;
    const hh = ry * px;

    // Project a point on the helmet's 3D ellipsoid directly into local tilted coords
    const ptLocal = (theta, phi, scaleR = 1) => {
      const sp = Math.sin(phi), cp = Math.cos(phi);
      const local = [
        H[0] + Math.cos(theta) * sp * rx * scaleR,
        H[1] + cp * ry * scaleR,
        H[2] + Math.sin(theta) * sp * rz * scaleR,
      ];
      const [sx, sy] = screen(world(local));
      const dx = sx - cx, dy = sy - cy;
      const cT = Math.cos(-tilt), sT = Math.sin(-tilt);
      return [dx * cT - dy * sT, dx * sT + dy * cT];
    };

    // Build a smooth organic full-face helmet silhouette path (no polygon facets)
    const buildShellPath = () => {
      const chinExt = sideAmt * 0.19 * hw * dirX;
      const napeExt = sideAmt * 0.08 * hw * dirX;
      const pts = [];
      const N = 48;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2; // 0 = right, PI/2 = bottom, PI = left, 3PI/2 = top
        const ca = Math.cos(a), sa = Math.sin(a);
        let x0 = ca * hw;
        let y0 = sa * hh;

        // Slightly broader upper-mid temples, gently tucked neck skirt
        if (sa > 0.15) {
          const t = (sa - 0.15) / 0.85;
          x0 *= 1 - t * 0.14;
          y0 *= 1 - t * 0.05;
        }
        // Subtle front chin-guard projection when seen from side / 3-4
        if (sideAmt > 0.05 && sa > -0.05 && ca * dirX > 0.1) {
          const f = Math.min(1, (ca * dirX - 0.1) / 0.9) * Math.sin(Math.min(1, (sa + 0.05) / 1.05) * Math.PI * 0.85);
          x0 += chinExt * f;
          y0 += Math.abs(chinExt) * 0.18 * f;
        }
        // Subtle rounded aerodynamic rear tail when seen from side / 3-4
        if (sideAmt > 0.05 && ca * dirX < -0.2 && sa < 0.55) {
          const b = Math.min(1, (-ca * dirX - 0.2) / 0.8) * Math.max(0, 1 - Math.abs(sa - 0.05) / 0.65);
          x0 -= napeExt * b;
        }
        pts.push([x0, y0]);
      }
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
    };

    // Light direction in local screen space for realistic glossy shading
    const lightX = clamp(dot(KEY, [1, 0, 0]) * 0.55, -0.45, 0.45) * hw;
    const lightY = -0.38 * hh;

    ctx.save();
    ctx.shadowBlur = 0;
    ctx.translate(cx, cy);
    ctx.rotate(tilt);

    // 1. Base painted shell (smooth clearcoated deep navy matching the bike)
    buildShellPath();
    const shellGrad = ctx.createRadialGradient(
      lightX, lightY, hw * 0.06,
      0, hh * 0.08, Math.max(hw, hh) * 1.18
    );
    shellGrad.addColorStop(0, "#4c6d92");
    shellGrad.addColorStop(0.28, "#294668");
    shellGrad.addColorStop(0.65, "#192d46");
    shellGrad.addColorStop(1, "#0b1420");
    ctx.fillStyle = shellGrad;
    ctx.fill();

    // Clip all surface details tightly inside the smooth shell silhouette
    ctx.save();
    buildShellPath();
    ctx.clip();

    // 2. Subtle cool rim light along the outer edge for 3D depth
    buildShellPath();
    ctx.strokeStyle = "rgba(150,195,230,0.22)";
    ctx.lineWidth = Math.max(1.2, hw * 0.12);
    ctx.stroke();

    // 3. Visor + front face details (visible from front, 3/4, and side)
    if (fw > -0.38) {
      const phiTop = Math.PI * 0.30;
      const phiBot = Math.PI * 0.62;
      const tSpan = Math.PI * 0.46; // wraps ~165 deg across front
      const visorPts = [];
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const th = -tSpan + (i / steps) * (tSpan * 2);
        visorPts.push(ptLocal(th, phiTop, 1.02));
      }
      for (let i = steps; i >= 0; i--) {
        const th = -tSpan + (i / steps) * (tSpan * 2);
        visorPts.push(ptLocal(th, phiBot, 1.02));
      }

      // Dark tinted polycarbonate visor
      ctx.beginPath();
      visorPts.forEach(([vx, vy], i) => (i ? ctx.lineTo(vx, vy) : ctx.moveTo(vx, vy)));
      ctx.closePath();
      const vGrad = ctx.createLinearGradient(0, -hh * 0.4, 0, hh * 0.45);
      vGrad.addColorStop(0, "#101b27");
      vGrad.addColorStop(0.32, "#243b54");
      vGrad.addColorStop(0.55, "#0d1620");
      vGrad.addColorStop(1, "#05090e");
      ctx.fillStyle = vGrad;
      ctx.fill();
      ctx.strokeStyle = "rgba(5,9,14,0.85)";
      ctx.lineWidth = Math.max(0.8, hw * 0.045);
      ctx.stroke();

      // Glossy diagonal reflection streak across the visor
      ctx.save();
      ctx.clip();
      ctx.beginPath();
      ctx.ellipse(lightX * 0.6, -hh * 0.14, hw * 0.52, hh * 0.13, -0.25, 0, Math.PI * 2);
      const sheen = ctx.createLinearGradient(0, -hh * 0.28, 0, hh * 0.02);
      sheen.addColorStop(0, "rgba(210,238,255,0.52)");
      sheen.addColorStop(1, "rgba(210,238,255,0)");
      ctx.fillStyle = sheen;
      ctx.fill();
      ctx.restore();

      // Chin air vent slot below visor
      const vent = ptLocal(0, Math.PI * 0.78, 1.03);
      ctx.fillStyle = "rgba(6,10,16,0.75)";
      ctx.beginPath();
      ctx.ellipse(vent[0], vent[1], hw * 0.2 * Math.max(0.35, Math.abs(fw)), hh * 0.055, 0, 0, Math.PI * 2);
      ctx.fill();

      // Round metallic visor pivot buttons on visible side(s)
      for (const s of [-1, 1]) {
        const sideDot = dot(s > 0 ? rightW : mul(rightW, -1), VIEW);
        if (sideDot < 0.1) continue;
        const [bx, by] = ptLocal(s * tSpan * 1.02, (phiTop + phiBot) * 0.5, 1.01);
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(1.2, hw * 0.1), 0, Math.PI * 2);
        ctx.fillStyle = "#16202c";
        ctx.fill();
        ctx.strokeStyle = "rgba(180,200,218,0.65)";
        ctx.lineWidth = Math.max(0.6, hw * 0.028);
        ctx.stroke();
      }
    }

    // 4. Rear helmet details (clearly visible from behind and rear 3/4)
    if (fw < 0.35) {
      const rearVis = clamp((0.35 - fw) / 0.65, 0, 1);

      // Subtle sleek aerodynamic ridge / spoiler curve across mid-back
      const spPts = [];
      for (let i = -6; i <= 6; i++) {
        const th = Math.PI + (i / 6) * 0.85;
        spPts.push(ptLocal(th, Math.PI * 0.44, 1.02));
      }
      ctx.beginPath();
      spPts.forEach(([sx, sy], i) => (i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy)));
      ctx.strokeStyle = `rgba(145,180,215,${0.26 * rearVis})`;
      ctx.lineWidth = Math.max(0.9, hh * 0.055);
      ctx.lineCap = "round";
      ctx.stroke();

      // Thin high-vis orange/red safety reflective arc above neck trim
      const refPts = [];
      for (let i = -5; i <= 5; i++) {
        const th = Math.PI + (i / 5) * 0.62;
        refPts.push(ptLocal(th, Math.PI * 0.72, 1.01));
      }
      ctx.beginPath();
      refPts.forEach(([rxp, ryp], i) => (i ? ctx.lineTo(rxp, ryp) : ctx.moveTo(rxp, ryp)));
      ctx.strokeStyle = `rgba(255,130,30,${0.88 * rearVis})`;
      ctx.lineWidth = Math.max(1.4, hh * 0.085);
      ctx.lineCap = "round";
      ctx.stroke();

      // Pair of subtle dark crown air-vent pods
      for (const s of [-1, 1]) {
        const [vx, vy] = ptLocal(Math.PI + s * 0.48, Math.PI * 0.24, 1.01);
        ctx.beginPath();
        ctx.ellipse(vx, vy, hw * 0.1, hh * 0.045, s * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(10,16,24,${0.55 * rearVis})`;
        ctx.fill();
      }
    }

    // 5. Lower rubber neck trim / comfort collar hugging the shoulders
    ctx.beginPath();
    ctx.ellipse(0, hh * 0.99, hw * 0.96, hh * 0.22, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#11161d";
    ctx.fill();
    ctx.strokeStyle = "rgba(70,92,115,0.4)";
    ctx.lineWidth = Math.max(0.6, hh * 0.03);
    ctx.stroke();

    // 6. Crisp glossy clearcoat crown highlight (makes it unmistakably a hard helmet shell)
    ctx.beginPath();
    ctx.ellipse(lightX * 0.65, -hh * 0.56, hw * 0.48, hh * 0.19, -0.18, 0, Math.PI * 2);
    const gloss = ctx.createRadialGradient(
      lightX * 0.65, -hh * 0.58, 0,
      lightX * 0.65, -hh * 0.56, hw * 0.5
    );
    gloss.addColorStop(0, "rgba(255,255,255,0.52)");
    gloss.addColorStop(0.55, "rgba(210,235,255,0.16)");
    gloss.addColorStop(1, "rgba(210,235,255,0)");
    ctx.fillStyle = gloss;
    ctx.fill();

    ctx.restore(); // end shell clip

    // Subtle crisp outer contour line for separation against light backgrounds
    buildShellPath();
    ctx.strokeStyle = "rgba(8,14,22,0.55)";
    ctx.lineWidth = Math.max(0.7, hw * 0.035);
    ctx.stroke();

    ctx.restore();
  }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
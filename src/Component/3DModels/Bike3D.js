/**
 * Parcel-delivery motorcycle and rider for HTML5 Canvas.
 * Same projection and units as Car3D.js / Guard3D.js (PITCH = 0.24):
 *   +x front, +y up (ground at 0), +z right side.
 * Every part is a polygon mesh in ONE depth-sorted list, so parts occlude each
 * other correctly at any yaw.
 *
 * Optional state.boxLogo: a loaded image (your official brand artwork),
 * mapped onto the sides and rear of the carrier box.
 */

const PITCH = 0.24;
const COS_P = Math.cos(PITCH), SIN_P = Math.sin(PITCH);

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
  jacket: [0, 116, 136, 0.12, 8],
  reflect: [214, 222, 224, 0.5, 12],
  pants: [40, 49, 66, 0.06, 6],
  boot: [28, 30, 34, 0.25, 12],
  glove: [24, 26, 30, 0.2, 10],
  skin: [186, 130, 100, 0.1, 8],
  helmet: [36, 49, 64, 0.95, 48],
  visor: [12, 22, 32, 1, 60],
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

export function drawBike3D(ctx, state) {
  const {
    x, y, yaw, scale = 1, wheelSpin = 0, brake = 0, indicator = 0,
    steer = 0, roll = 0, headlights = 0, driver = true, boxLogo = null,
    plateNumber = "MH 12 AZ 2048", footDown = 0, bagOpen = 0, parcelInBag = false,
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

  const ball = (c, r, mat) =>
    tube([-1, -0.7, 0, 0.7, 1].map((k) => add(c, [0, k * r, 0])), [0.05, 0.72, 1, 0.72, 0.05].map((k) => k * r), mat, 10);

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
  face([[0.33, 0.52, -0.047], [0.33, 0.52, 0.047], [0.27, 0.605, 0.034], [0.27, 0.605, -0.034]].map(turn), M.visor, null, { fill: "rgba(120,165,190,0.38)" });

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

  // ---- rider ----
  if (driver) {
    const rt = (p, r, mat, seg = 10) => tube(p, r, mat, seg);
    for (const s of [-1, 1]) {
      const fd = s === -1 ? Math.min(1, Math.max(0, footDown)) : 0;
      const hip = [-0.13, 0.425, s * 0.055];
      const knee = [0.075 - fd * 0.06, 0.37 - fd * 0.07, s * (0.115 + fd * 0.055)];
      const ankle = [0.035 - fd * 0.04, 0.21 - fd * 0.145, s * (0.115 + fd * 0.075)];
      const soleY = 0.182 - fd * 0.145;
      const soleZ = s * (0.115 + fd * 0.075);
      rt([hip, mean([hip, knee]), knee], [0.048, 0.042, 0.033], M.pants);
      ball(knee, 0.033, M.pants);
      rt([knee, mean([knee, ankle]), ankle], [0.031, 0.031, 0.022], M.pants);
      rt([ankle, [0.03 - fd * 0.04, soleY, soleZ]], [0.025, 0.027], M.boot);
      rt([[0.005 - fd * 0.04, soleY + 0.008, soleZ], [0.055 - fd * 0.04, soleY + 0.006, soleZ + s * 0.003], [0.098 - fd * 0.04, soleY, soleZ + s * 0.003]], [[0.026, 0.022], [0.027, 0.018], [0.02, 0.012]], M.boot);

      const sh = [-0.04, 0.59, s * 0.088], el = [0.085, 0.515, s * 0.14];
      const hand = turn([0.24, 0.548, s * 0.162]);
      ball(sh, 0.036, M.jacket);
      rt([sh, mean([sh, el]), el], [0.033, 0.029, 0.024], M.jacket);
      ball(el, 0.025, M.jacket);
      rt([el, mean([el, hand]), hand], [0.025, 0.022, 0.015], M.jacket);
      ball(hand, 0.021, M.glove);
    }
    // torso: jacket, hi-vis vest, reflective band
    const spine = [[-0.135, 0.41, 0], [-0.11, 0.465, 0], [-0.085, 0.52, 0], [-0.055, 0.575, 0], [-0.035, 0.615, 0]];
    rt(spine.slice(0, 2), [[0.068, 0.05], [0.064, 0.047]], M.jacket, 16);
    rt(spine.slice(1, 4), [[0.069, 0.052], [0.084, 0.058], [0.093, 0.056]], M.orange, 16);
    rt(spine.slice(3), [[0.09, 0.053], [0.045, 0.032]], M.jacket, 16);
    rt([[-0.0935, 0.502, 0], [-0.0873, 0.515, 0]], [[0.085, 0.061], [0.087, 0.062]], M.reflect, 16);
    rt([spine[4], [-0.015, 0.65, 0]], 0.024, M.skin);
    // full-face helmet
    const C = [0.005, 0.7, 0];
    const lv = [-1, -0.75, -0.35, 0.1, 0.55, 0.85, 1];
    rt(lv.map((k) => add(C, [-0.006 * k, k * 0.064, 0])),
      lv.map((k) => { const r = Math.sqrt(1.04 - k * k * 0.98); return [0.061 * r, 0.068 * r]; }), M.helmet, 18);
    // visor wraps the front of the shell
    const band = (h, grow) => Array.from({ length: 9 }, (_, i) => {
      const t = -1.15 + (i / 8) * 2.3;
      return add(C, [Math.cos(t) * 0.069 * grow, h, Math.sin(t) * 0.062 * grow]);
    });
    const top = band(0.022, 0.99), low = band(-0.018, 1.02);
    for (let i = 0; i < 8; i++) face([top[i], top[i + 1], low[i + 1], low[i]], M.visor, C, { bias: 0.012 });
    rt([[-0.05, 0.74, 0], [-0.005, 0.767, 0], [0.04, 0.745, 0]], 0.006, M.orange, 6);
  }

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

  // ---- paint: shadow, then everything back to front ----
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
  ctx.restore();
}
/**
 * 3D Society complex renderer for HTML5 Canvas.
 * Matches Car3D.js and Guard3D.js projection (PITCH = 0.24) and key light.
 * Renders in the 1440x900 SVG coordinate space with xMidYMax slice mapping.
 */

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
const rgb = (c, a = 1) =>
  a < 1
    ? `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`
    : `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;

const KEY = norm([-0.35, 0.85, 0.45]);
const VIEW = [0, SIN_P, COS_P];
const HALF = norm(KEY.map((n, i) => n + VIEW[i]));

// Palette matching Hero.jsx, Car3D.js, and Guard3D.js
const C = {
  dark: [5, 42, 44],
  deep: [11, 74, 77],
  teal: [15, 163, 168],
  coral: [255, 122, 89],
  white: [255, 255, 255],
  wall: [234, 243, 243],
};

function rotateY([x, y, z], yaw) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return [x * c + z * s, y, -x * s + z * c];
}

function shade(base, normal, { ambient = 0.52, diffAmt = 0.48, specAmt = 0, shininess = 24 } = {}) {
  const d = clamp(dot(normal, KEY));
  const sp = specAmt > 0 ? Math.pow(clamp(dot(normal, HALF)), shininess) * specAmt : 0;
  const factor = ambient + d * diffAmt;
  const lit = base.map((v) => clamp(v * factor, 0, 255));
  return sp > 0 ? mix(lit, C.white, clamp(sp)) : lit;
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

function drawShadow(ctx, x, y, rx, ry, alpha = 0.45) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(2,21,22,${alpha})`);
  g.addColorStop(0.7, `rgba(2,21,22,${alpha * 0.35})`);
  g.addColorStop(1, "rgba(2,21,22,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSkyline(ctx) {
  // Two layers of distant city, lighter the farther they are
  const rand = seeded(41);
  for (const [color, top, spread] of [["rgba(132,178,190,0.28)", 440, 70], ["rgba(96,150,164,0.34)", 492, 50]]) {
    ctx.fillStyle = color;
    for (let x = 0; x < 1440; ) {
      const w = 28 + rand() * 46;
      const y = top + rand() * spread;
      ctx.fillRect(x, y, w, 560 - y);
      if (rand() < 0.4) ctx.fillRect(x + w * 0.3, y - 9, w * 0.4, 9);
      x += w + rand() * 14;
    }
  }
}

function drawGroundAndRoads(ctx) {
  // Society lawn / ground
  const lawnGrad = ctx.createLinearGradient(0, 542, 0, 660);
  lawnGrad.addColorStop(0, "#d9eee8");
  lawnGrad.addColorStop(1, "#bfe2d7");
  ctx.fillStyle = lawnGrad;
  ctx.fillRect(0, 542, 1440, 148);
  ctx.fillStyle = "rgba(89, 171, 133, 0.22)";
  ctx.fillRect(0, 554, 1440, 120);

  // Sidewalk & 3D curb
  ctx.fillStyle = "#dce7e7";
  ctx.fillRect(0, 644, 1440, 48);
  ctx.fillStyle = "#9eb4b6";
  ctx.fillRect(0, 685, 1440, 8);

  ctx.strokeStyle = "#bfd0d1";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const x of [120, 260, 400, 540, 680, 1220, 1360]) {
    ctx.moveTo(x, 644);
    ctx.lineTo(x, 692);
  }
  ctx.stroke();

  // Driveway apron
  const driveGrad = ctx.createLinearGradient(900, 586, 1020, 720);
  driveGrad.addColorStop(0, "#425257");
  driveGrad.addColorStop(1, "#2a363a");
  ctx.fillStyle = driveGrad;
  ctx.beginPath();
  ctx.moveTo(730, 720);
  ctx.lineTo(825, 686);
  ctx.lineTo(905, 586);
  ctx.lineTo(1150, 586);
  ctx.lineTo(1140, 686);
  ctx.lineTo(1175, 720);
  ctx.closePath();
  ctx.fill();

  // Driveway curbs
  ctx.fillStyle = "#9eb4b6";
  ctx.beginPath();
  ctx.moveTo(720, 692);
  ctx.quadraticCurveTo(825, 692, 895, 604);
  ctx.lineTo(895, 612);
  ctx.quadraticCurveTo(830, 695, 720, 695);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(1175, 692);
  ctx.quadraticCurveTo(1142, 692, 1146, 604);
  ctx.lineTo(1154, 604);
  ctx.quadraticCurveTo(1150, 695, 1175, 695);
  ctx.closePath();
  ctx.fill();

  // STOP line & label
  ctx.strokeStyle = "rgba(255,255,255,0.88)";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(928, 616);
  ctx.lineTo(1104, 616);
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = "800 11px 'Bricolage Grotesque', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("STOP", 1016, 634);

  // Main road
  const roadGrad = ctx.createLinearGradient(0, 692, 0, 856);
  roadGrad.addColorStop(0, "#364448");
  roadGrad.addColorStop(0.3, "#2a363a");
  roadGrad.addColorStop(1, "#1b2427");
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 692, 1440, 164);

  // Road lines
  ctx.strokeStyle = "rgba(226, 236, 236, 0.65)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 697);
  ctx.lineTo(738, 697);
  ctx.moveTo(1165, 697);
  ctx.lineTo(1440, 697);
  ctx.stroke();

  ctx.strokeStyle = "rgba(226, 236, 236, 0.5)";
  ctx.beginPath();
  ctx.moveTo(0, 848);
  ctx.lineTo(1440, 848);
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = "rgba(253, 230, 138, 0.82)";
  ctx.lineWidth = 4;
  ctx.setLineDash([38, 28]);
  ctx.beginPath();
  ctx.moveTo(0, 774);
  ctx.lineTo(1440, 774);
  ctx.stroke();
  ctx.restore();

  // Lane direction arrows, centered in the driving lane
  const laneY = 736; // smaller moves both up, larger moves both down
  const arrowColor = "rgba(143, 243, 228, 0.52)";
  ctx.fillStyle = arrowColor;

  // Straight arrow
  ctx.beginPath();
  ctx.moveTo(650, laneY - 4);
  ctx.lineTo(686, laneY - 4);
  ctx.lineTo(686, laneY - 11);
  ctx.lineTo(706, laneY);
  ctx.lineTo(686, laneY + 11);
  ctx.lineTo(686, laneY + 4);
  ctx.lineTo(650, laneY + 4);
  ctx.closePath();
  ctx.fill();

  // Turn arrow shaft
  ctx.save();
  ctx.strokeStyle = arrowColor;
  ctx.lineWidth = 8;
  ctx.lineCap = "butt";
  ctx.beginPath();
  ctx.moveTo(966, laneY);
  ctx.lineTo(992, laneY);
  ctx.quadraticCurveTo(1016, laneY, 1016, laneY - 24);
  ctx.lineTo(1016, laneY - 48);
  ctx.stroke();
  ctx.restore();

  // Turn arrow head
  ctx.beginPath();
  ctx.moveTo(1016, laneY - 68);
  ctx.lineTo(1027, laneY - 48);
  ctx.lineTo(1005, laneY - 48);
  ctx.closePath();
  ctx.fill();

  // Foreground grass verge
  ctx.fillStyle = "#1b6e59";
  ctx.fillRect(0, 856, 1440, 44);
  ctx.fillStyle = "#0b4a4d";
  ctx.fillRect(0, 856, 1440, 6);
}

function drawClubhouse3D(ctx) {
  const cx = 1310;
  const cy = 548;
  const yaw = 0.16;
  const P = (x, y, z) => project(x, y, z, yaw, cx, cy);
  const box = (x0, x1, y0, y1, z0, z1, color, extra = {}) =>
    drawBox3D(ctx, { cx, cy, yaw, x0, x1, y0, y1, z0, z1, color, ambient: 0.7, ...extra });

  drawShadow(ctx, cx, cy + 4, 112, 12, 0.26);
  box(-94, 94, 0, 10, -34, 46, STYLE.stone);
  box(-86, 86, 10, 76, -32, 30, STYLE.plaster);

  // Full-height glazing with slim mullions
  const pts = [P(-78, 14, 30.5), P(34, 14, 30.5), P(34, 70, 30.5), P(-78, 70, 30.5)];
  const g = ctx.createLinearGradient(pts[3].sx, pts[3].sy, pts[1].sx, pts[1].sy);
  g.addColorStop(0, "#d6f1f0");
  g.addColorStop(0.5, "#4f98a3");
  g.addColorStop(1, "#14424a");
  fillPoly(ctx, pts, g, "#20383d", 1.2);
  for (let x = -62; x < 34; x += 16) box(x, x + 2, 14, 70, 30, 32, STYLE.frame);

  // Timber screen
  for (let x = 42; x < 82; x += 7) box(x, x + 4, 10, 76, 30, 34, STYLE.wood);

  // Thin floating roof on slender columns
  for (const x of [-92, -30, 32, 90]) box(x, x + 3, 10, 80, 42, 45, STYLE.frame);
  box(-104, 104, 80, 88, -40, 52, STYLE.plaster, { roofColor: STYLE.stone });
  box(-104, 104, 77, 80, 50, 53, STYLE.wood);

  const lp = P(-22, 80, 54);
  ctx.fillStyle = "#20383d";
  ctx.beginPath();
  ctx.roundRect(lp.sx - 40, lp.sy - 9, 80, 17, 3);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 11px 'Bricolage Grotesque', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Clubhouse", lp.sx, lp.sy + 3.5);
}

function drawGarden(ctx) {
  const rand = seeded(23);
  const dot2 = (x, y, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  // Keep the garden off the driveway
  ctx.save();
  ctx.beginPath();
  for (const [x, y] of [[0, 500], [1440, 500], [1440, 644], [1144, 644], [1150, 586], [905, 586], [859, 644], [0, 644]]) ctx.lineTo(x, y);
  ctx.clip();
  const lawn = ctx.createLinearGradient(0, 538, 0, 644);
  lawn.addColorStop(0, "#8cbf72");
  lawn.addColorStop(1, "#5f9f58");
  ctx.fillStyle = lawn;
  ctx.fillRect(0, 538, 1440, 106);

  // Clipped hedge along the foot of the buildings
  for (let x = 4; x < 1440; x += 9) dot2(x, 540 + rand() * 3, 7, rand() < 0.5 ? "#2f6b45" : "#3b7d4e");

  // Walking path
  ctx.strokeStyle = "#e6d8bd";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(0, 578);
  for (let x = 0; x < 1440; x += 240) ctx.quadraticCurveTo(x + 120, x % 480 ? 562 : 594, x + 240, 578);
  ctx.stroke();

  // Flower beds
  for (const x of [330, 500, 690, 790, 1250, 1390]) {
    ctx.fillStyle = "#7a5640";
    ctx.beginPath();
    ctx.ellipse(x, 601, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 34; i++) {
      dot2(x - 29 + rand() * 58, 594 + rand() * 10, 2.6, ["#ee6f8e", "#f6c445", "#ffffff", "#3f8655"][i % 4]);
    }
  }

  // Benches
  ctx.fillStyle = "#8a5a3b";
  for (const x of [440, 750]) {
    ctx.fillRect(x, 586, 36, 4);
    ctx.fillRect(x, 594, 36, 5);
    ctx.fillRect(x + 3, 590, 3, 15);
    ctx.fillRect(x + 30, 590, 3, 15);
  }

  // Fountain
  for (const [ry, rx, y, color] of [[10, 36, 597, "#d9d2c3"], [7, 29, 595, "#6fc3cf"]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(595, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(235,252,255,0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const dx of [-17, -8, 8, 17]) {
    ctx.moveTo(595, 593);
    ctx.quadraticCurveTo(595 + dx * 0.6, 562, 595 + dx, 594);
  }
  ctx.stroke();

  ctx.restore();

  // Small trees and palms
  for (const [x, h] of [[497, 66], [711, 70], [1205, 74]]) drawPalm3D(ctx, x, 588, h);
  for (const [x, y] of [[95, 530], [235, 540], [320, 548], [890, 546], [1418, 534]]) drawTree3D(ctx, x, y, 0.72);
}

function drawCompoundWalls3D(ctx) {
  const box = (x0, x1, y0, y1, d, color, cy = 642) =>
    drawBox3D(ctx, {
      cx: (x0 + x1) / 2, cy, x0: (x0 - x1) / 2, x1: (x1 - x0) / 2,
      y0, y1, z0: -d, z1: d, color, ambient: 0.76,
    });
  const segment = (from, to, pillars) => {
    box(from, to, 0, 20, 6, [236, 219, 190]);
    box(from, to, 0, 6, 7, [150, 92, 70]);
    box(from, to, 20, 23, 7, [156, 88, 66]);
    ctx.fillStyle = "#2d3a3c";
    for (let x = from + 5; x < to - 4; x += 10) ctx.fillRect(x, 604, 1.6, 17);
    ctx.fillRect(from, 607, to - from, 2);
    for (const px of pillars) {
      box(px, px + 18, 0, 42, 8, [163, 98, 74], 644);
      box(px - 2, px + 20, 42, 47, 9, [236, 219, 190], 644);
      drawShadowlessGlow(ctx, px + 9, 592);
    }
  };

  segment(0, 856, [55, 205, 355, 505, 655, 838]);
  segment(1175, 1440, [1175, 1300, 1415]);

  const quad = (lo, hi, color) =>
    fillPoly(ctx, [[856, 642 - lo], [890, 610 - lo], [890, 610 - hi], [856, 642 - hi]].map(([sx, sy]) => ({ sx, sy })), color);
  quad(0, 20, "#d3bf9f");
  quad(0, 6, "#83503e");
  quad(20, 23, "#8a4e3b");
  ctx.strokeStyle = "#2d3a3c";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let x = 862; x < 890; x += 9) {
    const base = 642 - ((x - 856) * 32) / 34 - 23;
    ctx.moveTo(x, base);
    ctx.lineTo(x, base - 15);
  }
  ctx.moveTo(856, 605);
  ctx.lineTo(890, 573);
  ctx.stroke();
}

function drawShadowlessGlow(ctx, x, y) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, 13);
  g.addColorStop(0, "rgba(255,214,140,0.95)");
  g.addColorStop(1, "rgba(255,214,140,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - 13, y - 13, 26, 26);
  ctx.fillStyle = "#fff2cf";
  ctx.fillRect(x - 2.5, y - 4, 5, 8);
}

function drawGateArch3D(ctx) {
  // Pillar shadows
  drawShadow(ctx, 902, 614, 24, 6, 0.42);
  drawShadow(ctx, 1162, 614, 24, 6, 0.42);

  const box = (cx, x0, x1, y0, y1, z0, z1, color, ambient, roofColor) =>
    drawBox3D(ctx, { cx, cy: 614, yaw: 0, x0, x1, y0, y1, z0, z1, color, ambient, roofColor });

  // Left & Right 3D Gate Pillars with teal inlay
  for (const px of [902, 1162]) {
    box(px, -14, 14, 0, 124, -12, 12, C.dark, 0.72, C.deep);
    box(px, -9, 9, 16, 108, 11, 13, C.deep, 0.85);
  }

  // Lintel beam, coral top trim, teal LED strip
  box(1032, -158, 158, 114, 152, -14, 14, C.dark, 0.75, C.deep);
  box(1032, -146, 146, 152, 157, -12, 14, C.coral, 0.85);
  box(1032, -158, 158, 112, 117, 13, 15, C.teal, 0.9);

  // MY SOCIETY Sign
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 17px 'Bricolage Grotesque', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MY SOCIETY", 1032, 490);
}

function drawBasementParking3D(ctx) {
  const shape = (pts, fill) => fillPoly(ctx, pts.map(([sx, sy]) => ({ sx, sy })), fill);
  const lines = (segs, stroke, width) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const seg of segs) seg.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };

  // Inner driveway from gate apron to ramp start
  const innerRoad = ctx.createLinearGradient(0, 588, 0, 550);
  innerRoad.addColorStop(0, "#3a494e");
  innerRoad.addColorStop(0.5, "#283438");
  innerRoad.addColorStop(1, "#0f191c");
  shape([[926, 588], [1106, 588], [1070, 550], [962, 550]], innerRoad);

  // Ramp retaining walls and coping
  shape([[922, 588], [958, 550], [958, 534], [922, 580]], "#9eb4b6");
  shape([[1110, 588], [1074, 550], [1074, 534], [1110, 580]], "#9eb4b6");
  lines([[[922, 580], [958, 534]], [[1110, 580], [1074, 534]]], "#dce7e7", 2.5);

  // Downward chevrons
  lines(
    [[[1002, 574], [1016, 566], [1030, 574]], [[1005, 563], [1016, 556], [1027, 563]]],
    "rgba(143, 243, 228, 0.45)",
    2
  );

  // Tunnel mouth and ceiling light
  const tunnelGrad = ctx.createLinearGradient(0, 524, 0, 552);
  tunnelGrad.addColorStop(0, "#020b0d");
  tunnelGrad.addColorStop(1, "#091b1e");
  shape([[958, 552], [958, 524], [1074, 524], [1074, 552]], tunnelGrad);
  ctx.fillStyle = "rgba(143, 243, 228, 0.25)";
  ctx.fillRect(974, 526, 84, 3);

  drawBasementPortalFrame3D(ctx);
}

function drawBasementPortalFrame3D(ctx) {
  // Portal header beam & side pillars
  ctx.fillStyle = "#052a2c";
  ctx.fillRect(952, 510, 128, 15);
  ctx.fillStyle = "#0b4a4d";
  ctx.fillRect(952, 523, 128, 2.5);
  ctx.fillStyle = "#11373a";
  ctx.fillRect(952, 525, 7, 27);
  ctx.fillRect(1073, 525, 7, 27);

  // "P" Parking badge + BASEMENT PARKING label
  ctx.fillStyle = "#0fa3a8";
  ctx.beginPath();
  ctx.roundRect(960, 512.5, 11, 10, 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 8px 'Bricolage Grotesque', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("P", 965.5, 520.5);

  ctx.fillStyle = "#e6fbf8";
  ctx.font = "700 8px 'Bricolage Grotesque', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("BASEMENT PARKING", 975, 520.5);
}

function drawGuardCabinAndCamera3D(ctx, state) {
  const {
    guardInsideOpacity = 1,
    guardInsideX = 0,
    guardInsideParcel = false,
    scanOpacity = 0,
    scanScale = 0.35,
  } = state;
  const rr = (x, y, w, h, r, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };
  const circle = (x, y, r, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const box = (x0, x1, y0, y1, z0, z1, color, ambient, roofColor) =>
    drawBox3D(ctx, { cx: 1167, cy: 606, yaw: -0.08, x0, x1, y0, y1, z0, z1, color, ambient, roofColor });

  drawShadow(ctx, 1167, 608, 44, 7, 0.44);

  // Cabin body, roof overhang, coral band
  box(-35, 35, 0, 70, -20, 20, C.white, 0.78, C.deep);
  box(-41, 41, 70, 81, -24, 24, C.deep, 0.72, C.dark);
  box(-35, 35, 66, 70, 19, 21, C.coral, 0.85);

  // Recessed window
  rr(1142, 554, 50, 28, 3, "#052a2c");
  rr(1145, 557, 44, 22, 2, "rgba(143, 243, 228, 0.42)");

  // Guard inside silhouette
  if (guardInsideOpacity > 0.01) {
    ctx.save();
    ctx.globalAlpha *= guardInsideOpacity;
    ctx.translate(guardInsideX, 0);
    circle(1167, 566, 5, "#021516");
    ctx.beginPath();
    ctx.moveTo(1157, 579);
    ctx.quadraticCurveTo(1167, 571, 1177, 579);
    ctx.closePath();
    ctx.fill();
    if (guardInsideParcel) {
      rr(1172, 571, 9, 7, 1, "#be8954");
      rr(1172, 573, 9, 1.5, 0, "#dfd0b6");
    }
    ctx.restore();
  }

  // ANPR Camera mounted on cabin roof
  rr(1136, 520, 6, 12, 2, "#052a2c");
  rr(1120, 514, 22, 12, 3, "#0b4a4d");
  circle(1122, 520, 3.5, "#8ff3e4");

  // ANPR Scan Beam
  if (scanOpacity > 0.01) {
    ctx.save();
    ctx.globalAlpha *= scanOpacity;
    ctx.translate(1120, 521);
    ctx.scale(scanScale, scanScale);
    ctx.translate(-1120, -521);
    const bg = ctx.createLinearGradient(1120, 521, 1020, 630);
    bg.addColorStop(0, "rgba(143, 243, 228, 0.8)");
    bg.addColorStop(1, "rgba(15, 163, 168, 0)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(1120, 521);
    ctx.lineTo(985, 622);
    ctx.lineTo(1055, 638);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawBarricade3D(ctx, state) {
  const { barrierVerified = false, barrierOpen = 0 } = state;
  drawShadow(ctx, 1115, 618, 18, 5, 0.42);

  // 3D Pedestal
  drawBox3D(ctx, {
    cx: 1115, cy: 618, yaw: 0, x0: -13, x1: 13, y0: 0, y1: 45, z0: -8, z1: 8,
    color: C.dark, roofColor: C.deep, ambient: 0.72,
  });

  ctx.fillStyle = "#0fa3a8";
  ctx.beginPath();
  ctx.roundRect(1106, 578, 18, 12, 2);
  ctx.fill();

  // Status LED
  ctx.fillStyle = barrierVerified ? "#0fa3a8" : "#ff7a59";
  ctx.beginPath();
  ctx.arc(1115, 570, 5, 0, Math.PI * 2);
  ctx.fill();

  // Boom arm
  ctx.save();
  ctx.translate(1108, 592);
  if (barrierOpen > 0) ctx.rotate(barrierOpen * Math.PI * 0.42);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#052a2c";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-184, -5, 188, 10, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ff7a59";
  for (const rx of [-170, -130, -90, -50]) ctx.fillRect(rx, -5, 18, 10);

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-96, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-101, -1.5, 10, 3);
  ctx.restore();
}

function drawStreetLamp3D(ctx, x) {
  ctx.fillStyle = "#334347";
  ctx.fillRect(x, 536, 5, 156);
  ctx.strokeStyle = "#334347";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 2, 538);
  ctx.quadraticCurveTo(x + 16, 528, x + 26, 536);
  ctx.stroke();
  ctx.fillStyle = "#0b4a4d";
  ctx.beginPath();
  ctx.roundRect(x + 20, 534, 12, 5, 2);
  ctx.fill();
}

// Fixed camera distance in scene pixels
const CAMERA = 1600;

function project(lx, ly, lz, yaw, cx, cy, size = 1) {
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  const rx = lx * cos + lz * sin;
  const rz = -lx * sin + lz * cos;
  const persp = CAMERA / (CAMERA - rz * size);
  return {
    sx: cx + rx * size * persp,
    sy: cy - (ly * COS_P - rz * SIN_P) * size * persp,
    depth: rz * COS_P + ly * SIN_P,
  };
}

// Stable pseudo-random so details never flicker between frames
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function drawBox3D(
  ctx,
  { cx, cy, yaw = 0, x0, x1, y0, y1, z0, z1, color, specAmt = 0.08, ambient = 0.56, roofColor = null }
) {
  const p = [
    [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
    [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1],
  ].map(([x, y, z]) => project(x, y, z, yaw, cx, cy));

  [
    { idx: [3, 2, 6, 7], n: [0, 0, 1] },
    { idx: [0, 1, 5, 4], n: [0, 0, -1] },
    { idx: [1, 2, 6, 5], n: [1, 0, 0] },
    { idx: [0, 3, 7, 4], n: [-1, 0, 0] },
    { idx: [4, 5, 6, 7], n: [0, 1, 0], top: true },
  ]
    .map((f) => ({
      ...f,
      wn: rotateY(f.n, yaw),
      depth: f.idx.reduce((s, i) => s + p[i].depth, 0) / 4,
    }))
    .filter((f) => dot(f.wn, VIEW) > 0.001)
    .sort((a, b) => a.depth - b.depth)
    .forEach((f) => {
      const base = shade(f.top ? roofColor || color : color, f.wn, { ambient, diffAmt: 0.44, specAmt });
      const pts = f.idx.map((i) => p[i]);
      let fill = rgb(base);
      // Ambient occlusion: walls darken towards the ground
      if (!f.top && y1 - y0 > 30) {
        fill = ctx.createLinearGradient(0, pts[2].sy, 0, pts[0].sy);
        fill.addColorStop(0, rgb(mix(base, [255, 244, 226], 0.16)));
        fill.addColorStop(0.7, rgb(base));
        fill.addColorStop(1, rgb(mix(base, C.dark, 0.22)));
      }
      fillPoly(ctx, pts, fill);
    });
}

// Materials shared by towers, clubhouse and walls
const STYLE = {
  plaster: [244, 240, 232],
  stone: [178, 170, 158],
  wood: [176, 118, 74],
  frame: [39, 68, 74],
};

function drawTower3D(ctx, cfg) {
  const { cx, cy, yaw, w, d, h, floors, wing } = cfg;
  const hw = w / 2;
  const hd = d / 2;
  const rand = seeded(Math.round(cx * 31 + h));
  const P = (x, y, z) => project(x, y, z, yaw, cx, cy);
  const box = (x0, x1, y0, y1, z0, z1, color, extra = {}) =>
    drawBox3D(ctx, { cx, cy, yaw, x0, x1, y0, y1, z0, z1, color, ambient: 0.7, ...extra });
  const face = (x0, x1, y0, y1, z, fill) =>
    fillPoly(ctx, [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)], fill);
  const cream = [238, 223, 196];
  const brown = [156, 88, 66];

  drawShadow(ctx, cx + 18, cy + 4, hw * 1.35, 14, 0.34);
  box(-hw, hw, 0, h, -hd, hd, cream);

  const stilt = 30;
  const step = (h - stilt) / floors;
  const flat = hw - 15; // one flat on each side of the staircase

  for (let f = 0; f < floors; f++) {
    const y = stilt + f * step;
    box(-hw - 1, hw + 1, y, y + 2.5, -hd, hd + 1.5, [250, 243, 228]); // floor band

    for (const x of [-hw + 4, 15]) {
      const win = flat - 8;
      // Bedroom window with sunshade
      face(x, x + win * 0.38, y + 8, y + step - 7, hd + 0.5, "#35535c");
      face(x + win * 0.19, x + win * 0.19 + 1, y + 8, y + step - 7, hd + 0.7, "#cfdcdc");
      box(x - 2, x + win * 0.38 + 2, y + step - 7, y + step - 5, hd, hd + 6, brown);

      // Balcony: dark doorway, solid parapet and steel rail
      const bx = x + win * 0.46;
      const bw = flat - (bx - x) - 4;
      face(bx, bx + bw, y + 3, y + step - 4, hd + 0.5, rand() < 0.12 ? "#f4c57e" : "#2b444b");
      box(bx - 1, bx + bw + 1, y + 2, y + 10, hd, hd + 9, brown);
      face(bx, bx + bw, y + 13, y + 14, hd + 9, "#45565a");
      for (let r = bx + 3; r < bx + bw; r += 5) face(r, r + 0.8, y + 10, y + 13, hd + 9, "#45565a");

      // Lived-in details: washing on the line, AC units
      if (rand() < 0.3) {
        for (let i = 0; i < 3; i++) {
          const color = ["#d9536f", "#3f7fb5", "#e9b23c", "#5a9a68"][Math.floor(rand() * 4)];
          face(bx + 3 + i * 7, bx + 8 + i * 7, y + 12, y + 19, hd + 9.5, color);
        }
      }
      if (rand() < 0.4) box(x + 2, x + 13, y + 2, y + 7, hd, hd + 4, [222, 226, 224]);
    }

    // Staircase window
    face(-6, 6, y + 6, y + step - 6, hd + 3.5, "#7ca6ac");

    // Side windows on the wall that faces the camera
    const sx = yaw < 0 ? hw + 0.4 : -hw - 0.4;
    fillPoly(ctx, [P(sx, y + 8, -10), P(sx, y + 8, 10), P(sx, y + step - 6, 10), P(sx, y + step - 6, -10)], "#3d5d66");
  }

  // Staircase column frame
  for (const x of [-12, 8]) box(x, x + 4, stilt, h + 20, hd, hd + 5, brown);
  box(-12, 12, h + 16, h + 22, hd - 6, hd + 6, brown);

  // Stilt parking with pillars
  face(-hw + 1, hw - 1, 0, stilt - 2, hd + 0.6, "#2f3b3d");
  for (let x = -hw; x <= hw - 6; x += (w - 6) / 4) box(x, x + 6, 0, stilt, hd, hd + 4, [190, 178, 160]);

  // Terrace parapet, lift room and black water tanks
  box(-hw - 2, hw + 2, h, h + 8, -hd - 1, hd + 2, brown, { roofColor: [196, 184, 164] });
  box(-hw * 0.55, -hw * 0.15, h + 8, h + 28, -18, 8, cream);
  for (const tx of [hw * 0.25, hw * 0.6]) box(tx, tx + 17, h + 8, h + 24, -8, 8, [52, 56, 58]);

  const sign = P(0, h - 2, hd + 8);
  ctx.fillStyle = "#3b241b";
  ctx.fillRect(sign.sx - 22, sign.sy - 10, 44, 13);
  ctx.fillStyle = "#fbeed3";
  ctx.font = "800 10px 'Bricolage Grotesque', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Wing ${wing}`, sign.sx, sign.sy);
}

function drawTree3D(ctx, x, y, s) {
  const rand = seeded(Math.round(x * 13 + 7));
  drawShadow(ctx, x + 14 * s, y + 82 * s, 42 * s, 9 * s, 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "#6b4c39";
  ctx.fillRect(-3.5, 34, 7, 48);

  // Rounded canopy built from overlapping clusters, sunlit on the upper left
  for (const [color, ox, oy, r] of [
    ["#24583f", 14, 22, 22], ["#24583f", -16, 24, 20], ["#347350", 2, 6, 30],
    ["#4d8f55", -10, 0, 21], ["#75ab5b", -13, -8, 13],
  ]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(ox + Math.cos(a) * r, oy + Math.sin(a) * r, 3 + rand() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPalm3D(ctx, x, base, h) {
  drawShadow(ctx, x + 8, base, 24, 6, 0.3);
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "#8a6a4f";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.quadraticCurveTo(x - 7, base - h * 0.55, x + 3, base - h);
  ctx.stroke();
  const tx = x + 3;
  const ty = base - h;
  [[-38, 12], [-30, -14], [-8, -28], [18, -24], [36, -6], [32, 18]].forEach(([dx, dy], i) => {
    ctx.fillStyle = i % 2 ? "#3f8655" : "#2b6846";
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + dx * 0.5, ty + dy - 14, tx + dx, ty + dy);
    ctx.quadraticCurveTo(tx + dx * 0.45, ty + dy * 0.3, tx, ty);
    ctx.fill();
  });
  ctx.restore();
}

// Road grain, warm sunlight and soft haze on the horizon
function drawAtmosphere(ctx) {
  const rand = seeded(99);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = rand() < 0.5 ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.2)";
    ctx.fillRect(rand() * 1440, 700 + rand() * 144, 1.5, 1);
  }
  const haze = ctx.createLinearGradient(0, 470, 0, 590);
  haze.addColorStop(0, "rgba(255,236,214,0)");
  haze.addColorStop(0.65, "rgba(255,236,214,0.42)");
  haze.addColorStop(1, "rgba(255,236,214,0)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 470, 1440, 120);

  const sun = ctx.createRadialGradient(180, 330, 0, 180, 330, 760);
  sun.addColorStop(0, "rgba(255,214,160,0.26)");
  sun.addColorStop(1, "rgba(255,214,160,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 1440, 900);
}

// The static scene is painted once per size, so animation frames stay cheap
let staticCache = null;
if (typeof document !== "undefined") document.fonts?.ready.then(() => (staticCache = null));

export function drawSociety3D(ctx, width, height, state = {}, drawBehindBarricade = null) {
  const s = Math.max(width / 1440, height / 900);

  ctx.save();
  ctx.translate((width - 1440 * s) / 2, height - 900 * s);
  ctx.scale(s, s);

  const m = ctx.getTransform();
  const { width: pw, height: ph } = ctx.canvas;
  const key = [pw, ph, m.a, m.e, m.f].join();

  if (staticCache?.key !== key) {
    const canvas = document.createElement("canvas");
    canvas.width = pw;
    canvas.height = ph;
    const c = canvas.getContext("2d");
    c.setTransform(m);

    drawSkyline(c);
    drawGroundAndRoads(c);
    drawAtmosphere(c);
    for (const [cx, yaw, wing] of [[390, -0.2, "A"], [604, -0.14, "B"], [818, -0.08, "C"], [1032, 0, "D"]]) {
      drawTower3D(c, { cx, cy: 537, yaw, w: 142, d: 54, h: 240, floors: 7, wing });
    }
    drawClubhouse3D(c);
    drawGarden(c);
    drawBasementParking3D(c);
    drawCompoundWalls3D(c);
    for (const lx of [175, 480, 1295]) drawStreetLamp3D(c, lx);

    staticCache = { key, canvas };
  }

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(staticCache.canvas, 0, 0);
  ctx.restore();

  drawBehindBarricade?.(ctx);
  drawBarricade3D(ctx, state);
  drawGateArch3D(ctx);
  drawGuardCabinAndCamera3D(ctx, state);
  ctx.restore();
}

export function drawSocietyGateForeground3D(ctx, width, height, state = {}) {
  const s = Math.max(width / 1440, height / 900);

  ctx.save();
  ctx.translate((width - 1440 * s) / 2, height - 900 * s);
  ctx.scale(s, s);
  drawBasementPortalFrame3D(ctx);
  drawBarricade3D(ctx, state);
  drawGateArch3D(ctx);
  drawGuardCabinAndCamera3D(ctx, state);
  ctx.restore();
}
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
  cyan: [143, 243, 228],
  coral: [255, 122, 89],
  white: [255, 255, 255],
  facade: [237, 244, 244],
  facadeSide: [182, 206, 208],
  wall: [234, 243, 243],
  wallTrim: [197, 214, 214],
  glassTop: [155, 245, 232],
  glassMid: [20, 158, 163],
  glassDark: [7, 59, 62],
  trunk: [92, 64, 51],
  pole: [51, 67, 71],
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

/**
 * Draw an extruded 3D box centered in X/Z at (cx, cy) from y0 to y1.
 * Returns projected front/side/top face data if needed.
 */


function drawGroundAndRoads(ctx) {
  // Distant misty hills & low-poly skyline
  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.fillStyle = "#9bc2c6";
  ctx.beginPath();
  ctx.moveTo(0, 545);
  ctx.quadraticCurveTo(180, 512, 360, 540);
  ctx.quadraticCurveTo(540, 536, 720, 532);
  ctx.quadraticCurveTo(910, 524, 1100, 518);
  ctx.quadraticCurveTo(1270, 528, 1440, 542);
  ctx.lineTo(1440, 600);
  ctx.lineTo(0, 600);
  ctx.closePath();
  ctx.fill();

  for (const [bx, by, bw, bh] of [
    [42, 482, 44, 75],
    [96, 462, 38, 95],
    [1315, 458, 46, 98],
    [1370, 486, 38, 70],
  ]) {
    ctx.fillRect(bx, by, bw, bh);
  }
  ctx.restore();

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

/**
 * Draw a 3D residential tower with extruded body, side windows, roof crown, and balconies.
 */


function drawClubhouse3D(ctx) {
  const cx = 1310;
  const cy = 570;
  const yaw = 0.16;
  const P = (x, y, z) => project(x, y, z, yaw, cx, cy, 1);

  drawShadow(ctx, cx, cy + 4, 108, 12, 0.26);

  drawBox3D(ctx, {
    cx,
    cy,
    yaw,
    x0: -92,
    x1: 92,
    y0: 0,
    y1: 108,
    z0: -32,
    z1: 32,
    color: C.white,
    roofColor: C.deep,
    ambient: 0.72,
  });

  // Overhanging roof + coral fascia
  drawBox3D(ctx, {
    cx,
    cy,
    yaw,
    x0: -100,
    x1: 100,
    y0: 108,
    y1: 120,
    z0: -38,
    z1: 40,
    color: C.dark,
    roofColor: C.deep,
    ambient: 0.65,
  });
  drawBox3D(ctx, {
    cx,
    cy,
    yaw,
    x0: -92,
    x1: 92,
    y0: 104,
    y1: 108,
    z0: 31,
    z1: 34,
    color: C.coral,
    ambient: 0.85,
  });

  // Two large glass bays
  for (const gx of [-74, 8]) {
    const pts = [P(gx, 16, 32.6), P(gx + 66, 16, 32.6), P(gx + 66, 86, 32.6), P(gx, 86, 32.6)];
    const g = ctx.createLinearGradient(pts[3].sx, pts[3].sy, pts[1].sx, pts[1].sy);
    g.addColorStop(0, "#9bf5e8");
    g.addColorStop(0.5, "#149ea3");
    g.addColorStop(1, "#073b3e");
    fillPoly(ctx, pts, g, "#052a2c", 1.2);
  }

  // CLUBHOUSE label
  const lp = P(0, 128, 28);
  ctx.fillStyle = "#0b4a4d";
  ctx.font = "700 11px 'Bricolage Grotesque', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("CLUBHOUSE", lp.sx, lp.sy);
}



function drawCompoundWalls3D(ctx) {
  const drawWallSegment = (x0, x1, pillars, grilles, hedges) => {
    const cx = (x0 + x1) / 2;
    const hw = (x1 - x0) / 2;
    drawBox3D(ctx, {
      cx,
      cy: 642,
      yaw: 0,
      x0: -hw,
      x1: hw,
      y0: 0,
      y1: 64,
      z0: -6,
      z1: 6,
      color: C.wall,
      roofColor: C.deep,
      ambient: 0.78,
    });
    // Coping
    drawBox3D(ctx, {
      cx,
      cy: 642,
      yaw: 0,
      x0: -hw,
      x1: hw,
      y0: 62,
      y1: 68,
      z0: -7,
      z1: 7,
      color: C.deep,
      ambient: 0.65,
    });

    for (const px of pillars) {
      drawBox3D(ctx, {
        cx: px + 10,
        cy: 644,
        yaw: 0,
        x0: -10,
        x1: 10,
        y0: 0,
        y1: 78,
        z0: -8,
        z1: 8,
        color: C.wallTrim,
        roofColor: C.dark,
        ambient: 0.74,
      });
      drawBox3D(ctx, {
        cx: px + 10,
        cy: 644,
        yaw: 0,
        x0: -12,
        x1: 12,
        y0: 76,
        y1: 82,
        z0: -9,
        z1: 9,
        color: C.dark,
        ambient: 0.65,
      });
    }

    for (const [gx, gw] of grilles) {
      ctx.fillStyle = "rgba(5, 42, 44, 0.9)";
      ctx.fillRect(gx, 588, gw, 22);
      ctx.strokeStyle = "#0fa3a8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let bx = gx + 15; bx < gx + gw; bx += 20) {
        ctx.moveTo(bx, 588);
        ctx.lineTo(bx, 610);
      }
      ctx.stroke();
    }

    for (const [hx, hw2] of hedges) {
      const g = ctx.createLinearGradient(0, 626, 0, 645);
      g.addColorStop(0, "#359c7f");
      g.addColorStop(1, "#0d3d30");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(hx, 628, hw2, 17, 8.5);
      ctx.fill();
    }
  };

  drawWallSegment(
    0,
    825,
    [55, 205, 355, 505, 655, 805],
    [
      [95, 90],
      [245, 90],
      [395, 90],
      [545, 90],
      [695, 90],
    ],
    [
      [35, 76],
      [135, 76],
      [245, 76],
      [395, 76],
      [545, 76],
      [695, 76],
    ]
  );

  drawWallSegment(
    1175,
    1440,
    [1175, 1300, 1415],
    [
      [1210, 75],
      [1335, 68],
    ],
    [[1215, 165]]
  );
}

function drawGateArch3D(ctx) {
  // Pillar shadows
  drawShadow(ctx, 902, 614, 24, 6, 0.42);
  drawShadow(ctx, 1162, 614, 24, 6, 0.42);

  // Left & Right 3D Gate Pillars
  for (const px of [902, 1162]) {
    drawBox3D(ctx, {
      cx: px,
      cy: 614,
      yaw: 0,
      x0: -14,
      x1: 14,
      y0: 0,
      y1: 124,
      z0: -12,
      z1: 12,
      color: C.dark,
      roofColor: C.deep,
      ambient: 0.72,
    });
    // Vertical teal inlay
    drawBox3D(ctx, {
      cx: px,
      cy: 614,
      yaw: 0,
      x0: -9,
      x1: 9,
      y0: 16,
      y1: 108,
      z0: 11,
      z1: 13,
      color: C.deep,
      ambient: 0.85,
    });
  }

  // Overhead 3D Lintel Beam
  drawBox3D(ctx, {
    cx: 1032,
    cy: 614,
    yaw: 0,
    x0: -158,
    x1: 158,
    y0: 114,
    y1: 152,
    z0: -14,
    z1: 14,
    color: C.dark,
    roofColor: C.deep,
    ambient: 0.75,
  });
  // Coral top trim & Teal bottom LED strip
  drawBox3D(ctx, {
    cx: 1032,
    cy: 614,
    yaw: 0,
    x0: -146,
    x1: 146,
    y0: 152,
    y1: 157,
    z0: -12,
    z1: 14,
    color: C.coral,
    ambient: 0.85,
  });
  drawBox3D(ctx, {
    cx: 1032,
    cy: 614,
    yaw: 0,
    x0: -158,
    x1: 158,
    y0: 112,
    y1: 117,
    z0: 13,
    z1: 15,
    color: C.teal,
    ambient: 0.9,
  });

  // MY SOCIETY Sign
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 17px 'Bricolage Grotesque', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MY SOCIETY", 1032, 490);
}

function drawBasementParking3D(ctx) {
  // Connecting inner driveway from gate apron (y=588) to ramp start (y=574)
  const innerRoad = ctx.createLinearGradient(0, 588, 0, 550);
  innerRoad.addColorStop(0, "#3a494e");
  innerRoad.addColorStop(0.5, "#283438");
  innerRoad.addColorStop(1, "#0f191c");
  ctx.fillStyle = innerRoad;
  ctx.beginPath();
  ctx.moveTo(926, 588);
  ctx.lineTo(1106, 588);
  ctx.lineTo(1070, 550);
  ctx.lineTo(962, 550);
  ctx.closePath();
  ctx.fill();

  // Left & Right concrete ramp retaining walls
  ctx.fillStyle = "#9eb4b6";
  ctx.beginPath();
  ctx.moveTo(922, 588);
  ctx.lineTo(958, 550);
  ctx.lineTo(958, 534);
  ctx.lineTo(922, 580);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(1110, 588);
  ctx.lineTo(1074, 550);
  ctx.lineTo(1074, 534);
  ctx.lineTo(1110, 580);
  ctx.closePath();
  ctx.fill();

  // Ramp side wall top coping
  ctx.strokeStyle = "#dce7e7";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(922, 580);
  ctx.lineTo(958, 534);
  ctx.moveTo(1110, 580);
  ctx.lineTo(1074, 534);
  ctx.stroke();

  // Subtle downward chevron & lane guide on the ramp
  ctx.strokeStyle = "rgba(143, 243, 228, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1002, 574);
  ctx.lineTo(1016, 566);
  ctx.lineTo(1030, 574);
  ctx.moveTo(1005, 563);
  ctx.lineTo(1016, 556);
  ctx.lineTo(1027, 563);
  ctx.stroke();

  // Dark underground tunnel mouth
  const tunnelGrad = ctx.createLinearGradient(0, 524, 0, 552);
  tunnelGrad.addColorStop(0, "#020b0d");
  tunnelGrad.addColorStop(1, "#091b1e");
  ctx.fillStyle = tunnelGrad;
  ctx.beginPath();
  ctx.moveTo(958, 552);
  ctx.lineTo(958, 524);
  ctx.lineTo(1074, 524);
  ctx.lineTo(1074, 552);
  ctx.closePath();
  ctx.fill();

  // Subtle interior ceiling light strip inside basement entrance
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
    scanOpacity = 0,
    scanScale = 0.35,
  } = state;

  drawShadow(ctx, 1167, 608, 44, 7, 0.44);

  // Cabin body
  drawBox3D(ctx, {
    cx: 1167,
    cy: 606,
    yaw: -0.08,
    x0: -35,
    x1: 35,
    y0: 0,
    y1: 70,
    z0: -20,
    z1: 20,
    color: C.white,
    roofColor: C.deep,
    ambient: 0.78,
  });
  // Roof overhang & coral band
  drawBox3D(ctx, {
    cx: 1167,
    cy: 606,
    yaw: -0.08,
    x0: -41,
    x1: 41,
    y0: 70,
    y1: 81,
    z0: -24,
    z1: 24,
    color: C.deep,
    roofColor: C.dark,
    ambient: 0.72,
  });
  drawBox3D(ctx, {
    cx: 1167,
    cy: 606,
    yaw: -0.08,
    x0: -35,
    x1: 35,
    y0: 66,
    y1: 70,
    z0: 19,
    z1: 21,
    color: C.coral,
    ambient: 0.85,
  });

  // Recessed window frame
  ctx.fillStyle = "#052a2c";
  ctx.beginPath();
  ctx.roundRect(1142, 554, 50, 28, 3);
  ctx.fill();

  ctx.fillStyle = "rgba(143, 243, 228, 0.42)";
  ctx.beginPath();
  ctx.roundRect(1145, 557, 44, 22, 2);
  ctx.fill();

  // Guard inside silhouette
  if (guardInsideOpacity > 0.01) {
    ctx.save();
    ctx.globalAlpha *= guardInsideOpacity;
    ctx.translate(guardInsideX, 0);
    ctx.fillStyle = "#021516";
    ctx.beginPath();
    ctx.arc(1167, 566, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1157, 579);
    ctx.quadraticCurveTo(1167, 571, 1177, 579);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ANPR Camera mounted on cabin roof
  ctx.fillStyle = "#052a2c";
  ctx.beginPath();
  ctx.roundRect(1136, 520, 6, 12, 2);
  ctx.fill();
  ctx.fillStyle = "#0b4a4d";
  ctx.beginPath();
  ctx.roundRect(1120, 514, 22, 12, 3);
  ctx.fill();
  ctx.fillStyle = "#8ff3e4";
  ctx.beginPath();
  ctx.arc(1122, 520, 3.5, 0, Math.PI * 2);
  ctx.fill();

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
    cx: 1115,
    cy: 618,
    yaw: 0,
    x0: -13,
    x1: 13,
    y0: 0,
    y1: 45,
    z0: -8,
    z1: 8,
    color: C.dark,
    roofColor: C.deep,
    ambient: 0.72,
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
  for (const rx of [-170, -130, -90, -50]) {
    ctx.fillRect(rx, -5, 18, 10);
  }

  ctx.fillStyle = "#ff7a59";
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

/**
 * Draw the complete 3D society scene onto the canvas.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width - CSS pixel width of canvas
 * @param {number} height - CSS pixel height of canvas
 * @param {object} state - { guardInsideOpacity, guardInsideX, scanOpacity, scanScale, barrierVerified }
 */

/**
 * Drop-in upgrade for Society3D.js
 * REPLACE these functions: project, drawBox3D, drawTower3D, drawTree3D, drawSociety3D
 * ADD: seeded, staticCache, drawAtmosphere
 * Everything else stays as it is.
 */

// Fixed camera distance in scene pixels (old formula divided by ~0 and flipped faces)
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

function drawTower3D(ctx, cfg) {
  const { cx, cy, yaw, w, d, h, floors, bays, coralBand = false } = cfg;
  const hw = w / 2;
  const hd = d / 2;
  const rand = seeded(Math.round(cx * 31 + h));
  const P = (x, y, z) => project(x, y, z, yaw, cx, cy);
  const box = (x0, x1, y0, y1, z0, z1, color, extra = {}) =>
    drawBox3D(ctx, { cx, cy, yaw, x0, x1, y0, y1, z0, z1, color, ambient: 0.66, ...extra });
  const face = (x0, x1, y0, y1, z, fill, stroke) =>
    fillPoly(ctx, [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)], fill, stroke, 0.7);

  drawShadow(ctx, cx + 22, cy + 4, hw * 1.45, 16, 0.38);

  const stone = [232, 228, 219]; // warm limestone cladding
  box(-hw, hw, 0, h, -hd, hd, stone, { roofColor: C.facadeSide });

  // Dark central core splits the facade into two wings
  box(-9, 9, 0, h + 16, hd - 2, hd + 3, C.deep);
  for (let y = 26; y < h; y += 11) face(-5, 5, y, y + 4, hd + 3.2, "rgba(143,243,228,0.3)");

  const lobby = 30;
  const step = (h - lobby - 6) / floors;
  const bayW = (w - 34) / bays;

  for (let f = 0; f < floors; f++) {
    const y = lobby + f * step;
    box(-hw - 2, hw + 2, y - 3, y, -hd, hd + 3, [250, 248, 242]); // floor slab

    for (let b = 0; b < bays; b++) {
      const x = -hw + 8 + b * (bayW + 18 / Math.max(bays - 1, 1));
      const top = y + step * 0.76;
      const a = P(x, top, hd);
      const z = P(x + bayW, y, hd);
      const lit = rand() < 0.14;
      const g = ctx.createLinearGradient(a.sx, a.sy, z.sx, z.sy);
      g.addColorStop(0, lit ? "#ffe9bd" : "#bfdce4");
      g.addColorStop(0.45, lit ? "#f2bd72" : "#4d7f8c");
      g.addColorStop(1, lit ? "#a9713f" : "#16353d");
      face(x, x + bayW, y, top, hd + 0.5, g, "#263b40");
      if (rand() < 0.45) face(x + 2, x + bayW * (0.2 + rand() * 0.25), y + 1, top - 1, hd + 0.7, "rgba(244,233,212,0.7)");
      face(x + bayW / 2 - 0.6, x + bayW / 2 + 0.6, y, top, hd + 0.8, "#263b40");
      // Glass balustrade with a steel handrail
      face(x - 2, x + bayW + 2, y, y + 9, hd + 7, "rgba(190,230,232,0.3)");
      face(x - 2, x + bayW + 2, y + 9, y + 10.4, hd + 7, "#4b5d61");
    }

    // Side windows on whichever wall faces the camera
    const sx = yaw < 0 ? hw + 0.4 : -hw - 0.4;
    for (const z0 of [-hd * 0.6, hd * 0.1]) {
      fillPoly(
        ctx,
        [P(sx, y + 5, z0), P(sx, y + 5, z0 + hd * 0.45), P(sx, y + step * 0.68, z0 + hd * 0.45), P(sx, y + step * 0.68, z0)],
        "#2d4d55"
      );
    }
  }

  // Lobby: stone plinth, warm glazing and canopy
  box(-hw - 3, hw + 3, 0, lobby - 4, -hd, hd + 2, [104, 104, 100]);
  face(-hw + 12, hw - 12, 0, lobby - 9, hd + 2.5, "#e8b978", "#263b40");
  for (let x = -hw + 24; x < hw - 12; x += 14) face(x, x + 1.5, 0, lobby - 9, hd + 2.8, "#263b40");
  box(-24, 24, lobby - 8, lobby - 4, hd, hd + 14, coralBand ? C.coral : C.dark);

  // Roof: parapet, lift room and water tanks
  box(-hw - 3, hw + 3, h, h + 7, -hd - 2, hd + 3, [210, 204, 193], { roofColor: C.facadeSide });
  box(-hw * 0.5, -hw * 0.08, h + 7, h + 25, -hd * 0.5, hd * 0.3, stone);
  for (const tx of [hw * 0.22, hw * 0.55]) box(tx, tx + 18, h + 7, h + 20, -8, 8, [70, 84, 88]);
  if (coralBand) box(-hw - 3, hw + 3, h + 7, h + 10, hd, hd + 3, C.coral, { ambient: 0.85 });
}

function drawTree3D(ctx, x, y, s) {
  const rand = seeded(Math.round(x * 13 + 7));
  drawShadow(ctx, x + 14 * s, y + 82 * s, 46 * s, 10 * s, 0.42);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  ctx.strokeStyle = "#564236";
  ctx.lineCap = "round";
  for (const [x0, y0, x1, y1, lw] of [[0, 80, 0, 24, 8], [0, 44, -18, 8, 4], [0, 34, 17, 4, 4]]) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  // Layered leaf dabs: shadow, mid tone, then sunlit on the upper left
  for (const [color, ox, oy, rx, ry, count] of [
    ["#163f2f", 3, 5, 40, 33, 90],
    ["#2c6644", 0, -2, 36, 29, 110],
    ["#5b8f4e", -9, -10, 26, 20, 70],
    ["#97b862", -14, -16, 16, 12, 30],
  ]) {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand());
      ctx.beginPath();
      ctx.ellipse(ox + Math.cos(a) * r * rx, oy + Math.sin(a) * r * ry, 3 + rand() * 4, 2 + rand() * 3, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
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

    drawGroundAndRoads(c);
    drawAtmosphere(c);
    drawTower3D(c, { cx: 820, cy: 570, yaw: -0.3, w: 145, d: 62, h: 320, floors: 9, bays: 2, coralBand: true });
    drawTower3D(c, { cx: 587, cy: 570, yaw: -0.34, w: 136, d: 58, h: 270, floors: 7, bays: 2 });
    drawTower3D(c, { cx: 1082, cy: 570, yaw: 0.28, w: 156, d: 60, h: 248, floors: 6, bays: 3 });
    drawClubhouse3D(c);
    for (const [tx, ty, ts] of [
      [95, 505, 1.05], [240, 518, 0.9], [420, 514, 0.95],
      [702, 516, 0.92], [965, 516, 0.88], [1405, 502, 1.05],
    ]) drawTree3D(c, tx, ty, ts);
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
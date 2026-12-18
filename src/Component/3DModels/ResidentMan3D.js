/**
 * Flat-Vector Cel-Shaded Resident Man renderer for HTML5 Canvas.
 * Matches the modern editorial vector illustration reference.
 * Same anchor/projection scale as Society3D.js, Guard3D.js and ResidentHome3D.js (PITCH = 0.24).
 *
 * API:
 *   drawResidentMan3D(ctx, { x, y, yaw, scale, pose, headTurn, time, shadow, ...palettes })
 *
 * pose: "seated" (default, relaxed crossed-leg sofa pose) | "standing" (feet at ly = 0)
 * headTurn: -1..1
 * time: seconds -> subtle breathing, head sway, blinking, gentle hanging-foot bob
 * palettes: shirtPal, pantsPal, skinPal, hairPal, slipperPal ([light, base, shadow])
 */

const PITCH = 0.24;
const COS_P = Math.cos(PITCH);

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/* ------------------------------------------------------------------ */
/* Vector drawing helpers                                              */
/* ------------------------------------------------------------------ */

function fillShape(ctx, V, fill, drawFn) {
  ctx.beginPath();
  drawFn(V);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function strokeLine(ctx, V, color, width, drawFn) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  drawFn(V);
  ctx.stroke();
  ctx.restore();
}

/** Sleek flat-vector navy sneaker with white rubber sole, collar trim, and laces. */
function drawSneaker(ctx, V, size, dir, scale, ankleX, ankleY, angleRad, shoePal) {
  const [shoeLight, shoeBase, shoeDark] = shoePal;
  const origin = V(ankleX, ankleY);

  ctx.save();
  ctx.translate(origin.x, origin.y);
  ctx.scale(dir, 1);
  ctx.rotate(angleRad);

  const u = size * 0.01;

  // Main sneaker upper
  ctx.fillStyle = shoeBase;
  ctx.beginPath();
  ctx.moveTo(-5.2 * u, -2.6 * u);
  ctx.quadraticCurveTo(-6.8 * u, 1.4 * u, -5.8 * u, 5.2 * u); // heel
  ctx.lineTo(17.2 * u, 5.2 * u);                              // sole line
  ctx.quadraticCurveTo(19.4 * u, 4.6 * u, 18.8 * u, 2.6 * u); // rounded toe
  ctx.quadraticCurveTo(15.6 * u, -0.5 * u, 8.8 * u, -1.8 * u);// vamp slope
  ctx.quadraticCurveTo(4.6 * u, -4.5 * u, 2.0 * u, -4.8 * u); // tongue
  ctx.quadraticCurveTo(-1.2 * u, -1.0 * u, -5.2 * u, -2.6 * u);// ankle collar
  ctx.closePath();
  ctx.fill();

  // Subtle heel counter shadow
  ctx.fillStyle = shoeDark;
  ctx.beginPath();
  ctx.moveTo(-6.0 * u, 1.0 * u);
  ctx.quadraticCurveTo(-6.4 * u, 3.6 * u, -5.8 * u, 5.2 * u);
  ctx.lineTo(1.8 * u, 5.2 * u);
  ctx.quadraticCurveTo(1.0 * u, 1.4 * u, -6.0 * u, 1.0 * u);
  ctx.closePath();
  ctx.fill();

  // Crisp white ankle collar trim
  ctx.strokeStyle = "#f4f6f8";
  ctx.lineWidth = Math.max(1.0, 1.35 * scale);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-4.8 * u, -2.2 * u);
  ctx.quadraticCurveTo(-1.2 * u, -0.5 * u, 1.8 * u, -4.2 * u);
  ctx.stroke();

  // Crisp white rubber sole
  ctx.fillStyle = "#f4f6f8";
  ctx.beginPath();
  ctx.moveTo(-6.0 * u, 4.6 * u);
  ctx.lineTo(18.4 * u, 4.6 * u);
  ctx.quadraticCurveTo(19.3 * u, 5.9 * u, 17.8 * u, 7.4 * u);
  ctx.lineTo(-5.2 * u, 7.4 * u);
  ctx.quadraticCurveTo(-6.4 * u, 6.2 * u, -6.0 * u, 4.6 * u);
  ctx.closePath();
  ctx.fill();

  // Thin dark pinstripe along top edge of sole
  ctx.strokeStyle = shoeLight;
  ctx.lineWidth = Math.max(0.7, 0.85 * scale);
  ctx.beginPath();
  ctx.moveTo(-5.8 * u, 5.2 * u);
  ctx.lineTo(17.9 * u, 5.2 * u);
  ctx.stroke();

  // Clean diagonal white laces
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1.1, 1.45 * scale);
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const lx = lerp(2.2, 9.8, t) * u;
    const ly = lerp(-3.5, -0.6, t) * u;
    ctx.beginPath();
    ctx.moveTo(lx - 1.15 * u, ly + 0.9 * u);
    ctx.lineTo(lx + 1.25 * u, ly - 0.55 * u);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Seamless flat-vector hanging hand (overlaps wrist upward by -2.4u so zero gap appears).
 * style: "leftRest" (4 fingers hanging down cleanly) | "kneeDrape" (thumb on left + 4 curved fingers)
 */
function drawVectorHand(ctx, V, size, dir, scale, wx, wy, rotRad, style, skinPal) {
  const [, skinBase, skinShadow] = skinPal;
  const origin = V(wx, wy);

  ctx.save();
  ctx.translate(origin.x, origin.y);
  ctx.scale(dir, 1);
  ctx.rotate(rotRad);

  const u = size * 0.01;
  const isKnee = style === "kneeDrape";

  if (style === "gripPhone") {
    // Side/3-quarter gripping hand: palm behind phone, thumb & curled fingers on edges
    ctx.fillStyle = skinBase;
    ctx.beginPath();
    ctx.roundRect(-3.6 * u, -3.2 * u, 7.2 * u, 8.2 * u, 2.8 * u);
    ctx.fill();

    // Curled fingers wrapping the right edge
    ctx.fillStyle = skinShadow;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.roundRect(1.8 * u, (-1.5 + i * 2.1) * u, 3.0 * u, 1.6 * u, 0.8 * u);
      ctx.fill();
    }

    // Thumb poised on the front/screen side
    ctx.fillStyle = skinBase;
    ctx.beginPath();
    ctx.roundRect(-4.6 * u, -1.2 * u, 3.4 * u, 4.4 * u, 1.4 * u);
    ctx.fill();

    ctx.restore();
    return;
  }

  // Seamless wrist-to-palm bridge (extends -2.6u up into forearm)
  ctx.fillStyle = skinBase;
  ctx.beginPath();
  ctx.moveTo(-3.6 * u, -2.6 * u);
  ctx.lineTo(3.6 * u, -2.6 * u);
  ctx.quadraticCurveTo(4.6 * u, 2.4 * u, 4.1 * u, 7.2 * u);
  ctx.lineTo(-3.8 * u, 7.0 * u);
  ctx.quadraticCurveTo(-4.4 * u, 2.2 * u, -3.6 * u, -2.6 * u);
  ctx.closePath();
  ctx.fill();

  // Subtle curved wrist crease line (instead of a gap)
  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = Math.max(0.75, 0.95 * scale);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-2.6 * u, -0.4 * u);
  ctx.quadraticCurveTo(0, 0.4 * u, 2.4 * u, -0.4 * u);
  ctx.stroke();

  if (isKnee) {
    // Inner thumb resting against the left side of the raised knee
    ctx.fillStyle = skinBase;
    ctx.beginPath();
    ctx.moveTo(-3.4 * u, 1.4 * u);
    ctx.quadraticCurveTo(-6.8 * u, 4.6 * u, -6.2 * u, 7.4 * u);
    ctx.quadraticCurveTo(-5.2 * u, 8.4 * u, -3.6 * u, 7.0 * u);
    ctx.lineTo(-2.4 * u, 4.8 * u);
    ctx.closePath();
    ctx.fill();

    // Subtle shadow inside thumb web
    ctx.strokeStyle = skinShadow;
    ctx.lineWidth = Math.max(0.8, 1.0 * scale);
    ctx.beginPath();
    ctx.moveTo(-3.4 * u, 4.8 * u);
    ctx.quadraticCurveTo(-3.8 * u, 6.2 * u, -3.5 * u, 7.2 * u);
    ctx.stroke();
  }

  // Four clean tapered fingers with warm shadow in lower tips
  const fingers = isKnee
    ? [
        { x: -2.5, len: 6.2, w: 1.02 },
        { x: -0.7, len: 7.2, w: 1.08 },
        { x: 1.2, len: 6.8, w: 1.04 },
        { x: 2.9, len: 5.4, w: 0.96 },
      ]
    : [
        { x: -2.6, len: 5.6, w: 0.98 },
        { x: -0.8, len: 6.8, w: 1.04 },
        { x: 1.0, len: 6.4, w: 1.02 },
        { x: 2.7, len: 5.0, w: 0.94 },
      ];

  // Cel shadow behind lower finger crevices
  ctx.fillStyle = skinShadow;
  ctx.beginPath();
  ctx.moveTo(-3.5 * u, 6.0 * u);
  ctx.lineTo(3.8 * u, 6.0 * u);
  ctx.lineTo(3.4 * u, 11.4 * u);
  ctx.lineTo(-3.0 * u, 11.6 * u);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < fingers.length; i++) {
    const f = fingers[i];
    ctx.fillStyle = skinBase;
    ctx.beginPath();
    ctx.moveTo((f.x - f.w) * u, 5.8 * u);
    ctx.lineTo((f.x + f.w) * u, 5.8 * u);
    ctx.lineTo((f.x + f.w * 0.74) * u, (5.8 + f.len) * u);
    ctx.arc(f.x * u, (5.8 + f.len) * u, f.w * 0.74 * u, 0, Math.PI);
    ctx.closePath();
    ctx.fill();

    if (i < fingers.length - 1) {
      ctx.strokeStyle = skinShadow;
      ctx.lineWidth = Math.max(0.8, 1.0 * scale);
      ctx.beginPath();
      ctx.moveTo((f.x + f.w * 0.92) * u, 5.6 * u);
      ctx.lineTo((f.x + f.w * 0.76) * u, (5.6 + f.len * 0.88) * u);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/** Sculpted bearded head matching the reference proportions, hair flicks, and clean expression. */
function drawVectorHead(ctx, V, size, dir, scale, hx, hy, headTurn, sway, blinkAmt, skinPal, hairPal) {
  const [, skinBase, skinShadow] = skinPal;
  const [, hairBase, hairDark] = hairPal;
  const origin = V(hx, hy);

  ctx.save();
  ctx.translate(origin.x, origin.y);
  ctx.scale(dir, 1);
  ctx.rotate(headTurn * 0.07 + sway * 0.3);

  const u = size * 0.01;
  const shiftX = clamp(headTurn, -1, 1) * 1.3 * u;

  // Back hair behind ear
  ctx.fillStyle = hairBase;
  ctx.beginPath();
  ctx.moveTo(-7.6 * u, -10.5 * u);
  ctx.quadraticCurveTo(-11.4 * u, -6.0 * u, -10.4 * u, 0.2 * u);
  ctx.quadraticCurveTo(-9.6 * u, 4.4 * u, -7.0 * u, 6.8 * u);
  ctx.lineTo(-4.4 * u, 4.0 * u);
  ctx.closePath();
  ctx.fill();

  // Left ear
  ctx.fillStyle = skinBase;
  ctx.beginPath();
  ctx.ellipse(-8.2 * u, 0.4 * u, 2.3 * u, 3.5 * u, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = Math.max(0.85, 1.15 * scale);
  ctx.beginPath();
  ctx.arc(-8.3 * u, 0.6 * u, 1.35 * u, -1.1, 1.6);
  ctx.stroke();

  // Main head / face shape (slightly broader, squarer male jaw)
  ctx.fillStyle = skinBase;
  ctx.beginPath();
  ctx.moveTo(-7.2 * u, -10.5 * u);
  ctx.lineTo(7.4 * u, -10.5 * u);
  ctx.quadraticCurveTo(9.0 * u, -5.2 * u, 8.8 * u, 2.8 * u);
  ctx.quadraticCurveTo(8.4 * u, 9.6 * u, 1.8 * u, 10.8 * u);
  ctx.quadraticCurveTo(-6.2 * u, 10.4 * u, -7.8 * u, 3.2 * u);
  ctx.closePath();
  ctx.fill();

  // Subtle side-of-face shadow plane
  ctx.fillStyle = skinShadow;
  ctx.globalAlpha = 0.22;
  ctx.beginPath();
  ctx.moveTo(-7.2 * u, -9.2 * u);
  ctx.lineTo(-3.6 * u, -9.2 * u);
  ctx.lineTo(-4.2 * u, 5.2 * u);
  ctx.lineTo(-7.6 * u, 3.2 * u);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Thick neat full beard + crisp mustache
  ctx.fillStyle = hairBase;
  ctx.beginPath();
  // Left sideburn
  ctx.moveTo(-7.6 * u, -2.2 * u);
  ctx.lineTo(-5.8 * u, -1.8 * u);
  // Cheek curve down to mustache
  ctx.quadraticCurveTo(-5.2 * u, 2.8 * u, -2.0 * u, 3.4 * u);
  // Flat crisp top of mustache
  ctx.lineTo(6.2 * u + shiftX * 0.35, 3.4 * u);
  // Right cheek up to temple
  ctx.quadraticCurveTo(8.2 * u, 2.2 * u, 8.4 * u, -0.8 * u);
  ctx.lineTo(9.0 * u, 0.2 * u);
  // Strong squared-rounded jaw & chin
  ctx.quadraticCurveTo(9.4 * u, 6.8 * u, 6.4 * u, 10.2 * u);
  ctx.quadraticCurveTo(1.8 * u, 12.2 * u, -4.6 * u, 10.2 * u);
  ctx.quadraticCurveTo(-8.0 * u, 7.6 * u, -7.6 * u, -2.2 * u);
  ctx.closePath();
  ctx.fill();

  // Subtle beard under-chin contour
  ctx.fillStyle = hairDark;
  ctx.beginPath();
  ctx.moveTo(-5.8 * u, 8.8 * u);
  ctx.quadraticCurveTo(1.4 * u, 11.4 * u, 6.8 * u, 8.8 * u);
  ctx.quadraticCurveTo(1.6 * u, 12.5 * u, -5.8 * u, 8.8 * u);
  ctx.closePath();
  ctx.fill();

  // Neat calm smile cutout inside beard (matching reference)
  const mx = 2.1 * u + shiftX * 0.55;
  const my = 5.4 * u;
  ctx.fillStyle = "#f2c39d";
  ctx.beginPath();
  ctx.roundRect(mx - 2.9 * u, my - 0.1 * u, 5.8 * u, 1.85 * u, 0.85 * u);
  ctx.fill();
  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = Math.max(0.65, 0.8 * scale);
  ctx.beginPath();
  ctx.moveTo(mx - 2.1 * u, my + 1.55 * u);
  ctx.lineTo(mx + 2.1 * u, my + 1.55 * u);
  ctx.stroke();

  // Thick clean rectangular eyebrows (closer to eyes like reference)
  ctx.fillStyle = hairBase;
  const drawBrow = (bx, by, w) => {
    ctx.beginPath();
    ctx.roundRect(bx - w * 0.5, by - 0.9 * u, w, 1.8 * u, 0.6 * u);
    ctx.fill();
  };
  drawBrow(-1.4 * u + shiftX, -3.7 * u, 4.6 * u);
  drawBrow(5.3 * u + shiftX, -3.6 * u, 4.2 * u);

  // Crisp dot eyes with smooth blink
  const drawEye = (ex, ey) => {
    if (blinkAmt > 0.8) {
      ctx.strokeStyle = hairBase;
      ctx.lineWidth = Math.max(1.1, 1.45 * scale);
      ctx.beginPath();
      ctx.moveTo(ex - 1.2 * u, ey);
      ctx.lineTo(ex + 1.2 * u, ey);
      ctx.stroke();
    } else {
      const ry = Math.max(0.5, 1.15 * u * (1 - blinkAmt * 0.85));
      ctx.fillStyle = hairBase;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 0.98 * u, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  drawEye(-1.4 * u + shiftX, -1.2 * u);
  drawEye(5.0 * u + shiftX, -1.2 * u);

  // Clean angular vector nose
  const nx = 2.0 * u + shiftX * 0.75;
  ctx.strokeStyle = skinShadow;
  ctx.lineWidth = Math.max(1.25, 1.65 * scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(nx, -3.0 * u);
  ctx.lineTo(nx + 1.2 * u, 1.5 * u);
  ctx.lineTo(nx - 0.7 * u, 1.8 * u);
  ctx.stroke();

  // Clean solid swept-up dark hair with two sleek right-side flicks (no harsh stripe)
  ctx.fillStyle = hairBase;
  ctx.beginPath();
  ctx.moveTo(-7.8 * u, -2.0 * u);
  ctx.quadraticCurveTo(-11.8 * u, -8.2 * u, -8.8 * u, -14.2 * u);
  ctx.quadraticCurveTo(-4.0 * u, -19.8 * u, 4.2 * u, -17.8 * u);
  // Two iconic swept hair flicks
  ctx.quadraticCurveTo(8.2 * u, -17.2 * u, 11.4 * u, -19.2 * u);
  ctx.quadraticCurveTo(10.6 * u, -14.8 * u, 13.4 * u, -14.6 * u);
  ctx.quadraticCurveTo(11.2 * u, -11.0 * u, 9.2 * u, -10.2 * u);
  ctx.quadraticCurveTo(9.8 * u, -7.2 * u, 8.2 * u, -5.2 * u);
  // Clean forehead hairline
  ctx.quadraticCurveTo(4.6 * u, -8.6 * u, -2.2 * u, -8.6 * u);
  ctx.quadraticCurveTo(-5.6 * u, -8.4 * u, -6.4 * u, -3.2 * u);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/* ------------------------------------------------------------------ */
/* Main renderer                                                       */
/* ------------------------------------------------------------------ */

export function drawResidentMan3D(ctx, {
  x,
  y,
  yaw = -Math.PI * 0.36,
  scale = 1,
  pose = "seated",
  headTurn = 0,
  phoneAction = 0,
  phoneTarget = null,
  time = 0,
  shadow = false,
  shirtPal = ["#518ba8", "#3f7894", "#29566d"],
  pantsPal = ["#2f4f66", "#203b4e", "#132634"],
  skinPal = ["#f7c296", "#f0ab75", "#d4824c"],
  hairPal = ["#25354a", "#131e2c", "#0a1018"],
  slipperPal = ["#2d3f54", "#1b2838", "#0f1722"],
}) {
  const standing = pose !== "seated";
  const size = 140 * scale;
  const dir = Math.cos(yaw) >= 0 ? 1 : -1;

  // Subtle idle motion
  const breathe = Math.sin(time * 2.0) * 0.007;
  const sway = Math.sin(time * 0.55) * 0.025 + Math.sin(time * 0.23) * 0.012;
  const footBob = Math.sin(time * 1.4) * 0.02;
  const blinkWave = (period, dur) => {
    const ph = time % period;
    return ph < dur ? Math.sin((ph / dur) * Math.PI) : 0;
  };
  const blinkAmt = Math.max(blinkWave(4.4, 0.15), blinkWave(7.6, 0.14));

  const cuffBase = shirtPal[1];
  const cuffShadow = shirtPal[2];

  const V = (ux, uy) => ({
    x: x + ux * size * dir,
    y: y - uy * COS_P * size,
  });

  /* ---------- optional floor shadow ---------- */
  if (shadow) {
    const c = V(standing ? 0.02 : 0.12, 0);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(1, 0.25);
    const r = size * 0.65;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, "rgba(15, 25, 35, 0.25)");
    g.addColorStop(1, "rgba(15, 25, 35, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (!standing) {
    /* ================================================================ */
    /* SEATED POSE (Relaxed Crossed-Leg Sofa Pose matching reference)   */
    /* ================================================================ */

    // 1. Far/resting left arm (continuous smooth curve into wrist — zero gap)
    fillShape(ctx, V, skinPal[1], (v) => {
      const shTop = v(-0.34, 0.91 + breathe);
      const elbOut = v(-0.58, 0.77 + breathe);
      const elbBot = v(-0.55, 0.68 + breathe);
      const wrIn = v(-0.37, 0.61 + breathe);
      const wrOut = v(-0.28, 0.63 + breathe);
      const foreTop = v(-0.34, 0.72 + breathe);
      const elbIn = v(-0.43, 0.74 + breathe);
      const shBot = v(-0.27, 0.85 + breathe);

      ctx.moveTo(shTop.x, shTop.y);
      ctx.quadraticCurveTo(v(-0.53, 0.86 + breathe).x, v(-0.53, 0.86 + breathe).y, elbOut.x, elbOut.y);
      ctx.quadraticCurveTo(v(-0.61, 0.71 + breathe).x, v(-0.61, 0.71 + breathe).y, elbBot.x, elbBot.y);
      ctx.lineTo(wrIn.x, wrIn.y);
      ctx.lineTo(wrOut.x, wrOut.y);
      ctx.quadraticCurveTo(foreTop.x, foreTop.y, elbIn.x, elbIn.y);
      ctx.lineTo(shBot.x, shBot.y);
    });
    // Subtle underside shadow & inner elbow crease on left arm
    fillShape(ctx, V, skinPal[2], (v) => {
      const a = v(-0.55, 0.68 + breathe);
      const b = v(-0.37, 0.61 + breathe);
      const c = v(-0.36, 0.645 + breathe);
      const d = v(-0.52, 0.71 + breathe);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
    });
    strokeLine(ctx, V, skinPal[2], Math.max(0.85, 1.1 * scale), (v) => {
      const a = v(-0.43, 0.74 + breathe);
      const b = v(-0.49, 0.76 + breathe);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    });
    // Left hand seamlessly attached to wrist
    drawVectorHand(ctx, V, size, dir, scale, -0.325, 0.635 + breathe, -0.05, "leftRest", skinPal);

    // 2. Supporting lower leg (connected hip/seat thigh -> vertical shin -> ankle -> sneaker)
    // Bare ankle
    fillShape(ctx, V, skinPal[1], (v) => {
      const a = v(0.24, 0.16);
      const b = v(0.325, 0.16);
      const c = v(0.325, 0.05);
      const d = v(0.24, 0.05);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
    });
    // Ankle shadow under pant cuff
    fillShape(ctx, V, skinPal[2], (v) => {
      const a = v(0.24, 0.16);
      const b = v(0.325, 0.16);
      const c = v(0.325, 0.125);
      const d = v(0.24, 0.135);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
    });
    // Planted sneaker on floor
    drawSneaker(ctx, V, size, dir, scale, 0.285, 0.072, 0.01, slipperPal);

    // Solid supporting seat + horizontal thigh + vertical shin (fixes floating pelvis gap!)
    fillShape(ctx, V, pantsPal[1], (v) => {
      const seatBack = v(-0.14, 0.56);
      const seatBot = v(-0.10, 0.43);
      const kneeIn = v(0.20, 0.44);
      const shinIn = v(0.21, 0.19);
      const shinOut = v(0.335, 0.19);
      const kneeOut = v(0.34, 0.60);

      ctx.moveTo(seatBack.x, seatBack.y);
      ctx.lineTo(seatBot.x, seatBot.y);
      ctx.lineTo(kneeIn.x, kneeIn.y);
      ctx.lineTo(shinIn.x, shinIn.y);
      ctx.lineTo(shinOut.x, shinOut.y);
      ctx.lineTo(kneeOut.x, kneeOut.y);
      ctx.lineTo(seatBack.x, seatBack.y);
    });
    // Deep cel shadow under crossed leg & along inner supporting shin
    fillShape(ctx, V, pantsPal[2], (v) => {
      const a = v(-0.10, 0.43);
      const b = v(0.20, 0.44);
      const c = v(0.21, 0.19);
      const d = v(0.25, 0.19);
      const e = v(0.26, 0.58);
      const f = v(-0.12, 0.54);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.lineTo(e.x, e.y);
      ctx.lineTo(f.x, f.y);
    });
    // Rolled cuff on planted leg
    fillShape(ctx, V, cuffBase, (v) => {
      const a = v(0.205, 0.215);
      const b = v(0.345, 0.215);
      const c = v(0.34, 0.155);
      const d = v(0.21, 0.155);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
    });
    strokeLine(ctx, V, cuffShadow, Math.max(0.85, 1.05 * scale), (v) => {
      const a = v(0.25, 0.215);
      const b = v(0.25, 0.155);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    });

    // 3. Torso (Broader, relaxed slate-blue crew-neck t-shirt)
    fillShape(ctx, V, shirtPal[1], (v) => {
      const neckL = v(-0.19, 1.0 + breathe);
      const shL = v(-0.31, 0.98 + breathe);
      const slLOut = v(-0.44, 0.89 + breathe);
      const slLIn = v(-0.33, 0.79 + breathe);
      const pitL = v(-0.25, 0.84 + breathe);
      const hipL = v(-0.16, 0.49);
      const hipR = v(0.12, 0.55);
      const pitR = v(0.09, 0.84 + breathe);
      const slRIn = v(0.21, 0.85 + breathe);
      const slROut = v(0.21, 0.98 + breathe);
      const shR = v(0.06, 1.0 + breathe);
      const neckR = v(-0.04, 1.0 + breathe);

      ctx.moveTo(neckL.x, neckL.y);
      ctx.lineTo(shL.x, shL.y);
      ctx.lineTo(slLOut.x, slLOut.y);
      ctx.lineTo(slLIn.x, slLIn.y);
      ctx.lineTo(pitL.x, pitL.y);
      ctx.quadraticCurveTo(v(-0.21, 0.67).x, v(-0.21, 0.67).y, hipL.x, hipL.y);
      ctx.lineTo(hipR.x, hipR.y);
      ctx.lineTo(pitR.x, pitR.y);
      ctx.lineTo(slRIn.x, slRIn.y);
      ctx.lineTo(slROut.x, slROut.y);
      ctx.lineTo(shR.x, shR.y);
      ctx.lineTo(neckR.x, neckR.y);
      ctx.quadraticCurveTo(v(-0.115, 0.94 + breathe).x, v(-0.115, 0.94 + breathe).y, neckL.x, neckL.y);
    });

    // Clean cel-shaded t-shirt left-side shadow & natural curved waist folds
    fillShape(ctx, V, shirtPal[2], (v) => {
      const a = v(-0.25, 0.84 + breathe);
      const b = v(-0.19, 0.82 + breathe);
      const c = v(-0.14, 0.64);
      const d = v(-0.05, 0.60);
      const e = v(-0.15, 0.49);
      const f = v(-0.21, 0.67);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.lineTo(e.x, e.y);
      ctx.lineTo(f.x, f.y);
    });
    // Subtle curved shirt folds (matching reference, no floating chevron)
    strokeLine(ctx, V, shirtPal[2], Math.max(1.2, 1.7 * scale), (v) => {
      ctx.moveTo(v(-0.16, 0.77 + breathe).x, v(-0.16, 0.77 + breathe).y);
      ctx.quadraticCurveTo(v(-0.06, 0.75 + breathe).x, v(-0.06, 0.75 + breathe).y, v(0.02, 0.76 + breathe).x, v(0.02, 0.76 + breathe).y);
    });
    strokeLine(ctx, V, shirtPal[2], Math.max(1.1, 1.45 * scale), (v) => {
      ctx.moveTo(v(-0.14, 0.69).x, v(-0.14, 0.69).y);
      ctx.quadraticCurveTo(v(-0.04, 0.68).x, v(-0.04, 0.68).y, v(0.03, 0.70).x, v(0.03, 0.70).y);
    });
    // Right sleeve inner seam crease
    strokeLine(ctx, V, shirtPal[2], Math.max(1.0, 1.3 * scale), (v) => {
      ctx.moveTo(v(0.09, 0.84 + breathe).x, v(0.09, 0.84 + breathe).y);
      ctx.lineTo(v(0.12, 0.94 + breathe).x, v(0.12, 0.94 + breathe).y);
    });

    // 4. Right arm (2-bone IK reach -> pickup -> hold & tap phone)
    const smooth01 = (v) => {
      const k = clamp(v, 0, 1);
      return k * k * (3 - 2 * k);
    };
    const reachT = smooth01(phoneAction / 0.34);
    const liftT = smooth01((phoneAction - 0.34) / 0.36);
    const tapT = phoneAction > 0.76 ? Math.sin(clamp((phoneAction - 0.76) / 0.2, 0, 1) * Math.PI) : 0;

    // Cushion phone target in man's local (ux, uy) coordinates
    const targetUx = phoneTarget ? phoneTarget.ux : 0.92;
    const targetUy = phoneTarget ? phoneTarget.uy : 0.48;

    // Wrist trajectory: knee (0.405, 0.835) -> cushion phone -> viewing pose (0.38, 0.94)
    const restWr = [0.405, 0.835];
    const holdWr = [0.38, 0.94 - tapT * 0.018];
    const armWrX = lerp(lerp(restWr[0], targetUx, reachT), holdWr[0], liftT);
    const armWrY = lerp(lerp(restWr[1], targetUy, reachT), holdWr[1], liftT) + Math.sin(liftT * Math.PI) * 0.06;

    // Shoulder subtly leans toward the phone during reach, then settles back
    const leanAmt = Math.sin(reachT * Math.PI * 0.5) * (1 - liftT * 0.85);
    const shX = 0.20 + leanAmt * 0.05;
    const shY = 0.92 - leanAmt * 0.03 + breathe;

    // 2-bone IK for natural upper arm & forearm proportions (clamped so forearm never stretches)
    const L1 = 0.30;
    const L2 = 0.29;
    const dxRaw = armWrX - shX;
    const dyRaw = (armWrY + breathe) - shY;
    const rawDist = Math.hypot(dxRaw, dyRaw) || 0.001;
    const dist = clamp(rawDist, 0.08, L1 + L2 - 0.005);
    const clampedWrX = shX + (dxRaw / rawDist) * dist;
    const clampedWrY = shY + (dyRaw / rawDist) * dist;
    const baseAngle = Math.atan2(dyRaw, dxRaw);
    const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
    // Elbow stays outward/above while reaching down, then drops naturally below while holding phone
    const bendSign = lerp(0.75, -0.95, liftT);
    const elbAngle = baseAngle + Math.acos(cosA) * bendSign;
    const armElbX = shX + Math.cos(elbAngle) * L1;
    const armElbY = shY + Math.sin(elbAngle) * L1;

    // Draw upper arm + forearm as smooth tapered capsule shapes
    const drawArmSeg = (ax, ay, bx, by, rA, rB) => {
      const ang = Math.atan2(by - ay, bx - ax);
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      fillShape(ctx, V, skinPal[1], (v) => {
        const p1 = v(ax + nx * rA, ay + ny * rA);
        const p2 = v(bx + nx * rB, by + ny * rB);
        const p3 = v(bx - nx * rB, by - ny * rB);
        const p4 = v(ax - nx * rA, ay - ny * rA);
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.lineTo(p4.x, p4.y);
      });
      // Elbow joint circle for seamless bend
      const jc = V(bx, by);
      ctx.fillStyle = skinPal[1];
      ctx.beginPath();
      ctx.arc(jc.x, jc.y, rB * size, 0, Math.PI * 2);
      ctx.fill();
    };

    if (phoneAction <= 0.01) {
      fillShape(ctx, V, skinPal[1], (v) => {
        const shTop = v(0.20, 0.975 + breathe);
        const elbTop = v(0.38, 0.965 + breathe);
        const wrOut = v(0.45, 0.82 + breathe);
        const wrIn = v(0.365, 0.81 + breathe);
        const elbIn = v(0.32, 0.885 + breathe);
        const shBot = v(0.20, 0.865 + breathe);

        ctx.moveTo(shTop.x, shTop.y);
        ctx.quadraticCurveTo(v(0.31, 0.99 + breathe).x, v(0.31, 0.99 + breathe).y, elbTop.x, elbTop.y);
        ctx.quadraticCurveTo(v(0.45, 0.93 + breathe).x, v(0.45, 0.93 + breathe).y, wrOut.x, wrOut.y);
        ctx.lineTo(wrIn.x, wrIn.y);
        ctx.quadraticCurveTo(v(0.36, 0.87 + breathe).x, v(0.36, 0.87 + breathe).y, elbIn.x, elbIn.y);
        ctx.lineTo(shBot.x, shBot.y);
      });
      // Underside shadow on right upper arm
      fillShape(ctx, V, skinPal[2], (v) => {
        const a = v(0.20, 0.895 + breathe);
        const b = v(0.33, 0.905 + breathe);
        const c = v(0.32, 0.875 + breathe);
        const d = v(0.20, 0.865 + breathe);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
      });
    } else {
      drawArmSeg(shX, shY, armElbX, armElbY, 0.048, 0.04);
      drawArmSeg(armElbX, armElbY, clampedWrX, clampedWrY, 0.038, 0.03);
    }

    // 5. Crossed top leg (fuller thigh -> smooth raised knee -> angled shin -> cuff -> sneaker)
    const fBobY = footBob * 0.4;
    // Bare ankle of raised foot
    fillShape(ctx, V, skinPal[1], (v) => {
      const a = v(0.39, 0.56 + fBobY);
      const b = v(0.44, 0.61 + fBobY);
      const c = v(0.54, 0.52 + fBobY);
      const d = v(0.48, 0.47 + fBobY);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
    });
    // Hanging sneaker angled casually up-right
    drawSneaker(ctx, V, size, dir, scale, 0.515, 0.485 + fBobY, -0.58 + footBob * 0.55, slipperPal);

    // Crossed pant leg
    fillShape(ctx, V, pantsPal[1], (v) => {
      const hipBack = v(-0.16, 0.51);
      const hipBot = v(-0.07, 0.43);
      const innerKnee = v(0.18, 0.69);
      const cuffBot = v(0.38, 0.52 + fBobY);
      const cuffTop = v(0.44, 0.61 + fBobY);
      const kneeTop = v(0.26, 0.88);
      const thighTop = v(0.06, 0.77);

      ctx.moveTo(hipBack.x, hipBack.y);
      ctx.quadraticCurveTo(v(-0.16, 0.43).x, v(-0.16, 0.43).y, hipBot.x, hipBot.y);
      ctx.lineTo(innerKnee.x, innerKnee.y);
      ctx.lineTo(cuffBot.x, cuffBot.y);
      ctx.lineTo(cuffTop.x, cuffTop.y);
      ctx.quadraticCurveTo(v(0.36, 0.82).x, v(0.36, 0.82).y, kneeTop.x, kneeTop.y);
      ctx.quadraticCurveTo(v(0.17, 0.88).x, v(0.17, 0.88).y, thighTop.x, thighTop.y);
      ctx.lineTo(hipBack.x, hipBack.y);
    });
    // Deep cel shadow along underside of crossed thigh
    fillShape(ctx, V, pantsPal[2], (v) => {
      const a = v(-0.15, 0.47);
      const b = v(-0.07, 0.43);
      const c = v(0.18, 0.69);
      const d = v(0.14, 0.73);
      const e = v(-0.08, 0.51);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.lineTo(e.x, e.y);
    });
    // Organic curved fabric folds at knee bend
    strokeLine(ctx, V, pantsPal[2], Math.max(1.0, 1.35 * scale), (v) => {
      ctx.moveTo(v(0.15, 0.72).x, v(0.15, 0.72).y);
      ctx.quadraticCurveTo(v(0.18, 0.77).x, v(0.18, 0.77).y, v(0.17, 0.81).x, v(0.17, 0.81).y);
    });
    strokeLine(ctx, V, pantsPal[2], Math.max(0.9, 1.2 * scale), (v) => {
      ctx.moveTo(v(0.18, 0.69).x, v(0.18, 0.69).y);
      ctx.quadraticCurveTo(v(0.22, 0.73).x, v(0.22, 0.73).y, v(0.25, 0.72).x, v(0.25, 0.72).y);
    });
    // Rolled cuff on crossed leg
    fillShape(ctx, V, cuffBase, (v) => {
      const a = v(0.36, 0.54 + fBobY);
      const b = v(0.42, 0.63 + fBobY);
      const c = v(0.46, 0.60 + fBobY);
      const d = v(0.40, 0.51 + fBobY);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
    });
    strokeLine(ctx, V, cuffShadow, Math.max(0.85, 1.05 * scale), (v) => {
      ctx.moveTo(v(0.39, 0.585 + fBobY).x, v(0.39, 0.585 + fBobY).y);
      ctx.lineTo(v(0.43, 0.555 + fBobY).x, v(0.43, 0.555 + fBobY).y);
    });

    // 6. Right hand: kneeDrape at rest, or gripping the phone during pickup & hold
    const handStyle = phoneAction > 0.25 ? "gripPhone" : "kneeDrape";
    const handRot = phoneAction > 0.25 ? -0.22 * liftT : 0.06;
    const handX = phoneAction <= 0.01 ? armWrX : clampedWrX;
    const handY = phoneAction <= 0.01 ? armWrY + breathe : clampedWrY;
    drawVectorHand(ctx, V, size, dir, scale, handX, handY, handRot, handStyle, skinPal);

    // 7. Shorter sturdy neck + diagonal beard shadow + Head
    fillShape(ctx, V, skinPal[1], (v) => {
      const a = v(-0.185, 0.995 + breathe);
      const b = v(-0.045, 0.995 + breathe);
      const c = v(-0.055, 1.095 + breathe);
      const d = v(-0.175, 1.095 + breathe);
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(v(-0.115, 0.935 + breathe).x, v(-0.115, 0.935 + breathe).y, b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
    });
    // Crisp diagonal shadow cast by beard onto neck
    fillShape(ctx, V, skinPal[2], (v) => {
      const a = v(-0.175, 1.09 + breathe);
      const b = v(-0.055, 1.09 + breathe);
      const c = v(-0.05, 0.995 + breathe);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
    });

    drawVectorHead(ctx, V, size, dir, scale, -0.10, 1.155 + breathe, headTurn, sway, blinkAmt, skinPal, hairPal);
  } else {
    /* ================================================================ */
    /* STANDING POSE (Matching flat-vector cel-shaded style)            */
    /* ================================================================ */

    for (const lx of [-0.08, 0.09]) {
      fillShape(ctx, V, skinPal[1], (v) => {
        ctx.moveTo(v(lx - 0.036, 0.14).x, v(lx - 0.036, 0.14).y);
        ctx.lineTo(v(lx + 0.036, 0.14).x, v(lx + 0.036, 0.14).y);
        ctx.lineTo(v(lx + 0.034, 0.05).x, v(lx + 0.034, 0.05).y);
        ctx.lineTo(v(lx - 0.034, 0.05).x, v(lx - 0.034, 0.05).y);
      });
      drawSneaker(ctx, V, size, dir, scale, lx + 0.01, 0.072, 0, slipperPal);
      fillShape(ctx, V, lx < 0 ? pantsPal[2] : pantsPal[1], (v) => {
        ctx.moveTo(v(lx - 0.068, 0.78).x, v(lx - 0.068, 0.78).y);
        ctx.lineTo(v(lx + 0.068, 0.78).x, v(lx + 0.068, 0.78).y);
        ctx.lineTo(v(lx + 0.048, 0.18).x, v(lx + 0.048, 0.18).y);
        ctx.lineTo(v(lx - 0.048, 0.18).x, v(lx - 0.048, 0.18).y);
      });
      fillShape(ctx, V, cuffBase, (v) => {
        ctx.moveTo(v(lx - 0.052, 0.19).x, v(lx - 0.052, 0.19).y);
        ctx.lineTo(v(lx + 0.052, 0.19).x, v(lx + 0.052, 0.19).y);
        ctx.lineTo(v(lx + 0.05, 0.135).x, v(lx + 0.05, 0.135).y);
        ctx.lineTo(v(lx - 0.05, 0.135).x, v(lx - 0.05, 0.135).y);
      });
    }

    for (const s of [-1, 1]) {
      const ax = s * 0.205;
      fillShape(ctx, V, s < 0 ? skinPal[2] : skinPal[1], (v) => {
        ctx.moveTo(v(ax - 0.042, 1.12 + breathe).x, v(ax - 0.042, 1.12 + breathe).y);
        ctx.lineTo(v(ax + 0.042, 1.12 + breathe).x, v(ax + 0.042, 1.12 + breathe).y);
        ctx.lineTo(v(ax + s * 0.02 + 0.034, 0.75 + breathe).x, v(ax + s * 0.02 + 0.034, 0.75 + breathe).y);
        ctx.lineTo(v(ax + s * 0.02 - 0.034, 0.75 + breathe).x, v(ax + s * 0.02 - 0.034, 0.75 + breathe).y);
      });
      drawVectorHand(ctx, V, size, dir, scale, ax + s * 0.02, 0.77 + breathe, 0, s > 0 ? "kneeDrape" : "leftRest", skinPal);
    }

    fillShape(ctx, V, shirtPal[1], (v) => {
      ctx.moveTo(v(-0.07, 1.27 + breathe).x, v(-0.07, 1.27 + breathe).y);
      ctx.lineTo(v(-0.19, 1.25 + breathe).x, v(-0.19, 1.25 + breathe).y);
      ctx.lineTo(v(-0.27, 1.09 + breathe).x, v(-0.27, 1.09 + breathe).y);
      ctx.lineTo(v(-0.16, 1.06 + breathe).x, v(-0.16, 1.06 + breathe).y);
      ctx.lineTo(v(-0.15, 0.76).x, v(-0.15, 0.76).y);
      ctx.lineTo(v(0.15, 0.76).x, v(0.15, 0.76).y);
      ctx.lineTo(v(0.16, 1.06 + breathe).x, v(0.16, 1.06 + breathe).y);
      ctx.lineTo(v(0.27, 1.09 + breathe).x, v(0.27, 1.09 + breathe).y);
      ctx.lineTo(v(0.19, 1.25 + breathe).x, v(0.19, 1.25 + breathe).y);
      ctx.lineTo(v(0.07, 1.27 + breathe).x, v(0.07, 1.27 + breathe).y);
      ctx.quadraticCurveTo(v(0, 1.21 + breathe).x, v(0, 1.21 + breathe).y, v(-0.07, 1.27 + breathe).x, v(-0.07, 1.27 + breathe).y);
    });
    fillShape(ctx, V, shirtPal[2], (v) => {
      ctx.moveTo(v(-0.16, 1.11 + breathe).x, v(-0.16, 1.11 + breathe).y);
      ctx.lineTo(v(-0.09, 1.07 + breathe).x, v(-0.09, 1.07 + breathe).y);
      ctx.lineTo(v(-0.08, 0.76).x, v(-0.08, 0.76).y);
      ctx.lineTo(v(-0.15, 0.76).x, v(-0.15, 0.76).y);
    });

    fillShape(ctx, V, skinPal[1], (v) => {
      ctx.moveTo(v(-0.065, 1.265 + breathe).x, v(-0.065, 1.265 + breathe).y);
      ctx.quadraticCurveTo(v(0, 1.205 + breathe).x, v(0, 1.205 + breathe).y, v(0.065, 1.265 + breathe).x, v(0.065, 1.265 + breathe).y);
      ctx.lineTo(v(0.06, 1.36 + breathe).x, v(0.06, 1.36 + breathe).y);
      ctx.lineTo(v(-0.06, 1.36 + breathe).x, v(-0.06, 1.36 + breathe).y);
    });
    fillShape(ctx, V, skinPal[2], (v) => {
      ctx.moveTo(v(-0.06, 1.355 + breathe).x, v(-0.06, 1.355 + breathe).y);
      ctx.lineTo(v(0.06, 1.355 + breathe).x, v(0.06, 1.355 + breathe).y);
      ctx.lineTo(v(0.06, 1.27 + breathe).x, v(0.06, 1.27 + breathe).y);
    });

    drawVectorHead(ctx, V, size, dir, scale, 0.0, 1.425 + breathe, headTurn, sway, blinkAmt, skinPal, hairPal);
  }
}
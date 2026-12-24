// Realistic security guard from pre-rendered frames. No three.js needed for him.
// Put guard-walk.webp and guard-actions.webp in your public folder.
const BASE = "/"; // change if the images live elsewhere
const CW = 192, CH = 256, PITCH = 0.24;
const load = (name) => { if (typeof Image === "undefined") return null; const i = new Image(); i.src = BASE + name; return i; };
const WALK = load("models/guard-walk.webp"), ACT = load("models/guard-actions.webp");
const ease = (p, a, b) => { const t = Math.min(1, Math.max(0, (p - a) / (b - a))); return t * t * (3 - 2 * t); };
const wrap = (n, m) => ((n % m) + m) % m;

const SKIN = "#b98266", SKIN_SHADE = "#946248", SLEEVE = "#141c2e"; // match to the sprite

// one rounded stroke through three points (a curved finger, thumb or wrist)
function limb(ctx, color, width, x1, y1, cx, cy, x2, y2) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
}

// origin = phone center, +x = the way he faces (after mirroring)
// returns the canvas-space position of the rear camera/flash
function drawHandAndPhone(ctx, size, side, c, fx, fy) {
  const pw = Math.max(2.5, size * (0.015 + 0.018 * (1 - Math.abs(c))));
  const ph = Math.max(6, size * 0.068);
  const f = Math.max(0.8, size * 0.0095); // finger thickness
  const angle = -c * 0.26; // top tilts toward his face
  const camX = pw * 0.38;
  const camY = -ph * 0.3;

  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(angle);
  ctx.scale(side, 1);

  // forearm cuff and wrist, coming up from the elbow side
  limb(ctx, SLEEVE, f * 2.5, -ph * 0.8, ph * 0.82, -ph * 0.58, ph * 0.7, -ph * 0.38, ph * 0.54);
  limb(ctx, SKIN, f * 1.8, -ph * 0.38, ph * 0.54, -ph * 0.2, ph * 0.44, 0, ph * 0.28);

  // palm, behind/below the phone
  ctx.fillStyle = SKIN_SHADE;
  ctx.beginPath();
  ctx.ellipse(pw * 0.12, ph * 0.2, pw * 0.7, ph * 0.28, -0.22, 0, Math.PI * 2);
  ctx.fill();

  // phone body
  ctx.fillStyle = "#0b1016";
  ctx.beginPath();
  ctx.roundRect(-pw / 2, -ph / 2, pw, ph, Math.max(0.5, pw * 0.2));
  ctx.fill();
  // screen light on his side
  ctx.fillStyle = "rgba(170,225,255,.85)";
  ctx.fillRect(-pw / 2, -ph * 0.42, Math.max(0.5, pw * 0.2), ph * 0.84);
  // rear camera dot on the outward side
  ctx.fillStyle = "#263240";
  ctx.beginPath();
  ctx.arc(camX, camY, Math.max(0.4, pw * 0.14), 0, Math.PI * 2);
  ctx.fill();

  // four fingers curling from the back around the far edge, little finger shortest
  for (let i = 0; i < 4; i++) {
    const fy = ph * (-0.08 + i * 0.145);
    const reachIn = pw * (i === 3 ? 0.22 : 0.08);
    limb(ctx, i % 2 ? SKIN_SHADE : SKIN, f,
      pw * 0.42, fy + f * 0.45, pw * 0.82, fy + f * 0.05, reachIn + pw * 0.15, fy - f * 0.25);
  }

  // thumb resting firmly along the near edge
  limb(ctx, SKIN, f * 1.3, -pw * 0.18, ph * 0.38, -pw * 0.72, ph * 0.18, -pw * 0.38, -ph * 0.1);
  ctx.restore();

  const ox = side * camX;
  const oy = camY;
  return {
    x: fx + ox * Math.cos(angle) - oy * Math.sin(angle),
    y: fy + ox * Math.sin(angle) + oy * Math.cos(angle),
  };
}

export function drawGuard3D(ctx, state) {
  const { x, y, yaw = Math.PI * 0.85, scale = 1, walkPhase = 0, walkBlend = 1, opacity = 1,
    photo = 0, phoneFlash = true, scanTarget = null, carryParcel = 0, receiveParcel = 0 } = state;
  if (opacity <= 0.01) return;
  const size = 96 * scale;
  const active = photo > 0 && photo < 1;
  const reach = active ? ease(photo, 0.04, 0.18) * (1 - ease(photo, 0.9, 0.99)) : 0;
  const raise = active ? ease(photo, 0.22, 0.44) * (1 - ease(photo, 0.74, 0.9)) : 0;

  // pick the frame: 16 directions (rows), one column per pose
  const row = wrap(Math.round((yaw / (Math.PI * 2)) * 16), 16);
  const step = wrap(walkPhase / (Math.PI * 2), 1);
  let sheet = ACT, col = 0;
  if (receiveParcel > 0.5) col = 4;
  else if (carryParcel > 0.5) col = 5 + Math.floor(step * 8);
  else if (raise > 0.75) col = 3;
  else if (raise > 0.15) col = 2;
  else if (reach > 0.5) col = 1;
  else if (walkBlend > 0.4 && !active) { sheet = WALK; col = Math.floor(step * 16); }
  if (!sheet || !sheet.complete || !sheet.naturalWidth) return;

  const w = 0.6 * size, h = 0.8 * size;
  const left = x - w / 2, top = y - 0.9 * h; // feet land on (x, y)

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.save();
  ctx.translate(x, y); ctx.scale(size * 0.17, size * 0.055);
  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  sg.addColorStop(0, "rgba(2,12,16,.5)"); sg.addColorStop(1, "rgba(2,12,16,0)");
  ctx.fillStyle = sg; ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(sheet, col * CW, row * CH, CW, CH, left, top, w, h);

  // phone and gripping hand laid over the sprite
  const showPhone = active && raise > 0.15 && carryParcel <= 0.5 && receiveParcel <= 0.5;
  if (showPhone) {
    // where the raised phone is on screen
    const a = (row / 16) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), side = c >= 0 ? 1 : -1;
    const raised = raise > 0.75;
    const lx = raised ? 0.095 : 0.082;
    const lz = side * 0.025;
    const py = raised ? 0.519 : 0.451;
    const fx = x + (lx * c + lz * s) * size;
    const fy = y - (py * Math.cos(PITCH) - (-lx * s + lz * c) * Math.sin(PITCH)) * size;

    // skip overlay when facing away from camera (phone is behind his head/body)
    let bx = fx, by = fy;
    if (s <= 0.7) {
      ({ x: bx, y: by } = drawHandAndPhone(ctx, size, side, c, fx, fy));
    }

    if (!phoneFlash) { ctx.restore(); return; }

    const scan = ease(photo, 0.42, 0.5) * (1 - ease(photo, 0.72, 0.78));
    if (scan > 0.01 && scanTarget) {
      const { x: tx, y: ty } = scanTarget, sx = 15 * scale, sy = 5 * scale;
      const beam = ctx.createLinearGradient(bx, by, tx, ty);
      beam.addColorStop(0, `rgba(143,243,228,${0.65 * scan})`);
      beam.addColorStop(1, `rgba(15,163,168,${0.12 * scan})`);
      ctx.fillStyle = beam; ctx.beginPath();
      ctx.moveTo(bx, by); ctx.lineTo(tx - sx, ty - sy); ctx.lineTo(tx + sx, ty + sy); ctx.fill();
      const line = ty - sy + (((photo - 0.42) / 0.34) % 1) * sy * 2;
      ctx.strokeStyle = `rgba(143,243,228,${0.9 * scan})`;
      ctx.lineWidth = Math.max(1.2, 1.8 * scale);
      ctx.beginPath(); ctx.moveTo(tx - sx, line); ctx.lineTo(tx + sx, line); ctx.stroke();
      ctx.strokeRect(tx - sx, ty - sy, sx * 2, sy * 2);
    }
    const flash = ease(photo, 0.58, 0.6) * (1 - ease(photo, 0.6, 0.68));
    if (flash > 0) {
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, size * 0.22);
      g.addColorStop(0, `rgba(255,255,255,${flash})`); g.addColorStop(1, "rgba(220,245,255,0)");
      ctx.fillStyle = g; ctx.fillRect(bx - size * 0.22, by - size * 0.22, size * 0.44, size * 0.44);
    }
  }
  ctx.restore();
}
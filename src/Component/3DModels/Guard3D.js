// Realistic security guard from pre-rendered frames. No three.js needed for him.
// Put guard-walk.webp and guard-actions.webp in your public folder.
const BASE = "/"; // change if the images live elsewhere
const CW = 192, CH = 256, PITCH = 0.24;
const load = (name) => { if (typeof Image === "undefined") return null; const i = new Image(); i.src = BASE + name; return i; };
const WALK = load("guard-walk.webp"), ACT = load("guard-actions.webp");
const ease = (p, a, b) => { const t = Math.min(1, Math.max(0, (p - a) / (b - a))); return t * t * (3 - 2 * t); };
const wrap = (n, m) => ((n % m) + m) % m;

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

  if (active && phoneFlash) {
    // where the raised phone is on screen
    const a = (row / 16) * Math.PI * 2, side = Math.cos(a) >= 0 ? 1 : -1;
    const lx = 0.13, lz = side * 0.025;
    const fx = x + (lx * Math.cos(a) + lz * Math.sin(a)) * size;
    const fy = y - (0.535 * Math.cos(PITCH) - (-lx * Math.sin(a) + lz * Math.cos(a)) * Math.sin(PITCH)) * size;
    const scan = ease(photo, 0.42, 0.5) * (1 - ease(photo, 0.72, 0.78));
    if (scan > 0.01 && scanTarget) {
      const { x: tx, y: ty } = scanTarget, sx = 15 * scale, sy = 5 * scale;
      const beam = ctx.createLinearGradient(fx, fy, tx, ty);
      beam.addColorStop(0, `rgba(143,243,228,${0.65 * scan})`);
      beam.addColorStop(1, `rgba(15,163,168,${0.12 * scan})`);
      ctx.fillStyle = beam; ctx.beginPath();
      ctx.moveTo(fx, fy); ctx.lineTo(tx - sx, ty - sy); ctx.lineTo(tx + sx, ty + sy); ctx.fill();
      const line = ty - sy + (((photo - 0.42) / 0.34) % 1) * sy * 2;
      ctx.strokeStyle = `rgba(143,243,228,${0.9 * scan})`;
      ctx.lineWidth = Math.max(1.2, 1.8 * scale);
      ctx.beginPath(); ctx.moveTo(tx - sx, line); ctx.lineTo(tx + sx, line); ctx.stroke();
      ctx.strokeRect(tx - sx, ty - sy, sx * 2, sy * 2);
    }
    const flash = ease(photo, 0.58, 0.6) * (1 - ease(photo, 0.6, 0.68));
    if (flash > 0) {
      const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, size * 0.22);
      g.addColorStop(0, `rgba(255,255,255,${flash})`); g.addColorStop(1, "rgba(220,245,255,0)");
      ctx.fillStyle = g; ctx.fillRect(fx - size * 0.22, fy - size * 0.22, size * 0.44, size * 0.44);
    }
  }
  ctx.restore();
}
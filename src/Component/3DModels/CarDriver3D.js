// Car driver (visitor) from pre-rendered frames of the FBX model. No three.js at runtime.
// Put driver-sheet.webp in your public folder.
const BASE = "/"; // change if the image lives elsewhere
const CW = 192, CH = 256;
// sheet: 16 direction rows; columns 0-15 walk cycle, then the poses below
const WALK_FRAMES = 16, IDLE = 16, CROUCH = 17, CLOSE_DOOR = 18, GREET = 19;

const load = (name) => { if (typeof Image === "undefined") return null; const i = new Image(); i.src = BASE + name; return i; };
const SHEET = load("models/driver-sheet.webp");
const wrap = (n, m) => ((n % m) + m) % m;

/**
 * Draw the car driver stepping out of the car and walking to the guard.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state - { x, y, yaw, scale, walkPhase, walkBlend, opacity, crouch, closeDoor, greet }
 */
export function drawCarDriver3D(ctx, state) {
  const { x, y, yaw = 0, scale = 1, walkPhase = 0, walkBlend = 0, opacity = 1,
    crouch = 0, closeDoor = 0, greet = 0 } = state;
  if (opacity <= 0.01) return;
  if (!SHEET || !SHEET.complete || !SHEET.naturalWidth) return;

  const size = 96 * scale;
  const row = wrap(Math.round((yaw / (Math.PI * 2)) * 16), 16);

  let col = IDLE;
  if (crouch > 0.5) col = CROUCH;
  else if (closeDoor > 0.5) col = CLOSE_DOOR;
  else if (walkBlend > 0.4) col = Math.floor(wrap(walkPhase / (Math.PI * 2), 1) * WALK_FRAMES);
  else if (greet > 0.5) col = GREET;

  const w = 0.6 * size, h = 0.8 * size;

  ctx.save();
  ctx.globalAlpha *= opacity;

  // ground shadow
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size * 0.16, size * 0.052);
  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  sg.addColorStop(0, "rgba(2,12,16,.5)");
  sg.addColorStop(1, "rgba(2,12,16,0)");
  ctx.fillStyle = sg;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();

  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(SHEET, col * CW, row * CH, CW, CH, x - w / 2, y - 0.9 * h, w, h); // feet land on (x, y)
  ctx.restore();
}

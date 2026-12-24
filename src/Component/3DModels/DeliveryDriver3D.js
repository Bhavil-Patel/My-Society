// Delivery driver from pre-rendered frames of the FBX model. No three.js at runtime.
// Put delivery-sheet.webp and delivery-carry.webp in your public folder.
const BASE = "/"; // change if the images live elsewhere
const CW = 192, CH = 256;
// both sheets: 16 direction rows; columns 0-15 walk cycle, then idle, reach, give
const WALK_FRAMES = 16, IDLE = 16, REACH = 17, GIVE = 18;

const load = (name) => { if (typeof Image === "undefined") return null; const i = new Image(); i.src = BASE + name; return i; };
const EMPTY = load("/models/delivery-sheet.webp"), CARRY = load("/models/delivery-carry.webp");
const wrap = (n, m) => ((n % m) + m) % m;

/**
 * Draw the delivery driver standing/walking/carrying a parcel.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state - { x, y, yaw, scale, walkPhase, walkBlend, opacity, reachBag, carryParcel, giveParcel }
 */
export function drawDeliveryDriver3D(ctx, state) {
  const { x, y, yaw = 0, scale = 1, walkPhase = 0, walkBlend = 0, opacity = 1,
    reachBag = 0, carryParcel = 0, giveParcel = 0 } = state;
  if (opacity <= 0.01) return;
  const sheet = carryParcel > 0.25 ? CARRY : EMPTY;
  if (!sheet || !sheet.complete || !sheet.naturalWidth) return;

  const size = 96 * scale;
  const row = wrap(Math.round((yaw / (Math.PI * 2)) * 16), 16);

  let col = IDLE;
  if (reachBag > 0.5) col = REACH;
  else if (giveParcel > 0.5) col = GIVE;
  else if (walkBlend > 0.4) col = Math.floor(wrap(walkPhase / (Math.PI * 2), 1) * WALK_FRAMES);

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
  ctx.drawImage(sheet, col * CW, row * CH, CW, CH, x - w / 2, y - 0.9 * h, w, h); // feet land on (x, y)
  ctx.restore();
}
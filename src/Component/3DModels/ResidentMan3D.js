/**
 * Resident Man: renders the rigged FBX with Three.js (toon shaded) onto a 2D canvas.
 *
 *   await preloadResidentMan3D("/models/Male_Sitting_Pose.fbx");
 *   drawResidentMan3D(ctx, { x, y, yaw, scale, headTurn, phoneAction, phoneTarget, time });
 *
 * (x, y) is the floor anchor. Returns false while the model is still loading,
 * otherwise returns { hand } with the phone-holding hand position in canvas coordinates.
 */
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";

const PITCH = 0.24;
const COS_P = Math.cos(PITCH);
const UNIT = 117; // FBX units per 1.0 of the old ux/uy space
const PHONE_HOLD = { ux: 0.14, uy: 0.68 }; // chest-level viewing position
const MAX_LOOK_DOWN = 0.1; // radians below level; higher = head bows more
const VIEW = { left: -130, right: 130, top: 215, bottom: -45 };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (v) => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); };

let rig = null;
let loading = null;

export function preloadResidentMan3D(url = "/models/Male Sitting Pose.fbx") {
  if (!loading) {
    loading = new FBXLoader()
      .loadAsync(url)
      .then((model) => { rig = buildRig(model); })
      .catch((err) => { loading = null; throw err; });
  }
  return loading;
}

/* The body texture is not inside the FBX, so each mesh piece is coloured from code.
   Pieces are identified by their vertex count (specific to this model). */
const PART_BY_COUNT = {
  4194: "shirt", 3618: "legs", 3150: "skin", 2406: "hair", 2010: "bag",
  1746: "hood", 1590: "skin", 1068: "cap", 444: "glasses", 150: "cuff",
  132: "string", 96: "string", 90: "cap", 12: "glasses",
};

/** Group triangles into connected pieces and label every vertex. */
function labelParts(geometry) {
  const pos = geometry.attributes.position;
  const ids = new Map();
  const parent = [];
  const find = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const vid = [];
  for (let i = 0; i < pos.count; i++) {
    const key = `${pos.getX(i).toFixed(2)},${pos.getY(i).toFixed(2)},${pos.getZ(i).toFixed(2)}`;
    if (!ids.has(key)) { ids.set(key, parent.length); parent.push(parent.length); }
    vid.push(ids.get(key));
  }
  for (let i = 0; i < pos.count; i += 3) {
    parent[find(vid[i + 1])] = find(vid[i]);
    parent[find(vid[i + 2])] = find(vid[i]);
  }
  const size = {};
  for (let i = 0; i < pos.count; i++) size[find(vid[i])] = (size[find(vid[i])] || 0) + 1;
  return vid.map((v) => PART_BY_COUNT[size[find(v)]] || "shirt");
}

function makePhone() {
  const phone = new THREE.Group();
  const part = (w, h, d, color, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
    m.position.set(x, y, z);
    phone.add(m);
  };
  part(15, 27, 2.4, "#2a303a");               // body
  part(13, 24.5, 0.4, "#3a3519", 0, 0, -1.4); // screen, facing him
  part(5, 5, 0.8, "#0b0e12", -3.5, 9, 1.5);   // rear camera
  phone.visible = false;
  return phone;
}

function buildRig(model) {
  const gradient = new THREE.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, THREE.RedFormat);
  gradient.needsUpdate = true;

  let body = null;
  let eyes = null;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    if (/Body/i.test(o.name)) {
      body = o;
      o.material = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradient, side: THREE.DoubleSide });
    } else {
      // Face decals use the facial atlas embedded in the FBX
      const map = o.material.map.clone();
      o.material = new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.3 });
      if (/Eyes/i.test(o.name)) eyes = o;
    }
  });
  const parts = labelParts(body.geometry);
  body.geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(parts.length * 3), 3));

  const bone = (n) => model.getObjectByName("mixamorig" + n);
  const snapshot = () => {
    const list = [];
    model.traverse((o) => o.isBone && list.push([o, o.position.clone(), o.quaternion.clone()]));
    return list;
  };

  // which way the face points, in head-bone space (read before the sitting pose)
  model.updateMatrixWorld(true);
  const headForward = new THREE.Vector3(0, 0, 1).applyQuaternion(
    bone("Head").getWorldQuaternion(new THREE.Quaternion()).invert()
  );

  const mixer = new THREE.AnimationMixer(model);
  mixer.clipAction(model.animations.find((a) => a.duration > 0)).play();
  mixer.setTime(0);
  const seatedPose = snapshot(); // FBX sitting pose

  const holder = new THREE.Group();
  holder.add(model);
  const scene = new THREE.Scene();
  scene.add(holder, new THREE.HemisphereLight(0xffffff, 0x8a94a6, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-1, 2, 2);
  scene.add(sun);

  const camera = new THREE.OrthographicCamera(VIEW.left, VIEW.right, VIEW.top, VIEW.bottom, 1, 2000);
  camera.position.set(0, Math.sin(PITCH) * 800, COS_P * 800);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();

  // palm point the phone sits on
  const grip = new THREE.Object3D();
  grip.position.copy(bone("LeftHandMiddle1").position).multiplyScalar(0.7);
  bone("LeftHand").add(grip);
  const phone = makePhone();
  scene.add(phone);

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  return {
    model, holder, scene, camera, renderer, body, eyes, parts, bone, seatedPose, grip, phone,
    colorKey: "", headForward, look: 0, lastTime: 0,
  };
}

function paint(colors) {
  const key = JSON.stringify(colors);
  if (key === rig.colorKey) return;
  rig.colorKey = key;
  const { geometry } = rig.body;
  const pos = geometry.attributes.position;
  const out = geometry.attributes.color;
  const c = new THREE.Color();
  rig.parts.forEach((part, i) => {
    let hex = colors[part];
    if (part === "legs") {
      const h = pos.getY(i); // bind-pose height: sole, shoe, trousers
      hex = h < 3.5 ? "#f4f6f8" : h < 15 ? colors.shoe : colors.pants;
    }
    c.set(hex);
    out.setXYZ(i, c.r, c.g, c.b);
  });
  out.needsUpdate = true;
}

/** Rotate `bone` so that the point `end` swings toward `target` (world space). */
function aim(bone, end, target) {
  rig.holder.updateMatrixWorld(true);
  const origin = bone.getWorldPosition(new THREE.Vector3());
  const from = end.getWorldPosition(new THREE.Vector3()).sub(origin).normalize();
  const to = target.clone().sub(origin).normalize();
  const delta = new THREE.Quaternion().setFromUnitVectors(from, to);
  const parentQ = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  const worldQ = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(delta);
  bone.quaternion.copy(parentQ.invert().multiply(worldQ));
}

/** Two-bone IK: puts `grip` on `target`, bending the elbow toward `pole`. */
function solveArm(arm, fore, grip, target, pole) {
  rig.holder.updateMatrixWorld(true);
  const S = arm.getWorldPosition(new THREE.Vector3());
  const E = fore.getWorldPosition(new THREE.Vector3());
  const G = grip.getWorldPosition(new THREE.Vector3());
  const a = S.distanceTo(E);
  const b = E.distanceTo(G);
  const n = target.clone().sub(S);
  const d = clamp(n.length(), Math.abs(a - b) + 0.1, a + b - 0.1);
  n.normalize();
  const along = (a * a - b * b + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, a * a - along * along));
  const side = pole.clone().addScaledVector(n, -pole.dot(n)).normalize();
  const elbow = S.clone().addScaledVector(n, along).addScaledVector(side, out);
  aim(arm, fore, elbow);
  aim(fore, grip, S.clone().addScaledVector(n, d));
}

/** Turn a bone around a world axis, keeping its current pose. */
function turn(bone, axis, angle) {
  rig.holder.updateMatrixWorld(true);
  const parentQ = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  const localAxis = axis.clone().applyQuaternion(parentQ.invert());
  bone.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(localAxis, angle));
}

/** Rotate a finger bone around a world-space curl axis if the bone exists. */
function curlBone(name, axis, angle) {
  const b = rig.bone(name);
  if (b && Math.abs(angle) > 0.0001) turn(b, axis, angle);
}

/** Left arm: rest in lap -> reach -> grip & lift -> tap. */
function reachPhone(phoneAction, phoneTarget, dir) {
  const reach = smooth(phoneAction / 0.34);
  const grab = smooth((phoneAction - 0.22) / 0.22);
  const lift = smooth((phoneAction - 0.34) / 0.36);
  const tap = phoneAction > 0.76 ? Math.sin(clamp((phoneAction - 0.76) / 0.2, 0, 1) * Math.PI) : 0;

  const arm = rig.bone("LeftArm");
  const fore = rig.bone("LeftForeArm");
  const hand = rig.bone("LeftHand");
  const idx = rig.bone("LeftHandIndex1");
  const pinky = rig.bone("LeftHandPinky1");
  if (!arm || !fore || !hand || !idx || !pinky) return null;

  // lean toward the phone while reaching, sit back while lifting
  turn(rig.bone("Spine"), new THREE.Vector3(0, 0, 1), -0.24 * reach * (1 - lift));

  rig.holder.updateMatrixWorld(true);
  const pos = (o) => o.getWorldPosition(new THREE.Vector3());
  const foreAxis = pos(hand).sub(pos(fore)).normalize();
  const fingerDir = pos(rig.grip).sub(pos(hand)).normalize();
  const acrossAxis = pos(pinky).sub(pos(idx)).normalize();

  // wrist rotation first, so the IK accounts for it
  turn(fore, foreAxis, lerp(0.15, 0.95, lift) * grab);
  turn(hand, acrossAxis, -0.35 * reach + 0.55 * lift);

  rig.holder.updateMatrixWorld(true);
  const shoulderZ = pos(arm).applyMatrix4(rig.camera.matrixWorldInverse).z;
  const toWorld = (ux, uy, z) =>
    new THREE.Vector3(ux * dir * UNIT, uy * COS_P * UNIT, z).applyMatrix4(rig.camera.matrixWorld);
  const target = pos(rig.grip)
    .lerp(toWorld(phoneTarget?.ux ?? 0.45, phoneTarget?.uy ?? 0.48, shoulderZ + 18), reach)
    .lerp(toWorld(PHONE_HOLD.ux, PHONE_HOLD.uy - tap * 0.015, shoulderZ + 34), lift);
  solveArm(arm, fore, rig.grip, target, new THREE.Vector3(dir, -1, -0.2));

  // finger curl around the back and sides of the phone
  rig.holder.updateMatrixWorld(true);
  const curlAxis = pos(pinky).sub(pos(idx)).normalize();
  const fingerCurl = lerp(0.35, 1.05, grab) * (1 - 0.15 * tap);
  for (const finger of ["Index", "Middle", "Ring", "Pinky"]) {
    curlBone(`LeftHand${finger}1`, curlAxis, -0.45 * fingerCurl);
    curlBone(`LeftHand${finger}2`, curlAxis, -0.78 * fingerCurl);
    curlBone(`LeftHand${finger}3`, curlAxis, -0.52 * fingerCurl);
  }
  curlBone("LeftHandThumb1", fingerDir, 0.42 * grab + 0.25 * tap);
  curlBone("LeftHandThumb2", curlAxis, -0.35 * grab - 0.2 * tap);
  curlBone("LeftHandThumb3", curlAxis, -0.25 * grab);

  // phone follows the palm once grabbed
  rig.holder.updateMatrixWorld(true);
  rig.phone.visible = phoneAction >= 0.34;
  rig.phone.position.copy(pos(rig.grip)).add(new THREE.Vector3(0, 6 * lift, -3 * lift));
  const flat = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, Math.PI / 2)); // screen up
  const upright = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.15, 0.35 * dir, -0.2 * dir));
  rig.phone.quaternion.slerpQuaternions(flat, upright, lift);
  return hand;
}

/** Turn `bone` so the face swings toward `target`. */
function faceToward(bone, target, weight) {
  rig.holder.updateMatrixWorld(true);
  const head = rig.bone("Head");
  const fwd = rig.headForward.clone().applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
  const eyes = head.getWorldPosition(new THREE.Vector3());
  eyes.y += 15; // head bone sits below eye level
  const to = target.clone().sub(eyes).normalize();
  const Y = new THREE.Vector3(0, 1, 0);

  let yaw = Math.atan2(to.x, to.z) - Math.atan2(fwd.x, fwd.z);
  yaw = clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -0.7, 0.7) * weight;
  // limit the final face angle, so the cap brim never hides his face
  const wanted = clamp(Math.asin(to.y), -MAX_LOOK_DOWN, 0.3);
  const pitch = clamp(wanted - Math.asin(clamp(fwd.y, -1, 1)), -0.8, 0.8) * weight;

  const right = fwd.clone().applyAxisAngle(Y, yaw).cross(Y).normalize();
  turn(bone, Y, yaw);
  turn(bone, right, pitch);
}

/** World position of the phone: in his hand, or resting on the sofa. */
function phonePoint(phoneTarget, dir) {
  if (rig.phone.visible) return rig.phone.position.clone();
  rig.holder.updateMatrixWorld(true);
  const z = rig.bone("LeftArm").getWorldPosition(new THREE.Vector3())
    .applyMatrix4(rig.camera.matrixWorldInverse).z;
  return new THREE.Vector3(
    (phoneTarget?.ux ?? 0.45) * dir * UNIT,
    (phoneTarget?.uy ?? 0.48) * COS_P * UNIT,
    z + 18
  ).applyMatrix4(rig.camera.matrixWorld);
}

function applyPose({ yaw, headTurn, phoneAction, phoneTarget, time }) {
  rig.phone.visible = false;
  for (const [b, p, q] of rig.seatedPose) {
    b.position.copy(p);
    b.quaternion.copy(q);
  }
  // yaw 0 = facing screen-right, negative = turned toward the viewer
  rig.holder.rotation.set(0, yaw + Math.PI / 2, 0);
  rig.model.position.z = -12;
  const dir = Math.cos(yaw) >= 0 ? 1 : -1;
  const X = new THREE.Vector3(1, 0, 0).applyQuaternion(rig.holder.quaternion);
  const Y = new THREE.Vector3(0, 1, 0);

  // ease into looking at the phone when it rings or is being used
  const dt = clamp(time - rig.lastTime, 0, 0.1);
  rig.lastTime = time;
  const goal = phoneAction > 0.01 || headTurn > 0 ? 1 : 0;
  rig.look += (goal - rig.look) * (1 - Math.exp(-dt * 8));

  // idle motion
  turn(rig.bone("Spine1"), X, Math.sin(time * 2.0) * 0.015);
  turn(rig.bone("Head"), Y,
    (clamp(headTurn, -1, 1) * 0.55 * dir + Math.sin(time * 0.55) * 0.05) * (1 - rig.look));
  turn(rig.bone("LeftFoot"), X, Math.sin(time * 1.4) * 0.08);
  const activeHand = phoneAction > 0.01 ? reachPhone(phoneAction, phoneTarget, dir) : null;

  // after the arm has moved, aim neck then head at the phone
  const point = phonePoint(phoneTarget, dir);
  faceToward(rig.bone("Neck"), point, rig.look * 0.35);
  faceToward(rig.bone("Head"), point, rig.look);

  // blink: jump to the closed-eye cell of the face atlas
  const closed = time % 4.4 < 0.13 || time % 7.6 < 0.12;
  rig.eyes.material.map.offset.set(closed ? 0.2 : 0, closed ? -0.2 : 0);
  return activeHand;
}

export function drawResidentMan3D(ctx, {
  x,
  y,
  yaw = -Math.PI * 0.36,
  scale = 1,
  headTurn = 0,
  phoneAction = 0,
  phoneTarget = null,
  time = 0,
  shirtPal = ["#518ba8", "#3f7894", "#29566d"],
  pantsPal = ["#2f4f66", "#203b4e", "#132634"],
  skinPal = ["#f7c296", "#f0ab75", "#d4824c"],
  hairPal = ["#25354a", "#131e2c", "#0a1018"],
  slipperPal = ["#2d3f54", "#1b2838", "#0f1722"],
  capPal = ["#e8735a", "#d85a42", "#a9402d"],
}) {
  if (!rig) {
    preloadResidentMan3D().catch((e) => console.error("Resident model failed to load", e));
    return false;
  }
  const size = 140 * scale;
  const ppu = size / UNIT;

  paint({
    skin: skinPal[1], shirt: shirtPal[1], hood: shirtPal[2], cuff: shirtPal[2], bag: "#3b4a5c",
    pants: pantsPal[1], shoe: slipperPal[1], hair: hairPal[1], cap: capPal[1],
    glasses: "#161c24", string: "#f4f6f8",
  });
  const activeHand = applyPose({ yaw, headTurn, phoneAction, phoneTarget, time });

  const w = (VIEW.right - VIEW.left) * ppu;
  const h = (VIEW.top - VIEW.bottom) * ppu;
  const t = ctx.getTransform();
  const res = Math.min(Math.hypot(t.a, t.b), 1024 / Math.max(w, h));
  const pw = Math.max(1, Math.ceil(w * res));
  const ph = Math.max(1, Math.ceil(h * res));
  const { renderer } = rig;
  if (renderer.domElement.width !== pw || renderer.domElement.height !== ph) renderer.setSize(pw, ph, false);
  renderer.render(rig.scene, rig.camera);
  ctx.drawImage(renderer.domElement, x + VIEW.left * ppu, y - VIEW.top * ppu, w, h);

  if (!activeHand) return { hand: null };
  rig.holder.updateMatrixWorld(true);
  const viewPt = rig.grip.getWorldPosition(new THREE.Vector3()).applyMatrix4(rig.camera.matrixWorldInverse);
  return {
    hand: {
      x: x + viewPt.x * ppu,
      y: y - viewPt.y * ppu,
    },
  };
}
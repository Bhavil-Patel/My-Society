// Mercedes-Benz SLS AMG Coupe Black Series, rendered with Three.js onto your 2D canvas.
//
// Model: "mercedes-benz sls amg coupe black series" (https://skfb.ly/pQB6D) by amogusstrikesback2,
// licensed under CC BY 4.0 (http://creativecommons.org/licenses/by/4.0/).
// Modified at runtime: scaled, number plate replaced, gullwing door cut, cabin and lamps added.
//
// npm i three
// await loadCar3D("/models/sls.glb");   // once
// drawCar3D(ctx, state);                // every frame
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const PLATE = "MH 12 AB 4026"; // change the number here
const PAINT = null;           // null = the model's own colour, or e.g. 0x050506 for black
const LENGTH = 2.4;            // car length in scene units
// Driver's gullwing door, in car space: front is +x, up is +y, driver side is +z
const DOOR = { x0: -.42, x1: .13, y0: .17, z0: .17 };
const HINGE = new THREE.Vector3(0, .63, .17);

const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
let rig, loading;

export function loadCar3D(url) {
  loading ||= new GLTFLoader().loadAsync(url)
    .then((gltf) => { rig = build(gltf.scene); })
    .catch((err) => { loading = null; throw err; });
  return loading;
}

function plateTexture(anisotropy = 4) {
  const art = document.createElement("canvas"); art.width = 1024; art.height = 240;
  const a = art.getContext("2d");
  a.fillStyle = "#fff"; a.fillRect(0, 0, 1024, 240);
  a.strokeStyle = "#000"; a.lineWidth = 14; a.strokeRect(7, 7, 1010, 226);
  a.fillStyle = "#1d4ed8"; a.fillRect(14, 14, 114, 212);
  a.textAlign = "center"; a.textBaseline = "middle";
  a.fillStyle = "#fff"; a.font = "900 44px Arial, sans-serif"; a.fillText("IND", 71, 174);
  a.fillStyle = "#000"; a.font = "900 128px Arial, sans-serif"; a.fillText(PLATE, 568, 126, 840);
  const tex = new THREE.CanvasTexture(art);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = anisotropy;
  return tex;
}

function build(model) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.localClippingEnabled = true;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      for (const tex of [m.map, m.normalMap, m.roughnessMap, m.metalnessMap]) {
        if (tex) tex.anisotropy = maxAniso;
      }
    }
  });
  const scene = new THREE.Scene(), car = new THREE.Group();
  scene.add(car);
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-2, 3, 4); scene.add(key);

  // studio softboxes for glossy reflections
  const studio = new THREE.Scene();
  for (const [w, h, p, i] of [[7,1.2,[0,5,1],5], [8,.35,[0,1.2,6],2.2], [.5,4,[-6,2,1],4],
    [.5,4,[6,2,-1],4], [5,.3,[0,1.5,-6],3], [9,1.4,[0,2.4,6],1.1], [2,2,[-5,1,4],1.5], [2,2,[5,1,4],1.5]]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow(new THREE.Color(i, i, i)));
    panel.position.set(...p); panel.lookAt(0, 0, 0); studio.add(panel);
  }
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, .02).texture;

  // fit the model: +z forward becomes +x, centred, tyres on y = 0.
  // Measured on body and tyres only: the lamp meshes include long light beams.
  model.rotation.y = Math.PI / 2;
  const solid = ["chassis_carpaint", "chassis_carbon_fiber", "bone_wheel_FL_rotation", "bone_wheel_BL_rotation"];
  const measure = () => {
    model.updateMatrixWorld(true);
    return solid.reduce((b, n) => b.union(new THREE.Box3().setFromObject(model.getObjectByName(n), true)),
      new THREE.Box3());
  };
  let box = measure();
  model.scale.multiplyScalar(LENGTH / (box.max.x - box.min.x));
  box = measure();
  const c = box.getCenter(new THREE.Vector3());
  model.position.set(-c.x, -box.min.y, 0);
  car.add(model);
  if (PAINT !== null) model.getObjectByName("chassis_carpaint").traverse((o) => o.isMesh && o.material.color.set(PAINT));
  car.updateMatrixWorld(true);
  const node = (name) => model.getObjectByName(name);
  const meshesIn = (name) => { const out = []; node(name)?.traverse((o) => o.isMesh && out.push(o)); return out; };

  // wheels: our own steer pivot and spin axle at each wheel centre
  const wheels = ["FL", "FR", "BL", "BR"].map((id) => {
    const roll = node(`bone_wheel_${id}_rotation`);
    const hub = new THREE.Group(), spin = new THREE.Group();
    new THREE.Box3().setFromObject(roll, true).getCenter(hub.position);
    car.add(hub); hub.add(spin); car.updateMatrixWorld(true);
    spin.attach(roll);
    hub.attach(node(`bone_caliper_${id}`));
    return { hub, spin, front: id[0] === "F" };
  });

  // lamps: the textures are black around the light, so blend them additively
  const lamp = (name, color) => {
    const meshes = meshesIn(name);
    const m = new THREE.MeshBasicMaterial({ map: meshes[0].material.map, color, transparent: true,
      // add light without touching alpha, so no dark cards appear over your canvas
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    meshes.forEach((o) => (o.material = m));
    return { m, meshes };
  };
  const red = lamp("lights_brakes", 0x555555);
  lamp("lights_position_back", 0xffffff);
  const white = lamp("lights_position_front_and_back", 0xffffff);
  const reverse = lamp("lights_reverse", 0xffffff);
  reverse.meshes.forEach((o) => (o.visible = false));

  // number plates: hide the originals and fit ours in the same spots
  const plates = meshesIn("chassis_licenseplate");
  const v = new THREE.Vector3(), ends = [new THREE.Box3(), new THREE.Box3()];
  for (const m of plates) {
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      ends[v.x > 0 ? 0 : 1].expandByPoint(v);
    }
    m.visible = false;
  }
  const plateMat = new THREE.MeshBasicMaterial({ map: plateTexture(maxAniso), toneMapped: false });
  let frontPlate = null;
  ends.forEach((b, i) => {
    if (b.isEmpty()) return;
    const size = b.getSize(new THREE.Vector3()), mid = b.getCenter(new THREE.Vector3());
    const p = new THREE.Mesh(new THREE.PlaneGeometry(size.z, size.z * .235), plateMat);
    p.position.set(i ? b.min.x - .004 : b.max.x + .004, mid.y, mid.z);
    p.rotation.y = (i ? -1 : 1) * Math.PI / 2; car.add(p);
    if (i === 0) frontPlate = { mesh: p, hw: size.z / 2, hh: (size.z * .235) / 2 };
  });

  // indicators (the model has no amber lamps of its own)
  const amber = glow(0xffb020), blinkers = [];
  for (const x of [1.05, -1.1]) for (const z of [-.4, .4]) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x > 0 ? 3 : -3, x > 0 ? .28 : .42, z),
      new THREE.Vector3(x > 0 ? -1 : 1, 0, 0));
    const hit = ray.intersectObjects(["chassis_carpaint", "chassis_carbon_fiber", "glasses"].flatMap(meshesIn), false)[0];
    const b = new THREE.Mesh(new THREE.SphereGeometry(.024, 12, 8), amber);
    b.scale.set(.5, .6, 1.8); b.position.copy(hit ? hit.point : new THREE.Vector3(x, .3, z));
    b.position.x += Math.sign(x) * .01; b.userData.side = Math.sign(z); car.add(b); blinkers.push(b);
  }

  // gullwing door: the model's body is one piece, so clip the door out and draw it again, hinged
  const planes = () => [
    new THREE.Plane(new THREE.Vector3(1, 0, 0), -DOOR.x0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), DOOR.x1),
    new THREE.Plane(new THREE.Vector3(0, 1, 0), -DOOR.y0), new THREE.Plane(new THREE.Vector3(0, 0, 1), -DOOR.z0),
  ];
  const keepIn = planes(), cutOut = planes().map((p) => p.negate());
  const inWorld = [keepIn.map((p) => p.clone()), cutOut.map((p) => p.clone())];
  const door = new THREE.Group(); door.position.copy(HINGE); car.add(door);
  car.updateMatrixWorld(true);
  const shell = ["chassis_carpaint", "chassis_carbon_fiber", "glasses"].flatMap(meshesIn);
  for (const m of shell) {
    const part = m.material.clone();
    part.side = THREE.DoubleSide;
    part.clippingPlanes = inWorld[0];
    const copy = new THREE.Mesh(m.geometry, part);
    m.matrixWorld.decompose(copy.position, copy.quaternion, copy.scale);
    copy.position.sub(HINGE); door.add(copy);
    m.material = m.material.clone();
    m.material.side = THREE.DoubleSide;
    m.material.clippingPlanes = inWorld[1];
    m.material.clipIntersection = true; // discard only what is inside the door box
  }

  // simple cabin, seen through the glass and the open door
  const std = (color) => new THREE.MeshStandardMaterial({ color, roughness: .7 });
  const leather = std(0x9a6a43), dark = std(0x17130f), skin = std(0x4a3428);
  const block = (w, h, d, m, x, y, z, tilt = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); o.rotation.z = tilt; car.add(o);
  };
  block(.62, .02, .66, dark, -.14, .17, 0);
  block(.2, .06, .22, leather, -.26, .22, .19);
  block(.07, .24, .22, leather, -.38, .34, .19, .25);
  block(.08, .08, .66, dark, .1, .37, 0);
  const driver = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(.045, .065, .18, 12), dark);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 12), skin);
  torso.position.set(-.3, .37, .19); head.position.set(-.29, .5, .19);
  driver.add(torso, head); car.add(driver);
  const cabinLight = new THREE.PointLight(0xffd9a8, 0, 1.2);
  cabinLight.position.set(-.17, .5, .25); car.add(cabinLight);

  const camera = new THREE.PerspectiveCamera(16, 1.7, .1, 100);
  const dist = 1 / Math.tan(THREE.MathUtils.degToRad(8)); // 3.4 units wide
  camera.position.set(0, .35 + dist * Math.sin(.2), dist * Math.cos(.2));
  camera.lookAt(0, .35, 0); camera.updateMatrixWorld();
  return { renderer, scene, camera, car, door, driver, wheels, red, amber, white, blinkers,
    cabinLight, keepIn, cutOut, inWorld, frontPlate };
}

export function projectCarPlate(state) {
  const r = rig;
  if (!r || !r.frontPlate) return null;
  const { x, y, yaw, scale, roll = 0 } = state;
  const w = 3.4 * 96 * scale, h = w / 1.7;
  r.car.rotation.set(roll, yaw, 0, "YXZ");
  r.car.updateMatrixWorld(true);
  const o = new THREE.Vector3().project(r.camera);
  const left = x - (o.x + 1) / 2 * w, top = y - (1 - o.y) / 2 * h;
  const { mesh, hw, hh } = r.frontPlate;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const corner = new THREE.Vector3();
  for (const sx of [-hw, hw]) {
    for (const sy of [-hh, hh]) {
      corner.set(sx, sy, 0).applyMatrix4(mesh.matrixWorld).project(r.camera);
      const px = left + (corner.x + 1) / 2 * w;
      const py = top + (1 - corner.y) / 2 * h;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

export function drawCar3D(ctx, state) {
  const r = rig;
  if (!r) return false; // model still loading
  const { x, y, yaw, scale, wheelSpin = 0, brake = 0, indicator = 0, steer = 0, roll = 0,
    headlights = 0, driver = true, doorOpen = 0 } = state;
  const w = 3.4 * 96 * scale, h = w / 1.7;
  const tf = ctx.getTransform();
  const sharp = Math.hypot(tf.a, tf.b) || 1;
  // Rear/front views only fill ~28% of the 3.4-unit frustum width, so supersample generously
  // and bucket to 256px steps to avoid reallocating the WebGL buffer every animation frame.
  const desiredW = Math.max(w * sharp * 2.5, 1600);
  const renderW = Math.min(2048, Math.ceil(desiredW / 256) * 256);
  const renderH = Math.max(1, Math.round(renderW / 1.7));
  if (r.renderer.domElement.width !== renderW || r.renderer.domElement.height !== renderH) {
    r.renderer.setSize(renderW, renderH, false);
  }
  r.car.rotation.set(roll, yaw, 0, "YXZ");
  const t = Math.min(1, Math.max(0, doorOpen));
  r.door.rotation.x = -t * t * (3 - 2 * t) * 1.15; // gullwing: swings up and out
  r.cabinLight.intensity = t * .35;
  r.driver.visible = driver;
  r.wheels.forEach((wh) => { wh.spin.rotation.z = -wheelSpin; wh.hub.rotation.y = wh.front ? steer : 0; });
  r.red.m.color.set(brake > .5 ? 0xffffff : 0x555555);
  const blinkOn = indicator > .5;
  r.blinkers.forEach((b) => {
    b.visible = blinkOn && (steer < -0.02 ? b.userData.side > 0 : b.userData.side < 0);
  });
  r.white.meshes.forEach((o) => (o.visible = headlights > .5));

  // move the clipping planes with the car (body) and with the door (door copy)
  r.car.updateMatrixWorld(true);
  r.inWorld[0].forEach((p, i) => {
    p.copy(r.keepIn[i]);
    p.constant += p.normal.dot(HINGE); // door-local coordinates
    p.applyMatrix4(r.door.matrixWorld);
  });
  r.inWorld[1].forEach((p, i) => p.copy(r.cutOut[i]).applyMatrix4(r.car.matrixWorld));
  r.renderer.render(r.scene, r.camera);

  const o = new THREE.Vector3().project(r.camera); // ground centre lands on (x, y)
  const left = x - (o.x + 1) / 2 * w, top = y - (1 - o.y) / 2 * h;
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, .2);
  const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, 125 * scale);
  sh.addColorStop(.3, "rgba(0,0,0,.85)"); sh.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sh; ctx.fillRect(-130 * scale, -130 * scale, 260 * scale, 260 * scale);
  ctx.restore();
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(r.renderer.domElement, left, top, w, h);
  ctx.restore();
  return true;
}
import * as THREE from 'three';
import { makeSkin, makeCloth, makeHair } from './materials.js';
import { labelMaterial } from './textures.js';

const HIPS_Y = 0.96;
const THIGH = 0.46;
const SHIN = 0.44;
const REF_HEIGHT = 1.76;

function limbGeo(rt, rb, len) {
  const geo = new THREE.CylinderGeometry(rt, rb, len, 14);
  geo.translate(0, -len / 2, 0);
  return geo;
}

function part(parent, geo, mat, shadow = true) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(r, seg = 18) {
  return new THREE.SphereGeometry(r, seg, Math.max(10, seg - 4));
}

export function createPerson(spec) {
  const skin = makeSkin(spec.skin);
  const shirt = makeCloth(spec.shirt);
  const pants = makeCloth(spec.pants, 0.78);
  const shoes = makeCloth(spec.shoes, 0.55);
  const hair = makeHair(spec.hair);
  const root = new THREE.Group();
  root.name = spec.id;
  root.scale.setScalar(spec.height / REF_HEIGHT);
  root.userData.pick = { type: 'person', id: spec.id };

  const hips = new THREE.Group();
  hips.position.y = HIPS_Y;
  root.add(hips);
  part(hips, new THREE.SphereGeometry(0.13, 16, 12), pants).scale.set(1.15, 0.72, 0.95);

  const spine = new THREE.Group();
  spine.position.y = 0.08;
  hips.add(spine);
  const chest = new THREE.Group();
  chest.position.y = 0.24;
  spine.add(chest);

  const torso = part(chest, new THREE.CylinderGeometry(0.15, 0.145, 0.4, 16), shirt);
  torso.position.y = -0.02;
  if (spec.collar === 'polo' || spec.collar === 'work') {
    const collar = part(chest, new THREE.TorusGeometry(0.07, 0.012, 8, 14), shirt, false);
    collar.position.y = 0.2;
    collar.rotation.x = Math.PI / 2;
  }
  if (spec.collar === 'work') {
    part(chest, new THREE.BoxGeometry(0.07, 0.08, 0.02), shirt, false).position.set(-0.07, 0.02, -0.14);
    part(chest, new THREE.BoxGeometry(0.07, 0.08, 0.02), shirt, false).position.set(0.07, 0.02, -0.14);
  }
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.045), labelMaterial(spec.name.split(' ')[0], 256, 128, { size: 42 }));
  badge.position.set(0.08, 0.02, -0.16);
  chest.add(badge);

  const neck = new THREE.Group();
  neck.position.y = 0.22;
  chest.add(neck);
  part(neck, new THREE.CylinderGeometry(0.045, 0.05, 0.08, 12), skin, false).position.y = 0.03;

  const head = new THREE.Group();
  head.position.y = 0.12;
  neck.add(head);
  const skull = part(head, sphere(0.115, 24), skin);
  skull.scale.set(0.92, 1.05, 0.96);
  skull.position.y = 0.02;

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.35 });
  const irisMat = new THREE.MeshStandardMaterial({ color: spec.glasses ? 0x6a5434 : 0x3a2418, roughness: 0.3 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0c0c0c });
  for (const sx of [-1, 1]) {
    const eye = part(head, sphere(0.016, 12), eyeMat, false);
    eye.position.set(0.036 * sx, 0.045, -0.095);
    eye.scale.z = 0.55;
    const iris = part(head, sphere(0.008, 10), irisMat, false);
    iris.position.set(0.036 * sx, 0.044, -0.108);
    const pupil = part(head, sphere(0.004, 8), pupilMat, false);
    pupil.position.set(0.036 * sx, 0.044, -0.114);
    const lid = part(head, new THREE.SphereGeometry(0.018, 10, 8), skin, false);
    lid.position.set(0.036 * sx, 0.055, -0.092);
    lid.scale.set(1, 0.35, 0.4);
    lid.name = sx < 0 ? 'lidL' : 'lidR';
  }
  const nose = new THREE.Object3D();
  nose.position.set(0, 0.02, -0.13);
  nose.name = 'nose';
  head.add(nose);
  const noseMesh = part(head, new THREE.BoxGeometry(0.018, 0.04, 0.028), skin, false);
  noseMesh.position.set(0, 0.028, -0.118);
  noseMesh.rotation.x = -0.4;
  const jaw = part(head, sphere(0.07, 14), skin, false);
  jaw.scale.set(0.85, 0.55, 0.7);
  jaw.position.set(0, -0.045, -0.02);
  const mouth = part(head, new THREE.BoxGeometry(0.032, 0.006, 0.01), new THREE.MeshStandardMaterial({ color: 0x8a4b45, roughness: 0.6 }), false);
  mouth.position.set(0, -0.03, -0.108);
  for (const sx of [-1, 1]) {
    const ear = part(head, sphere(0.022, 10), skin, false);
    ear.position.set(0.108 * sx, 0.0, -0.01);
    ear.scale.set(0.55, 1, 0.7);
    const brow = part(head, new THREE.BoxGeometry(0.03, 0.006, 0.01), hair, false);
    brow.position.set(0.036 * sx, 0.075, -0.1);
    brow.rotation.z = sx * -0.15;
  }
  addHair(head, hair, spec.hairStyle);
  if (spec.glasses) addGlasses(head);

  const arms = {};
  for (const side of [-1, 1]) {
    const key = side < 0 ? 'L' : 'R';
    const shoulder = new THREE.Group();
    shoulder.position.set(spec.shoulders * side, 0.16, 0);
    chest.add(shoulder);
    const upperLen = 0.3;
    part(shoulder, limbGeo(0.055, 0.048, upperLen), spec.sleeves === 'short' ? shirt : shirt);
    if (spec.sleeves === 'short') {
      part(shoulder, new THREE.SphereGeometry(0.05, 10, 8), skin, false).position.y = -upperLen;
    }
    const elbow = new THREE.Group();
    elbow.position.y = -upperLen;
    shoulder.add(elbow);
    const foreLen = 0.26;
    const foreMat = spec.sleeves === 'long' ? shirt : skin;
    part(elbow, new THREE.SphereGeometry(0.052, 12, 10), foreMat, false);
    part(elbow, limbGeo(0.046, 0.038, foreLen), foreMat);
    const hand = new THREE.Group();
    hand.position.y = -foreLen;
    elbow.add(hand);
    buildHand(hand, skin, side);
    arms[key] = { shoulder, elbow, hand };
  }

  const legs = {};
  for (const side of [-1, 1]) {
    const key = side < 0 ? 'L' : 'R';
    const thigh = new THREE.Group();
    thigh.position.set(0.09 * side, -0.02, 0);
    hips.add(thigh);
    part(thigh, limbGeo(0.075, 0.06, THIGH), pants);
    const knee = new THREE.Group();
    knee.position.y = -THIGH;
    thigh.add(knee);
    part(knee, new THREE.SphereGeometry(0.064, 12, 10), pants, false);
    part(knee, limbGeo(0.055, 0.042, SHIN), pants);
    const foot = new THREE.Group();
    foot.position.y = -SHIN;
    foot.rotation.x = Math.PI / 2;
    knee.add(foot);
    const shoe = part(foot, new THREE.BoxGeometry(0.09, 0.24, 0.055), shoes);
    shoe.position.set(0, -0.05, 0.03);
    shoe.name = side < 0 ? 'footL' : 'footR';
    if (spec.collar === 'work') {
      const stripe = part(foot, new THREE.BoxGeometry(0.092, 0.04, 0.057), new THREE.MeshStandardMaterial({ color: 0xb08a3e, roughness: 0.6 }), false);
      stripe.position.set(0, 0.04, 0.03);
    }
    legs[key] = { thigh, knee, foot, shoe };
  }

  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.008), new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.4, metalness: 0.4 }));
  tablet.position.set(0, -0.02, -0.04);
  tablet.visible = false;
  arms.L.hand.add(tablet);
  const meter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.03), new THREE.MeshStandardMaterial({ color: 0x2a3034, roughness: 0.5 }));
  meter.position.set(0.02, -0.04, -0.03);
  meter.visible = false;
  arms.R.hand.add(meter);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.34, 24),
    new THREE.MeshBasicMaterial({ color: 0xe4e0d6, side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  ring.visible = false;
  ring.raycast = () => {};
  root.add(ring);

  const bones = { hips, spine, chest, head, arms, legs };
  const person = { spec, root, bones, nose, head, tablet, meter, ring, blink: 0, nextBlink: 2.5, phase: Math.random() * 6 };
  restPose(person);
  return person;
}

function addHair(head, mat, style) {
  if (style === 'ponytail') {
    const cap = new THREE.Mesh(sphere(0.122, 20), mat);
    cap.scale.set(0.96, 0.85, 1.02);
    cap.position.y = 0.06;
    cap.castShadow = true;
    head.add(cap);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.016, 0.22, 10), mat);
    tail.position.set(0, -0.02, 0.11);
    tail.rotation.x = 1.15;
    tail.castShadow = true;
    head.add(tail);
    const bang = new THREE.Mesh(sphere(0.05, 12), mat);
    bang.scale.set(1.6, 0.45, 0.5);
    bang.position.set(0, 0.07, -0.09);
    head.add(bang);
  } else if (style === 'curly') {
    for (let i = 0; i < 10; i++) {
      const curl = new THREE.Mesh(sphere(0.045, 10), mat);
      const a = (i / 10) * Math.PI * 2;
      curl.position.set(Math.cos(a) * 0.09, 0.08 + (i % 3) * 0.03, Math.sin(a) * 0.08);
      curl.castShadow = true;
      head.add(curl);
    }
  } else {
    const cap = new THREE.Mesh(sphere(0.12, 18), mat);
    cap.scale.set(1.02, 0.7, 1.02);
    cap.position.y = 0.07;
    cap.castShadow = true;
    head.add(cap);
    const bun = new THREE.Mesh(sphere(0.045, 12), mat);
    bun.position.set(0, 0.02, 0.1);
    bun.castShadow = true;
    head.add(bun);
  }
}

function addGlasses(head) {
  const frame = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.35, metalness: 0.6 });
  const lens = new THREE.MeshPhysicalMaterial({ color: 0xc5d5de, roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.45 });
  for (const sx of [-1, 1]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0025, 6, 14), frame);
    rim.position.set(0.036 * sx, 0.044, -0.11);
    head.add(rim);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), lens);
    glass.position.set(0.036 * sx, 0.044, -0.112);
    head.add(glass);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.004, 0.004), frame);
  bridge.position.set(0, 0.046, -0.11);
  head.add(bridge);
}

function buildHand(hand, skin, side) {
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.016), skin);
  palm.position.y = -0.02;
  palm.castShadow = true;
  hand.add(palm);
  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.028, 3, 6), skin);
    finger.position.set(-0.014 + i * 0.01, -0.055, 0);
    finger.castShadow = false;
    hand.add(finger);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.02, 3, 6), skin);
  thumb.position.set(0.024 * side, -0.03, -0.01);
  thumb.rotation.z = side * -0.8;
  hand.add(thumb);
}

function restPose(person) {
  const { arms, legs, hips, spine, head } = person.bones;
  hips.position.y = HIPS_Y;
  spine.rotation.set(0, 0, 0);
  head.rotation.set(0, 0, 0);
  for (const key of ['L', 'R']) {
    arms[key].shoulder.rotation.set(0.12, 0, key === 'L' ? 0.12 : -0.12);
    arms[key].elbow.rotation.set(0.18, 0, 0);
    legs[key].thigh.rotation.set(0, 0, key === 'L' ? 0.03 : -0.03);
    legs[key].knee.rotation.set(0, 0, 0);
    legs[key].foot.rotation.x = Math.PI / 2;
  }
}

function targetsFor(person, anim, walking, t) {
  const gait = person.spec.gait ?? 1;
  const s = Math.sin(person.phase);
  const seated = anim === 'type' || anim === 'watch';
  const pose = {
    hipY: HIPS_Y,
    spineX: 0, spineY: 0, headX: 0, headY: 0,
    thighL: 0, thighR: 0, shinL: 0, shinR: 0,
    armLX: 0.12, armRX: 0.12, armLZ: 0.12, armRZ: -0.12,
    elbL: 0.18, elbR: 0.18,
  };
  if (walking) {
    const swing = s * 0.62 * gait;
    pose.thighL = swing;
    pose.thighR = -swing;
    pose.shinL = -Math.max(0, -s) * 1.05;
    pose.shinR = -Math.max(0, s) * 1.05;
    pose.armLX = -swing * 0.7;
    pose.armRX = swing * 0.7;
    pose.elbL = 0.25 + Math.max(0, s) * 0.35;
    pose.elbR = 0.25 + Math.max(0, -s) * 0.35;
    pose.hipY = HIPS_Y + Math.abs(Math.cos(person.phase)) * 0.015;
    pose.spineY = -s * 0.08;
  } else if (seated) {
    pose.hipY = 0.52;
    pose.thighL = Math.PI / 2;
    pose.thighR = Math.PI / 2;
    pose.shinL = -Math.PI / 2;
    pose.shinR = -Math.PI / 2;
    pose.spineX = 0.08;
    pose.headX = anim === 'type' ? 0.22 : 0.08;
    pose.armLX = 1.05;
    pose.armRX = 1.05;
    pose.armLZ = 0.28;
    pose.armRZ = -0.28;
    pose.elbL = -1.25 + Math.sin(t * 9) * (anim === 'type' ? 0.08 : 0.02);
    pose.elbR = -1.2 + Math.sin(t * 9 + 1.4) * (anim === 'type' ? 0.08 : 0.02);
  } else if (anim === 'inspect') {
    pose.spineX = 0.16;
    pose.headX = 0.16 + Math.sin(t * 0.8) * 0.04;
    pose.headY = Math.sin(t * 0.5) * 0.2;
    pose.armRX = 0.55;
    pose.elbR = -0.7;
    pose.armLX = 0.7;
    pose.elbL = -1.05;
  } else if (anim === 'gauge') {
    pose.spineX = 0.28;
    pose.headX = 0.45;
    pose.hipY = HIPS_Y - 0.06;
    pose.armRX = 0.8;
    pose.elbR = -0.7;
    pose.thighL = 0.2;
    pose.thighR = 0.15;
  } else if (anim === 'talk') {
    pose.spineY = Math.sin(t * 1.4) * 0.06;
    pose.headY = Math.sin(t * 1.6) * 0.18;
    pose.headX = 0.05;
    pose.armRX = 0.45 + Math.sin(t * 1.8) * 0.2;
    pose.elbR = -0.55;
  } else {
    pose.spineY = Math.sin(t * 0.6) * 0.03;
    pose.headY = Math.sin(t * 0.35) * 0.08;
  }
  return pose;
}

export function tickPerson(person, dt, anim, walking, selected) {
  const speed = walking ? 7.2 : 1.6;
  person.phase += dt * speed * (person.spec.gait ?? 1);
  const t = person.phase;
  const pose = targetsFor(person, anim, walking, t * 0.4);
  const k = 1 - Math.exp(-dt * (walking ? 10 : 6));
  const b = person.bones;
  b.hips.position.y += (pose.hipY - b.hips.position.y) * k;
  b.spine.rotation.x += (pose.spineX - b.spine.rotation.x) * k;
  b.spine.rotation.y += (pose.spineY - b.spine.rotation.y) * k;
  b.chest.scale.y = 1 + Math.sin(t * 1.5) * 0.012;
  b.head.rotation.x += (pose.headX - b.head.rotation.x) * k;
  b.head.rotation.y += (pose.headY - b.head.rotation.y) * k;
  setRot(b.legs.L.thigh, pose.thighL, k);
  setRot(b.legs.R.thigh, pose.thighR, k);
  setRot(b.legs.L.knee, pose.shinL, k);
  setRot(b.legs.R.knee, pose.shinR, k);
  const flat = Math.PI / 2;
  b.legs.L.foot.rotation.x = flat - b.legs.L.thigh.rotation.x - b.legs.L.knee.rotation.x;
  b.legs.R.foot.rotation.x = flat - b.legs.R.thigh.rotation.x - b.legs.R.knee.rotation.x;
  setRot(b.arms.L.shoulder, pose.armLX, k);
  setRot(b.arms.R.shoulder, pose.armRX, k);
  b.arms.L.shoulder.rotation.z += (pose.armLZ - b.arms.L.shoulder.rotation.z) * k;
  b.arms.R.shoulder.rotation.z += (pose.armRZ - b.arms.R.shoulder.rotation.z) * k;
  setRot(b.arms.L.elbow, pose.elbL, k);
  setRot(b.arms.R.elbow, pose.elbR, k);
  person.tablet.visible = anim === 'inspect' && !walking;
  person.meter.visible = anim === 'gauge' && !walking;
  person.ring.visible = selected;
  person.blink -= dt;
  const lids = [];
  b.head.traverse((o) => { if (o.name === 'lidL' || o.name === 'lidR') lids.push(o); });
  const closing = person.blink < 0.12 && person.blink > 0;
  for (const lid of lids) lid.position.y = closing ? 0.042 : 0.055;
  if (person.blink <= 0) person.blink = person.nextBlink, person.nextBlink = 2.4 + Math.random() * 3;
}

function setRot(bone, x, k) {
  bone.rotation.x += (x - bone.rotation.x) * k;
}

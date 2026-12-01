import * as THREE from 'three';
import { AISLE, RACKS } from './data.js';
import { box, cyl, bake } from './geom.js';
import { labelMaterial } from './textures.js';
import { createDisplay, drawRack, drawSensor } from './screens.js';

const U = 0.0445;
const PATTERN = [
  { u: 1, blank: true },
  { u: 8, gpu: true },
  { u: 1, blank: true },
  { u: 8, gpu: true, hero: true },
  { u: 1, blank: true },
  { u: 4, gpu: true },
  { u: 2, head: true },
  { u: 4, gpu: true },
  { u: 1, blank: true },
  { u: 8, gpu: true },
  { u: 4, blank: true },
];

function serverFront(parent, mats, y, h, kind, acc, tag) {
  const z = -0.55;
  box(parent, mats.chassis, 0, y, z + 0.01, 0.5, h - 0.01, 0.04);
  const ridges = kind === 'head' ? 3 : Math.max(3, Math.round(h / 0.05));
  for (let i = 0; i < ridges; i++) {
    const yy = y - h / 2 + 0.03 + i * ((h - 0.05) / ridges);
    box(parent, mats.steelDark, 0.02, yy, z - 0.012, 0.36, 0.008, 0.008);
  }
  const bays = kind === 'head' ? 4 : 2;
  for (let i = 0; i < bays; i++) {
    box(parent, mats.graphite, -0.16 + i * 0.06, y - h * 0.22, z - 0.02, 0.045, h * 0.28, 0.02);
  }
  acc.leds.push({ pos: new THREE.Vector3(-0.22, y + h * 0.22, z - 0.03), kind: 'power', phase: y * 3 });
  acc.leds.push({ pos: new THREE.Vector3(-0.22, y, z - 0.03), kind: 'activity', phase: y * 5 + 1 });
  acc.leds.push({ pos: new THREE.Vector3(-0.22, y - h * 0.22, z - 0.03), kind: 'status', phase: y });
  acc.leds.push({ pos: new THREE.Vector3(0.2, y - h * 0.28, z - 0.03), kind: 'net', phase: y * 2 });
  if (kind !== 'head') {
    acc.fans.push({ pos: new THREE.Vector3(-0.08, y, z - 0.02), spin: 18 + (tag % 5) });
    acc.fans.push({ pos: new THREE.Vector3(0.1, y, z - 0.02), spin: 16 + (tag % 4) });
  }
  box(parent, mats.aluminumDark, 0.22, y, 0.42, 0.04, h * 0.7, 0.08);
  for (let i = 0; i < 3; i++) box(parent, mats.rubber, 0.18, y - h * 0.2 + i * h * 0.2, 0.5, 0.03, 0.03, 0.02);
}

function openSled(parent, mats, yBottom, h) {
  const y = yBottom + h * 0.48;
  for (let i = 0; i < 8; i++) {
    const x = -0.18 + i * 0.05;
    box(parent, mats.pcb, x, y - 0.01, 0.05, 0.008, h * 0.62, 0.34);
    box(parent, mats.heatsink, x, y + 0.01, 0.02, 0.028, h * 0.5, 0.22);
    box(parent, mats.copper, x, y - h * 0.22, 0.16, 0.03, 0.012, 0.08);
  }
  cyl(parent, mats.pipe, 0, y + h * 0.22, 0.16, 0.012, 0.42, 'x', { segs: 8 });
  cyl(parent, mats.supply, -0.22, y + h * 0.22, 0.16, 0.016, 0.03, 'x', { segs: 8 });
  cyl(parent, mats.returnBand, 0.22, y + h * 0.22, 0.16, 0.016, 0.03, 'x', { segs: 8 });
  cyl(parent, mats.pipe, 0.24, y + 0.02, 0.32, 0.01, 0.28, 'z', { segs: 8 });
  for (let i = 0; i < 8; i++) {
    box(parent, mats.chassis, -0.16 + (i % 4) * 0.045, yBottom + 0.05, -0.28 - Math.floor(i / 4) * 0.04, 0.012, 0.07, 0.03);
  }
  box(parent, mats.aluminumDark, 0, yBottom + 0.02, 0, 0.48, 0.015, 0.9);
}

function buildOne(def, mats, simRack) {
  const g = new THREE.Group();
  g.position.set(def.x, 0, def.z);
  g.rotation.y = def.rot;
  g.userData.pick = { type: 'rack', id: def.id };
  const acc = { fans: [], leds: [] };
  const W = AISLE.rackW;
  const D = AISLE.rackD;
  const H = AISLE.rackH;

  for (const [x, z] of [[-W / 2 + 0.03, -D / 2 + 0.03], [W / 2 - 0.03, -D / 2 + 0.03], [-W / 2 + 0.03, D / 2 - 0.03], [W / 2 - 0.03, D / 2 - 0.03]]) {
    box(g, mats.graphite, x, H / 2, z, 0.045, H, 0.045);
  }
  box(g, mats.graphite, 0, 0.04, 0, W, 0.08, D);
  box(g, mats.graphite, 0, H - 0.03, 0, W, 0.06, D);
  box(g, mats.steelDark, -0.3, H / 2, -0.02, 0.02, H - 0.2, 0.02);
  box(g, mats.steelDark, 0.3, H / 2, -0.02, 0.02, H - 0.2, 0.02);
  cyl(g, mats.aluminumDark, -0.34, 1.05, 0.5, 0.02, 1.7, 'y', { segs: 8 });
  cyl(g, mats.aluminumDark, 0.34, 1.05, 0.5, 0.02, 1.7, 'y', { segs: 8 });

  let cursor = 0.12;
  PATTERN.forEach((slot, index) => {
    const h = slot.u * U;
    const y = cursor + h / 2;
    if (slot.blank) {
      box(g, mats.graphite, 0, y, -0.5, 0.5, h - 0.008, 0.02);
    } else if (slot.hero && def.hero) {
      box(g, mats.chassis, 0, cursor + 0.012, -0.02, 0.52, 0.02, 1.02);
      box(g, mats.aluminumDark, -0.26, y, -0.02, 0.02, h - 0.02, 1.0);
      box(g, mats.aluminumDark, 0.26, y, -0.02, 0.02, h - 0.02, 1.0);
      box(g, mats.graphite, 0, y, 0.5, 0.5, h - 0.02, 0.02);
      openSled(g, mats, cursor, h);
      serverFront(g, mats, y, h, 'gpu', acc, index);
    } else {
      box(g, mats.chassis, 0, y, -0.02, 0.5, h - 0.012, 1.02);
      serverFront(g, mats, y, h, slot.head ? 'head' : 'gpu', acc, index);
    }
    cursor += h;
  });

  const rear = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 1.7, 0.02), mats.perf);
  rear.position.set(0, 1.0, D / 2);
  rear.userData.live = true;
  g.add(rear);

  const hinge = new THREE.Group();
  hinge.position.set(-W / 2 + 0.04, 0, -D / 2 - 0.01);
  hinge.userData.live = true;
  const door = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 1.72, 0.02), mats.perf);
  door.position.set((W - 0.1) / 2, 1.02, 0);
  door.userData.live = true;
  hinge.add(door);
  g.add(hinge);

  const chipMat = new THREE.MeshStandardMaterial({
    color: clusterColor(def.cluster), roughness: 0.5, metalness: 0.2, emissive: clusterColor(def.cluster), emissiveIntensity: 0.08,
  });
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.015, 0.06), chipMat);
  chip.position.set(0, H + 0.01, -D / 2 + 0.08);
  chip.userData.live = true;
  g.add(chip);

  const barMat = new THREE.MeshBasicMaterial({ color: 0x7dcea0 });
  const utilBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.012), barMat);
  utilBar.position.set(0, H - 0.08, -D / 2 - 0.02);
  utilBar.userData.live = true;
  g.add(utilBar);

  const lcd = createDisplay(256, 128, 0.22, 0.09, (ctx, w, h) => drawRack(ctx, w, h, simRack));
  lcd.mesh.position.set(0.12, 1.9, -D / 2 - 0.025);
  g.add(lcd.mesh);

  const name = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.045), labelMaterial(def.id, 256, 64));
  name.position.set(-0.22, 1.9, -D / 2 - 0.03);
  name.userData.live = true;
  g.add(name);

  const markerGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 0.05, H + 0.05, D + 0.05));
  const marker = new THREE.LineSegments(markerGeo, new THREE.LineBasicMaterial({ color: 0xe4e0d6 }));
  marker.position.y = H / 2;
  marker.visible = false;
  marker.userData.live = true;
  marker.raycast = () => {};
  g.add(marker);

  bake(g);
  return { def, sim: simRack, group: g, fans: acc.fans, leds: acc.leds, hinge, lcd, chip, utilBar, marker, doorAngle: 0 };
}

function clusterColor(cluster) {
  if (cluster.includes('Inference')) return 0x3a5f88;
  if (cluster.includes('Serving')) return 0x3d6b52;
  if (cluster.includes('Embedding')) return 0x6a6238;
  if (cluster.includes('Evaluation')) return 0x4e4870;
  if (cluster.includes('Staging')) return 0x4a4e52;
  return 0x5a4638;
}

export function buildRacks(parent, mats, sim) {
  const racks = RACKS.map((def, i) => buildOne(def, mats, sim.racks[i]));
  const fanCount = racks.reduce((n, r) => n + r.fans.length, 0);
  const ledCount = racks.reduce((n, r) => n + r.leds.length, 0);

  const fanGeo = new THREE.PlaneGeometry(0.09, 0.09);
  const fanMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute float spin;
      varying vec2 vUv;
      varying float vSpin;
      void main() {
        vUv = uv;
        vSpin = spin;
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform float uTime;
      varying vec2 vUv;
      varying float vSpin;
      void main() {
        vec2 c = vUv - 0.5;
        float a = uTime * vSpin;
        float s = sin(a), co = cos(a);
        vec2 r = mat2(co, -s, s, co) * c;
        float d = length(r);
        if (d > 0.48) discard;
        float blade = abs(sin(atan(r.y, r.x) * 3.0));
        float hub = smoothstep(0.14, 0.04, d);
        vec3 col = mix(vec3(0.06), vec3(0.62), smoothstep(0.2, 0.7, blade));
        col = mix(col, vec3(0.82), hub);
        gl_FragColor = vec4(col, 0.9);
      }
    `,
  });
  const fans = new THREE.InstancedMesh(fanGeo, fanMat, fanCount);
  fans.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const spins = new Float32Array(fanCount);
  const face = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0));
  const dummy = new THREE.Object3D();
  let fi = 0;
  for (const rack of racks) {
    rack.group.updateMatrixWorld(true);
    for (const fan of rack.fans) {
      dummy.position.copy(fan.pos);
      dummy.quaternion.copy(face);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dummy.matrix.premultiply(rack.group.matrixWorld);
      fans.setMatrixAt(fi, dummy.matrix);
      spins[fi] = fan.spin;
      fi++;
    }
    parent.add(rack.group);
  }
  fanGeo.setAttribute('spin', new THREE.InstancedBufferAttribute(spins, 1));
  fans.raycast = () => {};
  parent.add(fans);

  const ledGeo = new THREE.SphereGeometry(0.007, 8, 6);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const leds = new THREE.InstancedMesh(ledGeo, ledMat, ledCount);
  leds.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(ledCount * 3), 3);
  const ledMeta = [];
  let li = 0;
  for (const rack of racks) {
    for (const led of rack.leds) {
      dummy.position.copy(led.pos);
      dummy.quaternion.identity();
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      dummy.matrix.premultiply(rack.group.matrixWorld);
      leds.setMatrixAt(li, dummy.matrix);
      ledMeta.push({ kind: led.kind, phase: led.phase, rack });
      li++;
    }
  }
  leds.raycast = () => {};
  parent.add(leds);

  const cold = createDisplay(256, 96, 0.16, 0.06, (ctx, w, h, s) => drawSensor(ctx, w, h, s.plant.supplyC + 0.6, 'COLD AISLE'));
  cold.mesh.position.set(-9.15, 1.15, AISLE.z);
  parent.add(cold.mesh);
  const hot = createDisplay(256, 96, 0.16, 0.06, (ctx, w, h, s) => drawSensor(ctx, w, h, s.plant.returnC - 4, 'HOT AISLE'));
  hot.mesh.position.set(-5.8, 1.55, AISLE.northZ + 0.7);
  hot.mesh.rotation.y = Math.PI;
  parent.add(hot.mesh);

  addHallInfrastructure(parent, mats);

  const airflow = makeAirflow();
  parent.add(airflow.points);

  return { racks, fans, fanMat, leds, ledMeta, screens: [cold, hot], airflow };
}

function addHallInfrastructure(parent, mats) {
  const g = new THREE.Group();
  const x0 = AISLE.xs[0] - 0.7;
  const x1 = AISLE.xs[AISLE.xs.length - 1] + 0.7;
  const midX = (x0 + x1) / 2;
  const span = x1 - x0;

  box(g, mats.steelDark, midX, 2.72, AISLE.northZ + 0.55, span, 0.08, 0.28);
  box(g, mats.steelDark, midX, 2.72, AISLE.southZ - 0.55, span, 0.08, 0.28);
  box(g, mats.steel, midX, 3.15, AISLE.z, span, 0.08, 0.16);
  cyl(g, mats.pipe, midX, 2.48, AISLE.northZ + 0.62, 0.045, span, 'x', { segs: 10 });
  cyl(g, mats.pipe, midX, 2.36, AISLE.northZ + 0.62, 0.045, span, 'x', { segs: 10 });
  cyl(g, mats.pipe, midX, 2.48, AISLE.southZ - 0.62, 0.045, span, 'x', { segs: 10 });
  cyl(g, mats.pipe, midX, 2.36, AISLE.southZ - 0.62, 0.045, span, 'x', { segs: 10 });
  for (let i = 0; i < 8; i++) {
    const x = x0 + 0.4 + i * (span / 8);
    cyl(g, mats.supply, x, 2.48, AISLE.northZ + 0.62, 0.05, 0.04, 'x', { segs: 8 });
    cyl(g, mats.returnBand, x, 2.36, AISLE.northZ + 0.62, 0.05, 0.04, 'x', { segs: 8 });
    cyl(g, mats.fiber, x, 2.78, AISLE.northZ + 0.55, 0.008, span * 0.15, 'x', { segs: 6 });
  }
  cyl(g, mats.pipe, -11.4, 2.9, -1.6, 0.05, 8.2, 'z', { segs: 10 });
  cyl(g, mats.pipe, -11.15, 2.75, -1.6, 0.05, 8.2, 'z', { segs: 10 });
  cyl(g, mats.supply, -11.4, 2.9, 1.2, 0.055, 0.08, 'z', { segs: 8 });
  cyl(g, mats.returnBand, -11.15, 2.75, 1.2, 0.055, 0.08, 'z', { segs: 8 });

  for (const x of [-9.15, -3.25]) {
    box(g, mats.aluminum, x, 1.1, AISLE.z, 0.06, 2.15, 1.7);
    box(g, mats.glassSoft, x, 1.15, AISLE.z, 0.02, 1.7, 1.35, { shadow: false });
  }
  box(g, mats.aluminum, midX, 2.22, AISLE.z - 0.74, span - 0.2, 0.03, 0.03);
  box(g, mats.aluminum, midX, 2.22, AISLE.z + 0.74, span - 0.2, 0.03, 0.03);
  box(g, mats.aluminum, x0 + 0.15, 2.22, AISLE.z, 0.03, 0.03, 1.48);
  box(g, mats.aluminum, x1 - 0.15, 2.22, AISLE.z, 0.03, 0.03, 1.48);

  for (const [x, label] of [[-10.2, 'CRAH-1'], [-7.6, 'CRAH-2'], [-4.8, 'CRAH-3']]) {
    box(g, mats.graphite, x, 1.0, 6.7, 1.55, 2.0, 1.1);
    box(g, mats.aluminumDark, x, 1.85, 6.15, 1.3, 0.16, 0.08);
    for (let i = 0; i < 5; i++) box(g, mats.steelDark, x, 0.4 + i * 0.28, 6.14, 1.2, 0.08, 0.02);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.1), labelMaterial(label, 256, 64));
    plate.position.set(x, 1.5, 6.16);
    plate.userData.live = true;
    g.add(plate);
  }

  for (const [x, label] of [[-10.8, 'RPP-A'], [-2.0, 'RPP-B']]) {
    box(g, mats.graphite, x, 1.0, -3.55, 1.25, 2.0, 0.72);
    box(g, mats.safety, x, 0.08, -3.15, 1.3, 0.02, 0.06);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.1), labelMaterial(label, 256, 64));
    plate.position.set(x, 1.55, -3.18);
    plate.userData.live = true;
    g.add(plate);
  }

  for (let i = 0; i < 3; i++) {
    cyl(g, mats.extinguisher, -12.15, 0.75, 4.4 + i * 0.85, 0.16, 1.5, 'y', { segs: 12 });
    box(g, mats.steel, -12.15, 1.55, 4.4 + i * 0.85, 0.2, 0.08, 0.2);
  }
  cyl(g, mats.pipe, -12.15, 1.7, 5.2, 0.04, 2.0, 'z', { segs: 8 });

  box(g, mats.steelDark, -1.6, 0.78, 3.5, 1.4, 0.06, 0.7);
  for (const [x, z] of [[-2.15, 3.2], [-1.05, 3.2], [-2.15, 3.8], [-1.05, 3.8]]) {
    box(g, mats.steel, x, 0.38, z, 0.05, 0.76, 0.05);
  }
  box(g, mats.chassis, -2.15, 0.55, 4.35, 0.42, 0.28, 0.55);
  box(g, mats.aluminum, -2.15, 0.86, 4.2, 0.05, 0.7, 0.05);
  box(g, mats.rubber, -2.15, 0.08, 4.35, 0.5, 0.06, 0.62);

  for (const z of [-0.2, 3.2, 6.2]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.28), mats.lampCool);
    lamp.position.set(-6.2, 3.55, z);
    g.add(lamp);
  }
  const lamp2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.28), mats.lampCool);
  lamp2.position.set(-1.2, 3.55, 1.4);
  g.add(lamp2);

  const extinguisher = cyl(g, mats.extinguisher, 0.4, 0.45, 8.6, 0.08, 0.7, 'y', { segs: 10 });
  extinguisher.position.x = 0.6;

  bake(g);
  parent.add(g);
}

function makeAirflow() {
  const count = 70;
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = -9.1 + Math.random() * 5.8;
    positions[i * 3 + 1] = Math.random() * 1.6;
    positions[i * 3 + 2] = AISLE.z - 0.6 + Math.random() * 1.2;
    speeds[i] = 0.15 + Math.random() * 0.25;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({ color: 0xd5e2ea, size: 0.035, transparent: true, opacity: 0.28, depthWrite: false });
  const points = new THREE.Points(geo, mat);
  points.userData.live = true;
  points.raycast = () => {};
  return { points, positions, speeds, count };
}

const _color = new THREE.Color();

export function updateRacks(bundle, sim, store, t, dt) {
  bundle.fanMat.uniforms.uTime.value = t;
  const net = store.viz === 'network';
  bundle.ledMeta.forEach((meta, i) => {
    const rack = meta.rack.sim;
    let hex = 0x1f8f4e;
    let blink = 1;
    if (meta.kind === 'power') hex = rack.maint ? 0x8a5a12 : 0x1f8f4e;
    else if (meta.kind === 'status') hex = rack.temp > 78 || rack.maint ? 0xc48a2a : 0x1f8f4e;
    else if (meta.kind === 'activity') {
      hex = 0x2f6fbf;
      blink = net ? 0.25 : (Math.sin(t * (2.2 + rack.util * 4) + meta.phase) > 0 ? 1 : 0.25);
    } else {
      hex = 0x3d8fd4;
      blink = Math.sin(t * (net ? 10 : 4) + meta.phase) > 0 ? 1 : 0.2;
      if (!net) blink *= 0.55;
    }
    _color.setHex(hex);
    _color.multiplyScalar(blink);
    bundle.leds.setColorAt(i, _color);
  });
  bundle.leds.instanceColor.needsUpdate = true;

  for (const rack of bundle.racks) {
    const open = rack.sim.maint || rack.sim.doorHeld || (store.selection?.type === 'rack' && store.selection.id === rack.def.id && store.selection.door);
    const target = open ? 1.35 : 0;
    rack.doorAngle += (target - rack.doorAngle) * (1 - Math.exp(-dt * 4));
    rack.hinge.rotation.y = -rack.doorAngle;
    rack.group.position.y = Math.sin(t * 36 + rack.def.phase) * 0.00035;
    const show = store.cluster === 'all' || rack.def.cluster === store.cluster;
    rack.chip.material.emissiveIntensity = show && store.cluster !== 'all' ? 0.45 : 0.08;
    const heat = rack.sim.util;
    rack.utilBar.material.color.setRGB(0.25 + heat * 0.55, 0.55 - heat * 0.25, 0.22);
    rack.utilBar.visible = !net;
    rack.marker.visible = store.selection?.type === 'rack' && store.selection.id === rack.def.id;
    rack.lcd.update(sim, t);
  }
  for (const screen of bundle.screens) screen.update(sim, t);

  const pos = bundle.airflow.positions;
  for (let i = 0; i < bundle.airflow.count; i++) {
    pos[i * 3 + 1] += bundle.airflow.speeds[i] * dt;
    pos[i * 3] += dt * 0.12;
    if (pos[i * 3 + 1] > 1.7) pos[i * 3 + 1] = 0.05;
    if (pos[i * 3] > -3.2) pos[i * 3] = -9.1;
  }
  bundle.airflow.points.geometry.attributes.position.needsUpdate = true;
  if (matsFiber) matsFiber.emissiveIntensity = net ? 0.7 : 0.12;
}

let matsFiber = null;
export function bindFiber(mats) { matsFiber = mats.fiber; }

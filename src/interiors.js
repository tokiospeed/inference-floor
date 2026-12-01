import * as THREE from 'three';
import { box, cyl, bake } from './geom.js';
import { labelMaterial } from './textures.js';
import {
  createDisplay, drawGpu, drawLlm, drawNet, drawFacility, drawCode, drawEval, drawPrompt, drawBoard, drawHmi, drawClock,
} from './screens.js';
import { clockLabel } from './simulation.js';

function chair(parent, mats, x, z, yaw) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  cyl(g, mats.steel, 0, 0.28, 0, 0.035, 0.42, 'y', { segs: 8 });
  cyl(g, mats.steelDark, 0, 0.06, 0, 0.22, 0.04, 'y', { segs: 10 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    cyl(g, mats.rubber, Math.sin(a) * 0.18, 0.04, Math.cos(a) * 0.18, 0.03, 0.04, 'y', { segs: 6 });
  }
  box(g, mats.chassis, 0, 0.48, 0, 0.48, 0.06, 0.48);
  box(g, mats.chassis, 0, 0.78, 0.22, 0.46, 0.56, 0.06);
  box(g, mats.aluminumDark, -0.24, 0.62, -0.02, 0.04, 0.05, 0.28);
  box(g, mats.aluminumDark, 0.24, 0.62, -0.02, 0.04, 0.05, 0.28);
  bake(g);
  parent.add(g);
}

function monitor(parent, display, x, y, z, yaw) {
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(display.mesh.geometry.parameters.width + 0.04, display.mesh.geometry.parameters.height + 0.04, 0.03), parent.userData.bezel);
  bezel.position.set(x, y, z);
  bezel.rotation.y = yaw;
  display.mesh.position.set(0, 0, 0.02);
  bezel.add(display.mesh);
  parent.add(bezel);
  return display;
}

function deskAt(parent, mats, seatX, seatZ, face) {
  const dir = { 'x+': [1, 0], 'x-': [-1, 0], 'z+': [0, 1], 'z-': [0, -1] }[face];
  const side = face[0] === 'x' ? [0, 1] : [1, 0];
  const cx = seatX + dir[0] * 0.72;
  const cz = seatZ + dir[1] * 0.72;
  const g = new THREE.Group();
  const yaw = Math.atan2(dir[0], dir[1]);
  g.position.set(cx, 0, cz);
  g.rotation.y = yaw;
  box(g, mats.wood, 0, 0.74, 0, 1.5, 0.045, 0.72);
  for (const [x, z] of [[-0.68, -0.28], [0.68, -0.28], [-0.68, 0.28], [0.68, 0.28]]) {
    box(g, mats.steel, x, 0.36, z, 0.04, 0.72, 0.04);
  }
  box(g, mats.chassis, -0.55, 0.78, 0.05, 0.32, 0.012, 0.12);
  box(g, mats.rubber, 0.15, 0.775, 0.12, 0.07, 0.012, 0.11);
  cyl(g, mats.cup, 0.5, 0.8, -0.18, 0.035, 0.07, 'y', { segs: 10 });
  box(g, mats.paper, -0.15, 0.775, -0.2, 0.22, 0.008, 0.28);
  bake(g);
  parent.add(g);
  return { cx, cz, dir, side, yaw };
}

function placeMonitor(parent, mats, display, x, y, z, face) {
  const yaw = { 'x+': -Math.PI / 2, 'x-': Math.PI / 2, 'z+': Math.PI, 'z-': 0 }[face];
  const bezelMat = mats.graphite;
  const w = display.mesh.geometry.parameters.width;
  const h = display.mesh.geometry.parameters.height;
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.05, 0.035), bezelMat);
  bezel.position.set(x, y, z);
  bezel.rotation.y = yaw;
  display.mesh.position.set(0, 0, 0.02);
  bezel.add(display.mesh);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8), mats.steel);
  arm.position.set(x, y - h / 2 - 0.1, z);
  parent.add(bezel, arm);
  return display;
}

export function buildInteriors(parent, mats) {
  const screens = [];
  const picks = [];
  const root = new THREE.Group();
  parent.add(root);

  const wallScreens = [
    [drawGpu, 5.3],
    [drawLlm, 7.55],
    [drawNet, 9.8],
  ];
  for (const [draw, x] of wallScreens) {
    const d = createDisplay(1024, 576, 1.7, 0.96, draw);
    placeMonitor(root, mats, d, x, 1.85, 9.15, 'z+');
    d.mesh.lookAt;
    screens.push(d);
  }
  const fac = createDisplay(1024, 576, 1.55, 0.88, drawFacility);
  placeMonitor(root, mats, fac, 11.55, 1.7, 6.4, 'x+');
  screens.push(fac);

  const clock = createDisplay(256, 256, 0.42, 0.42, (ctx, w, h, sim) => drawClock(ctx, w, h, clockLabel(sim.minutes)));
  placeMonitor(root, mats, clock, 3.15, 2.5, 7.4, 'x-');
  screens.push(clock);

  chair(root, mats, 9.35, 4.25, Math.PI);
  chair(root, mats, 6.35, 4.25, Math.PI);
  deskAt(root, mats, 9.35, 4.25, 'z+');
  deskAt(root, mats, 6.35, 4.25, 'z+');
  const opsA = createDisplay(768, 432, 0.62, 0.36, drawLlm);
  const opsB = createDisplay(768, 432, 0.62, 0.36, drawGpu);
  placeMonitor(root, mats, opsA, 8.95, 1.12, 4.85, 'z+');
  placeMonitor(root, mats, opsB, 9.7, 1.12, 4.85, 'z+');
  const opsC = createDisplay(768, 432, 0.62, 0.36, drawNet);
  const opsD = createDisplay(768, 432, 0.62, 0.36, drawFacility);
  placeMonitor(root, mats, opsC, 5.95, 1.12, 4.85, 'z+');
  placeMonitor(root, mats, opsD, 6.7, 1.12, 4.85, 'z+');
  screens.push(opsA, opsB, opsC, opsD);

  box(root, mats.graphite, 3.55, 1.2, 3.3, 0.28, 0.5, 0.12);
  box(root, mats.aluminum, 3.55, 1.35, 3.24, 0.16, 0.1, 0.02);
  const access = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.08), labelMaterial('ACCESS', 256, 64));
  access.position.set(3.55, 1.15, 3.25);
  access.rotation.y = Math.PI / 2;
  access.userData.live = true;
  root.add(access);
  box(root, mats.chassis, 11.2, 0.9, 8.2, 0.45, 0.7, 0.4);
  for (let i = 0; i < 8; i++) box(root, mats.rubber, 11.05, 0.7 + (i % 4) * 0.08, 8.02, 0.08, 0.03, 0.02);

  for (const z of [3.2, 6.2, 8.4]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.035, 0.22), mats.lamp);
    lamp.position.set(7.6, 3.55, z);
    root.add(lamp);
  }

  const seats = [
    [10.0, -3.15, drawCode],
    [10.0, -0.85, drawEval],
    [10.0, 0.9, drawPrompt],
  ];
  for (const [x, z, draw] of seats) {
    chair(root, mats, x, z, -Math.PI / 2);
    deskAt(root, mats, x, z, 'x+');
    const a = createDisplay(768, 432, 0.58, 0.34, draw);
    const b = createDisplay(768, 432, 0.58, 0.34, draw === drawCode ? drawEval : drawCode);
    placeMonitor(root, mats, a, x + 0.95, 1.12, z - 0.18, 'x+');
    placeMonitor(root, mats, b, x + 0.95, 1.12, z + 0.22, 'x+');
    screens.push(a, b);
  }

  const board = createDisplay(1024, 768, 2.15, 1.25, (ctx, w, h) => drawBoard(ctx, w, h));
  board.mesh.position.set(4.7, 1.7, -5.18);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.35, 0.04), mats.aluminum);
  frame.position.copy(board.mesh.position);
  frame.position.z += 0.02;
  root.add(frame);
  root.add(board.mesh);
  screens.push(board);

  box(root, mats.wood, 12.35, 1.15, -4.55, 0.32, 1.5, 0.9);
  for (let i = 0; i < 5; i++) {
    box(root, mats.paper, 12.18, 0.55 + i * 0.22, -4.7 + (i % 2) * 0.1, 0.05, 0.18, 0.28);
  }
  box(root, mats.graphite, 3.7, 0.55, -2.3, 0.6, 1.1, 0.7);
  for (let i = 0; i < 4; i++) box(root, mats.chassis, 3.7, 0.25 + i * 0.2, -1.96, 0.5, 0.12, 0.04);
  box(root, mats.aluminumDark, 8.4, 0.42, 0.55, 0.7, 0.75, 0.55);
  cyl(gCup(root, mats), mats.ceramic, 4.5, 0.82, 0.55, 0.04, 0.08, 'y', { segs: 8 });
  box(root, mats.wood, 4.55, 0.74, 0.55, 0.7, 0.04, 0.7);
  cyl(root, mats.plant, 12.2, 0.95, 1.15, 0.09, 0.16, 'y', { segs: 8 });
  cyl(root, mats.ceramic, 12.2, 0.78, 1.15, 0.1, 0.12, 'y', { segs: 8 });
  for (const z of [-2.2, 0.2]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.035, 0.22), mats.lampWarm);
    lamp.position.set(8.2, 3.55, z);
    root.add(lamp);
  }

  const equip = [
    { id: 'CDU-1', kind: 'cdu', x: -9.5, z: -10.05, w: 1.15, d: 0.82, h: 1.85, face: 1 },
    { id: 'CDU-2', kind: 'cdu', x: -7.2, z: -10.05, w: 1.15, d: 0.82, h: 1.85, face: 1 },
    { id: 'PUMP-1', kind: 'pump', x: -4.8, z: -10.05, w: 0.9, d: 0.7, h: 1.15, face: 1 },
    { id: 'HX-1', kind: 'hx', x: -2.2, z: -10.05, w: 1.7, d: 0.8, h: 1.65, face: 1 },
    { id: 'SWGR-1', kind: 'swgr', x: -0.2, z: -6.5, w: 1.6, d: 0.75, h: 2.05, face: -1 },
    { id: 'AHU-1', kind: 'ahu', x: 2.6, z: -6.55, w: 2.1, d: 0.95, h: 1.7, face: -1 },
    { id: 'UPS-A', kind: 'ups', x: 5.3, z: -6.45, w: 0.95, d: 0.8, h: 1.92, face: -1 },
    { id: 'UPS-B', kind: 'ups', x: 9.7, z: -6.45, w: 0.95, d: 0.8, h: 1.92, face: -1 },
    { id: 'BATT-1', kind: 'batt', x: 11.35, z: -6.45, w: 0.85, d: 0.75, h: 1.7, face: -1 },
  ];

  for (const item of equip) {
    const g = new THREE.Group();
    g.position.set(item.x, 0, item.z);
    g.userData.pick = { type: item.kind === 'ups' || item.kind === 'batt' || item.kind === 'swgr' ? 'ups' : 'cdu', id: item.id };
    box(g, mats.graphite, 0, item.h / 2, 0, item.w, item.h, item.d);
    const zf = item.face * (item.d / 2 + 0.01);
    for (let i = 0; i < 4; i++) box(g, mats.steelDark, 0, 0.35 + i * (item.h / 6), zf, item.w * 0.8, 0.05, 0.02);
    if (item.kind === 'cdu' || item.kind === 'pump') {
      cyl(g, mats.pipe, -item.w * 0.2, item.h + 0.15, 0, 0.05, 0.3, 'y', { segs: 8 });
      cyl(g, mats.pipe, item.w * 0.2, item.h + 0.15, 0, 0.05, 0.3, 'y', { segs: 8 });
      cyl(g, mats.supply, -item.w * 0.2, item.h + 0.02, 0, 0.07, 0.05, 'y', { segs: 8 });
      cyl(g, mats.returnBand, item.w * 0.2, item.h + 0.02, 0, 0.07, 0.05, 'y', { segs: 8 });
    }
    if (item.kind === 'pump') cyl(g, mats.aluminum, 0, 0.55, item.d * 0.1, 0.22, 0.55, 'z', { segs: 14 });
    if (item.kind === 'hx') {
      for (let i = 0; i < 7; i++) box(g, mats.aluminumDark, 0, 0.3 + i * 0.16, 0, item.w * 0.9, 0.03, item.d * 0.85);
    }
    if (item.kind === 'ahu') {
      box(g, mats.aluminum, 0, item.h + 0.2, 0, 0.7, 0.35, 0.7);
    }
    const hmi = createDisplay(1024, 640, Math.min(0.55, item.w * 0.55), 0.32, drawHmi);
    hmi.mesh.position.set(0, item.h * 0.62, zf + 0.02);
    if (item.face < 0) hmi.mesh.rotation.y = Math.PI;
    g.add(hmi.mesh);
    screens.push(hmi);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.1), labelMaterial(item.id, 256, 64));
    plate.position.set(0, item.h * 0.84, zf + 0.02);
    if (item.face < 0) plate.rotation.y = Math.PI;
    plate.userData.live = true;
    g.add(plate);
    const warn = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.12), labelMaterial('HV', 128, 64, { bg: '#6e5820', fg: '#f4efe2', size: 36 }));
    warn.position.set(item.w * 0.28, 0.4, zf + 0.02);
    if (item.face < 0) warn.rotation.y = Math.PI;
    warn.userData.live = true;
    g.add(warn);
    cyl(g, mats.statusGreen, item.w * 0.32, item.h * 0.75, zf, 0.02, 0.04, 'z', { segs: 8 });
    picks.push(g);
    bake(g);
    root.add(g);
  }

  cyl(root, mats.pipe, -4.5, 3.05, -8.2, 0.06, 16, 'x', { segs: 10 });
  cyl(root, mats.pipe, -4.5, 2.85, -8.2, 0.06, 16, 'x', { segs: 10 });
  cyl(root, mats.supply, -8.2, 3.05, -8.2, 0.07, 0.08, 'x', { segs: 8 });
  cyl(root, mats.returnBand, -8.2, 2.85, -8.2, 0.07, 0.08, 'x', { segs: 8 });
  cyl(root, mats.pipe, -11.3, 3.05, -6.6, 0.06, 3.2, 'z', { segs: 8 });
  cyl(root, mats.pipe, -11.05, 2.85, -6.6, 0.06, 3.2, 'z', { segs: 8 });
  box(root, mats.aluminum, 2.6, 3.15, -4.2, 0.85, 0.4, 4.2);
  box(root, mats.steelDark, 0, -0.01, -8.15, 22, 0.02, 1.3);

  for (const z of [-9.6, -7.2]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.28), mats.lampPlant);
    lamp.position.set(-2, 3.55, z);
    root.add(lamp);
  }
  cyl(root, mats.extinguisher, 11.6, 0.4, -9.4, 0.08, 0.62, 'y', { segs: 8 });
  cyl(root, mats.extinguisher, 12.2, 0.4, 4.2, 0.08, 0.62, 'y', { segs: 8 });

  return { screens, picks };
}

function gCup(parent, mats) {
  return parent;
}

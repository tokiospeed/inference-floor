import * as THREE from 'three';
import { LAYOUT, DOORS, doorCenter } from './data.js';
import { box, cyl, bake } from './geom.js';
import { floorTexture, labelMaterial } from './textures.js';

const { xW, xM, xE, zS, zP, zR, zN, wallT, wallH, doorH } = LAYOUT;

function spans(a, b, gaps) {
  const cuts = gaps
    .map((g) => ({ a: Math.max(a, g[0]), b: Math.min(b, g[1]) }))
    .filter((g) => g.b - g.a > 0.02)
    .sort((u, v) => u.a - v.a);
  const out = [];
  let cursor = a;
  for (const gap of cuts) {
    if (gap.a > cursor + 0.02) out.push([cursor, gap.a]);
    cursor = Math.max(cursor, gap.b);
  }
  if (b > cursor + 0.02) out.push([cursor, b]);
  return out;
}

function wallX(parent, mats, x0, x1, z, opt = {}) {
  const gaps = opt.gaps || [];
  const full = spans(x0, x1, gaps);
  const yWin0 = opt.glass ? 0.42 : 2.15;
  const yWin1 = opt.glass ? 3.35 : 3.2;
  for (const [a, b] of full) {
    const mid = (a + b) / 2;
    const w = b - a;
    if (opt.windows || opt.glass) {
      box(parent, mats.wall, mid, yWin0 / 2, z, w, yWin0, wallT);
      box(parent, mats.wall, mid, (yWin1 + wallH) / 2, z, w, wallH - yWin1, wallT);
      box(parent, opt.glass ? mats.glass : mats.glass, mid, (yWin0 + yWin1) / 2, z, w, yWin1 - yWin0, 0.04, { shadow: false });
      for (let x = a + 1.2; x < b - 0.3; x += 1.5) {
        box(parent, mats.aluminumDark, x, (yWin0 + yWin1) / 2, z, 0.04, yWin1 - yWin0, 0.06);
      }
    } else {
      box(parent, mats.wall, mid, wallH / 2, z, w, wallH, wallT);
    }
    box(parent, mats.steelDark, mid, 0.06, z, w, 0.12, wallT + 0.04);
  }
  for (const [a, b] of gaps) {
    const mid = (a + b) / 2;
    const w = b - a;
    box(parent, mats.wall, mid, (doorH + wallH) / 2, z, w, wallH - doorH, wallT);
    box(parent, mats.aluminum, a, doorH / 2, z, 0.06, doorH, 0.12);
    box(parent, mats.aluminum, b, doorH / 2, z, 0.06, doorH, 0.12);
    box(parent, mats.aluminum, mid, doorH, z, w, 0.08, 0.12);
  }
}

function wallZ(parent, mats, z0, z1, x, opt = {}) {
  const gaps = opt.gaps || [];
  const full = spans(z0, z1, gaps);
  const yWin0 = opt.glass ? 0.42 : 2.15;
  const yWin1 = opt.glass ? 3.35 : 3.2;
  for (const [a, b] of full) {
    const mid = (a + b) / 2;
    const d = b - a;
    if (opt.windows || opt.glass) {
      box(parent, mats.wall, x, yWin0 / 2, mid, wallT, yWin0, d);
      box(parent, mats.wall, x, (yWin1 + wallH) / 2, mid, wallT, wallH - yWin1, d);
      box(parent, mats.glass, x, (yWin0 + yWin1) / 2, mid, 0.04, yWin1 - yWin0, d, { shadow: false });
      for (let z = a + 1.2; z < b - 0.3; z += 1.5) {
        box(parent, mats.aluminumDark, x, (yWin0 + yWin1) / 2, z, 0.06, yWin1 - yWin0, 0.04);
      }
    } else {
      box(parent, mats.wall, x, wallH / 2, mid, wallT, wallH, d);
    }
    box(parent, mats.steelDark, x, 0.06, mid, wallT + 0.04, 0.12, d);
  }
  for (const [a, b] of gaps) {
    const mid = (a + b) / 2;
    const d = b - a;
    box(parent, mats.wall, x, (doorH + wallH) / 2, mid, wallT, wallH - doorH, d);
    box(parent, mats.aluminum, x, doorH / 2, a, 0.12, doorH, 0.06);
    box(parent, mats.aluminum, x, doorH / 2, b, 0.12, doorH, 0.06);
    box(parent, mats.aluminum, x, doorH, mid, 0.12, 0.08, d);
  }
}

function column(parent, mats, x, z) {
  box(parent, mats.steel, x, wallH / 2, z, 0.34, wallH, 0.34);
  box(parent, mats.aluminum, x, wallH + 0.04, z, 0.42, 0.08, 0.42);
}

function floorMesh(parent, mats, x0, x1, z0, z1, kind, pick) {
  const t = wallT / 2 + 0.02;
  const a = x0 + t;
  const b = x1 - t;
  const c = z0 + t;
  const d = z1 - t;
  const w = b - a;
  const h = d - c;
  const tex = floorTexture(kind, w, h);
  const mat = mats[kind === 'compute' ? 'tile' : kind === 'power' ? 'concrete' : kind === 'noc' ? 'carpet' : 'vinyl'].clone();
  mat.map = tex;
  tex.repeat.set(1, 1);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, h), mat);
  mesh.position.set((a + b) / 2, 0.02, (c + d) / 2);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.userData.live = true;
  mesh.userData.pick = pick;
  parent.add(mesh);
  return mesh;
}

function makeDoorLeaf(parent, mats, hingeX, hingeZ, length, axis, sign) {
  const hinge = new THREE.Group();
  hinge.position.set(hingeX, 0, hingeZ);
  hinge.userData.live = true;
  const along = axis === 'x' ? 'x' : 'z';
  const w = length;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(along === 'x' ? w : 0.05, doorH - 0.08, along === 'x' ? 0.05 : w), mats.steelDark);
  if (along === 'x') mesh.position.set(sign * w / 2, doorH / 2, 0);
  else mesh.position.set(0, doorH / 2, sign * w / 2);
  mesh.castShadow = true;
  mesh.userData.live = true;
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(along === 'x' ? w * 0.7 : 0.02, 1.15, along === 'x' ? 0.02 : w * 0.7),
    mats.glass,
  );
  glass.position.copy(mesh.position);
  glass.position.y = 1.35;
  glass.userData.live = true;
  glass.castShadow = false;
  hinge.add(mesh, glass);
  parent.add(hinge);
  return hinge;
}

function buildDoors(parent, mats) {
  const doors = [];
  for (const spec of DOORS) {
    const c = doorCenter(spec);
    const record = { id: spec.id, x: c.x, z: c.z, angle: 0, target: 0, sign: 1, hinge: null, hinge2: null };
    if (spec.axis === 'x') {
      const width = spec.x1 - spec.x0;
      if (spec.double) {
        record.hinge = makeDoorLeaf(parent, mats, spec.x0, spec.z, width / 2 - 0.02, 'x', 1);
        record.hinge2 = makeDoorLeaf(parent, mats, spec.x1, spec.z, width / 2 - 0.02, 'x', -1);
      } else {
        record.hinge = makeDoorLeaf(parent, mats, spec.x0, spec.z, width - 0.04, 'x', 1);
      }
    } else {
      const width = spec.z1 - spec.z0;
      record.hinge = makeDoorLeaf(parent, mats, spec.x, spec.z0, width - 0.04, 'z', 1);
    }
    doors.push(record);
  }
  return doors;
}

function roomOutline(x0, x1, z0, z1) {
  const y = 0.08;
  const pts = [x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1, x0, y, z0];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pts, 3));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xe4e0d6 }));
  line.visible = false;
  line.userData.live = true;
  return line;
}

function Float32BufferAttribute(arr, size) {
  return new THREE.Float32BufferAttribute(arr, size);
}

export function buildArchitecture(parent, mats) {
  const group = new THREE.Group();
  parent.add(group);

  const slab = new THREE.Mesh(new THREE.BoxGeometry(xE - xW + 1.4, 0.28, zN - zS + 1.4), mats.concrete);
  slab.position.set(0, -0.14, (zN + zS) / 2);
  slab.receiveShadow = true;
  group.add(slab);

  const siteTex = floorTexture('site', 80, 80);
  const siteMat = mats.asphalt.clone();
  siteMat.map = siteTex;
  const site = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), siteMat);
  site.rotation.x = -Math.PI / 2;
  site.position.y = -0.29;
  site.receiveShadow = true;
  group.add(site);

  wallX(group, mats, xW, xE, zS, { windows: true });
  wallX(group, mats, xW, xE, zN, { windows: true });
  wallZ(group, mats, zS, zN, xW, { windows: true });
  wallZ(group, mats, zS, zN, xE, { windows: true });
  wallX(group, mats, xW, xE, zP, {
    gaps: DOORS.filter((d) => d.axis === 'x' && d.z === zP).map((d) => [d.x0, d.x1]),
  });
  wallZ(group, mats, zP, zR, xM, {
    gaps: DOORS.filter((d) => d.axis === 'z' && d.x === xM && d.z0 < zR).map((d) => [d.z0, d.z1]),
    windows: true,
  });
  wallZ(group, mats, zR, zN, xM, {
    glass: true,
    gaps: DOORS.filter((d) => d.axis === 'z' && d.x === xM && d.z0 >= zR).map((d) => [d.z0, d.z1]),
  });
  wallX(group, mats, xM, xE, zR, {
    gaps: DOORS.filter((d) => d.axis === 'x' && d.z === zR).map((d) => [d.x0, d.x1]),
    windows: true,
  });

  for (const [x, z] of [
    [xW, zS], [xE, zS], [xW, zN], [xE, zN],
    [xW, zP], [xE, zP], [xM, zP], [xM, zR], [xM, zN], [xE, zR],
  ]) column(group, mats, x, z);

  box(group, mats.steelDark, -1, 1.35, zS + 0.16, 6.2, 2.5, 0.08);
  box(group, mats.aluminumDark, -1, 2.62, zS + 0.2, 6.4, 0.08, 0.16);
  for (let i = 0; i < 5; i++) cyl(group, mats.steel, -3.2 + i * 1.1, 0.35, zS - 1.1, 0.08, 0.7, 'y', { segs: 8 });

  box(group, mats.steelDark, xE + 0.08, 1.2, 6.2, 0.08, 2.3, 1.15);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.16), labelMaterial('1400', 256, 64));
  plaque.position.set(xE + 0.14, 1.7, 5.3);
  plaque.rotation.y = -Math.PI / 2;
  plaque.userData.live = true;
  group.add(plaque);

  for (const [x, z, sx, sz] of [[-28, 8, 10, 7], [24, -22, 12, 8], [-30, -18, 8, 6]]) {
    box(group, mats.steelDark, x, 2.2, z, sx, 4.4, sz);
  }

  const cap = (x0, x1, z0, z1) => {
    box(group, mats.steelDark, (x0 + x1) / 2, wallH + 0.03, (z0 + z1) / 2, x1 - x0, 0.06, 0.16);
    box(group, mats.steelDark, (x0 + x1) / 2, wallH + 0.03, (z0 + z1) / 2, 0.16, 0.06, z1 - z0);
  };
  cap(xW, xE, zS, zS);
  cap(xW, xE, zN, zN);

  bake(group);

  const floors = {
    power: floorMesh(group, mats, xW, xE, zS, zP, 'power', { type: 'room', id: 'power' }),
    compute: floorMesh(group, mats, xW, xM, zP, zN, 'compute', { type: 'room', id: 'compute' }),
    research: floorMesh(group, mats, xM, xE, zP, zR, 'research', { type: 'room', id: 'research' }),
    noc: floorMesh(group, mats, xM, xE, zR, zN, 'noc', { type: 'room', id: 'noc' }),
  };
  const outlines = {
    power: roomOutline(xW, xE, zS, zP),
    compute: roomOutline(xW, xM, zP, zN),
    research: roomOutline(xM, xE, zP, zR),
    noc: roomOutline(xM, xE, zR, zN),
  };
  for (const line of Object.values(outlines)) group.add(line);

  const doors = buildDoors(group, mats);
  return { floors, outlines, doors };
}

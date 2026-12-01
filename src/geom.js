import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const boxes = new Map();
const cyls = new Map();

function boxGeo(w, h, d) {
  const key = `${w.toFixed(4)}|${h.toFixed(4)}|${d.toFixed(4)}`;
  let geo = boxes.get(key);
  if (!geo) {
    geo = new THREE.BoxGeometry(w, h, d);
    boxes.set(key, geo);
  }
  return geo;
}

function cylGeo(r, h, segs) {
  const key = `${r.toFixed(4)}|${h.toFixed(4)}|${segs}`;
  let geo = cyls.get(key);
  if (!geo) {
    geo = new THREE.CylinderGeometry(r, r, h, segs);
    cyls.set(key, geo);
  }
  return geo;
}

export function addMesh(parent, geo, mat, x, y, z, opts = {}) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  if (opts.rx) mesh.rotation.x = opts.rx;
  if (opts.ry) mesh.rotation.y = opts.ry;
  if (opts.rz) mesh.rotation.z = opts.rz;
  mesh.castShadow = opts.shadow !== false;
  mesh.receiveShadow = opts.receive !== false;
  if (opts.live) mesh.userData.live = true;
  if (opts.pick) mesh.userData.pick = opts.pick;
  parent.add(mesh);
  return mesh;
}

export function box(parent, mat, x, y, z, w, h, d, opts) {
  return addMesh(parent, boxGeo(w, h, d), mat, x, y, z, opts);
}

export function cyl(parent, mat, x, y, z, r, h, axis = 'y', opts = {}) {
  const o = { ...opts, segs: undefined };
  if (axis === 'x') o.rz = Math.PI / 2;
  if (axis === 'z') o.rx = Math.PI / 2;
  return addMesh(parent, cylGeo(r, h, opts.segs ?? 12), mat, x, y, z, o);
}

export function bake(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map();
  const doomed = [];
  group.traverse((obj) => {
    if (!obj.isMesh || obj.userData.live) return;
    const geo = obj.geometry.clone();
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, obj.matrixWorld));
    const key = obj.material.uuid;
    if (!buckets.has(key)) buckets.set(key, { material: obj.material, geos: [] });
    buckets.get(key).geos.push(geo);
    doomed.push(obj);
  });
  for (const obj of doomed) obj.parent.remove(obj);
  for (const { material, geos } of buckets.values()) {
    if (!geos.length) continue;
    const merged = mergeGeometries(geos, false);
    for (const geo of geos) geo.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

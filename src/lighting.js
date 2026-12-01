import * as THREE from 'three';

const LAMPS = [
  { room: 'compute', x: -6.2, y: 3.45, z: -0.2, color: 0xe7eef8, intensity: 55, dist: 9 },
  { room: 'compute', x: -6.2, y: 3.45, z: 3.2, color: 0xe7eef8, intensity: 55, dist: 9 },
  { room: 'compute', x: -6.2, y: 3.45, z: 6.2, color: 0xe7eef8, intensity: 42, dist: 8 },
  { room: 'compute', x: -1.2, y: 3.45, z: 1.4, color: 0xe7eef8, intensity: 36, dist: 7 },
  { room: 'noc', x: 7.6, y: 3.45, z: 3.4, color: 0xfff6ea, intensity: 38, dist: 7 },
  { room: 'noc', x: 7.6, y: 3.45, z: 6.6, color: 0xfff6ea, intensity: 42, dist: 7 },
  { room: 'noc', x: 7.6, y: 3.45, z: 8.5, color: 0xfff6ea, intensity: 30, dist: 6 },
  { room: 'research', x: 8.4, y: 3.45, z: -2.4, color: 0xfff3e2, intensity: 36, dist: 7 },
  { room: 'research', x: 8.4, y: 3.45, z: 0.2, color: 0xfff3e2, intensity: 34, dist: 7 },
  { room: 'power', x: -4, y: 3.4, z: -9.5, color: 0xf3f0e4, intensity: 34, dist: 8 },
  { room: 'power', x: 2, y: 3.4, z: -7.4, color: 0xf3f0e4, intensity: 34, dist: 8 },
  { room: 'power', x: 8, y: 3.4, z: -8.3, color: 0xf3f0e4, intensity: 28, dist: 7 },
];

const daySky = new THREE.Color('#c5d3df');
const nightSky = new THREE.Color('#091018');
const dayGround = new THREE.Color('#8a847c');
const nightGround = new THREE.Color('#14120f');

export function createLighting(scene) {
  const hemi = new THREE.HemisphereLight(0xc5d3df, 0x8a847c, 0.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e4, 3.1);
  sun.position.set(18, 28, -12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 90;
  sun.shadow.camera.left = -24;
  sun.shadow.camera.right = 24;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);
  scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xd5e2ee, 0.35);
  fill.position.set(-12, 10, 16);
  scene.add(fill);
  const lamps = LAMPS.map((spec) => {
    const light = new THREE.PointLight(spec.color, spec.intensity, spec.dist, 2);
    light.position.set(spec.x, spec.y, spec.z);
    scene.add(light);
    return { ...spec, light };
  });
  return { hemi, sun, fill, lamps };
}

function sunElev(minutes) {
  const h = ((minutes / 60) % 24 + 24) % 24;
  return Math.sin(((h - 6) / 12) * Math.PI);
}

export function updateLighting(scene, kit, mats, store, dt) {
  const auto = THREE.MathUtils.clamp((sunElev(store.sim.minutes) + 0.08) / 0.4, 0, 1);
  const goal = store.dayMode === 'day' ? 1 : store.dayMode === 'night' ? 0 : auto;
  store.dayMix += (goal - store.dayMix) * (1 - Math.exp(-dt * 0.7));
  const day = store.dayMix;
  const elev = store.dayMode === 'night' ? -0.2 : store.dayMode === 'day' ? 0.75 : Math.max(sunElev(store.sim.minutes), 0.02);
  kit.sun.position.set(Math.cos(0.8) * 26, 8 + Math.max(0.15, elev) * 32, Math.sin(0.8) * -18);
  kit.sun.intensity = 0.15 + day * 3.05;
  kit.sun.color.set('#fff4e4').lerp(new THREE.Color('#9eb0c8'), 1 - day);
  kit.hemi.intensity = 0.08 + day * 0.5;
  kit.hemi.color.copy(nightSky).lerp(daySky, day);
  kit.hemi.groundColor.copy(nightGround).lerp(dayGround, day);
  kit.fill.intensity = 0.08 + day * 0.32;
  scene.background = nightSky.clone().lerp(daySky, day);
  if (scene.fog) scene.fog.color.copy(scene.background);
  const roomBase = { compute: 0.55, noc: 0.4, research: 0.38, power: 0.42 };
  const roomNight = { compute: 1, noc: 1, research: 0.95, power: 0.85 };
  for (const lamp of kit.lamps) {
    const mix = roomBase[lamp.room] * day + roomNight[lamp.room] * (1 - day);
    lamp.light.intensity = lamp.intensity * mix * (store.roomLights[lamp.room] ?? 1);
  }
  if (mats.lampCool) mats.lampCool.emissiveIntensity = (0.45 + (1 - day) * 1.15) * store.roomLights.compute;
  if (mats.lamp) mats.lamp.emissiveIntensity = (0.35 + (1 - day) * 1.2) * store.roomLights.noc;
  if (mats.lampWarm) mats.lampWarm.emissiveIntensity = (0.3 + (1 - day) * 1.15) * store.roomLights.research;
  if (mats.lampPlant) mats.lampPlant.emissiveIntensity = (0.3 + (1 - day) * 1.0) * store.roomLights.power;
  kit.sun.castShadow = store.quality === 'high';
}

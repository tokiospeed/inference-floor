import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import './style.css';
import { store } from './store.js';
import { stepSimulation } from './simulation.js';
import { createMaterials } from './materials.js';
import { perfAlpha } from './textures.js';
import { buildArchitecture } from './architecture.js';
import { buildRacks, updateRacks, bindFiber } from './racks.js';
import { buildInteriors } from './interiors.js';
import { createAgents, updateAgents } from './agents.js';
import { createLighting, updateLighting } from './lighting.js';
import { updateAudio } from './audio.js';
import { createControls } from './controls.js';
import { attachInteraction } from './interact.js';
import { bindUI } from './ui.js';

const canvas = document.getElementById('view');

function fail(error) {
  const node = document.getElementById('err');
  node.hidden = false;
  node.textContent = error?.stack || String(error);
}

try {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c5d3df');
  const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.12, 220);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();

  const mats = createMaterials();
  const alpha = perfAlpha();
  alpha.repeat.set(5, 12);
  mats.perf = new THREE.MeshStandardMaterial({
    color: 0x2c3136,
    metalness: 0.72,
    roughness: 0.42,
    alphaMap: alpha,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    envMapIntensity: 0.4,
  });
  bindFiber(mats);

  const params = new URLSearchParams(location.search);
  if (params.get('time')) {
    const [h, m] = params.get('time').split(':').map(Number);
    store.sim.minutes = (h || 0) * 60 + (m || 0);
  }
  if (params.get('shot') === 'night' || params.get('night') === '1') {
    store.dayMode = 'night';
    store.dayMix = 0;
    store.sim.minutes = 22 * 60;
  }

  const building = buildArchitecture(scene, mats);
  const rackBundle = buildRacks(scene, mats, store.sim);
  const interiors = buildInteriors(scene, mats);
  const agents = createAgents(store.sim.minutes);
  for (const agent of agents) scene.add(agent.person.root);

  const lighting = createLighting(scene);
  const controls = createControls(camera, canvas);
  const interaction = attachInteraction({
    dom: canvas,
    camera,
    scene,
    controls,
    agents,
    rackBundle,
    rooms: building,
  });

  const world = { sim: store.sim, agents, rackBundle, controls, interaction, renderer };
  world.applyQuality = () => {
    const high = store.quality === 'high';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 1.75 : 1));
    renderer.shadowMap.enabled = high;
    if (mats.glass) {
      mats.glass.transmission = high ? 0.15 : 0;
      mats.glass.opacity = 0.22;
      mats.glass.transparent = true;
      mats.glass.depthWrite = false;
    }
  };
  const refresh = bindUI(world);

  const shot = params.get('shot');
  if (shot === 'compute') controls.jump(-6.2, 1.35, 1.5, 11, 0.92, 0.55);
  else if (shot === 'noc') controls.jump(7.4, 1.45, 6.2, 9, 0.95, 0.35);
  else if (shot === 'research') controls.jump(9.2, 1.15, -1.8, 4.6, 1.12, -1.05);
  else if (shot === 'power') controls.jump(-1, 1.3, -9.0, 4.2, 1.1, 0.94);
  else if (shot === 'people') {
    store.sim.minutes = 8.5 * 60;
    store.paused = true;
    const maya = agents.find((agent) => agent.spec.id === 'maya');
    controls.jump(maya.x, 1.2, maya.z, 1.7, 1.22, 1.05);
  } else if (shot === 'rack') controls.jump(-5.77, 1.55, 2.35, 4.2, 1.05, 2.15);
  else if (shot === 'night') controls.jump(0, 1.2, -0.7, 32, 0.78, 2.35);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let last = performance.now();
  let uiAcc = 0;
  let ready = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!store.paused) {
      store.sim.minutes = (store.sim.minutes + (dt * store.clockRate) / 60) % 1440;
    }
    stepSimulation(store.sim, dt);
    updateAgents(agents, building.doors, dt, store.sim.minutes, store.paused);
    updateRacks(rackBundle, store.sim, store, now / 1000, dt);
    for (const screen of interiors.screens) screen.update(store.sim, now / 1000);
    updateLighting(scene, lighting, mats, store, dt);
    controls.tick(dt);
    updateAudio(camera, agents, building.doors, dt);
    renderer.render(scene, camera);
    uiAcc += dt;
    if (uiAcc > 0.25) {
      uiAcc = 0;
      refresh();
    }
    if (!ready) {
      ready = true;
      document.documentElement.dataset.ready = '1';
      refresh();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__floor = { store, scene, camera, renderer, agents, rackBundle };
} catch (error) {
  fail(error);
  console.error(error);
}

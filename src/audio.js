import * as THREE from 'three';
import { roomAt } from './data.js';
import { store } from './store.js';

let ctx;
let master;
let rooms = {};
let started = false;
const keyTimers = new Map();
const steps = new Map();
const _fwd = new THREE.Vector3();

function noiseBuffer(audio, seconds) {
  const count = Math.floor(audio.sampleRate * seconds);
  const buffer = audio.createBuffer(1, count, audio.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < count; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + white * 0.02) / 1.02;
    data[i] = last * 3.2;
  }
  return buffer;
}

function loop(audio, buffer, type, freq, gainValue, x, y, z) {
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = audio.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const gain = audio.createGain();
  gain.gain.value = gainValue;
  const panner = audio.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 3.5;
  panner.maxDistance = 36;
  panner.rolloffFactor = 0.85;
  panner.positionX.value = x;
  panner.positionY.value = y;
  panner.positionZ.value = z;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(panner);
  panner.connect(master);
  source.start();
  gain.__base = gainValue;
  return gain;
}

export function enableAudio() {
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 2.2;
    master.connect(comp);
    comp.connect(ctx.destination);
    const buffer = noiseBuffer(ctx, 2);
    rooms = {
      compute: loop(ctx, buffer, 'lowpass', 420, 0.2, -5, 1.5, 2),
      computeAir: loop(ctx, buffer, 'bandpass', 900, 0.045, -6, 2, 1.4),
      noc: loop(ctx, buffer, 'lowpass', 700, 0.03, 7.5, 1.4, 5.5),
      research: loop(ctx, buffer, 'lowpass', 650, 0.028, 7.5, 1.3, -1.5),
      power: loop(ctx, buffer, 'lowpass', 170, 0.18, 0, 1.2, -8.2),
      powerFan: loop(ctx, buffer, 'bandpass', 240, 0.05, -4, 1.5, -9),
    };
  }
  started = true;
  store.soundOn = true;
  ctx.resume();
}

export function disableAudio() {
  store.soundOn = false;
}

function burst(x, y, z, freq, dur, vol, type = 'bandpass') {
  if (!started || !store.soundOn || !ctx) return;
  const frames = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol * store.volume;
  const panner = ctx.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'inverse';
  panner.refDistance = 2;
  panner.positionX.value = x;
  panner.positionY.value = y;
  panner.positionZ.value = z;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(panner);
  panner.connect(master);
  source.start();
}

export function updateAudio(camera, agents, doors, dt) {
  if (!started || !ctx) return;
  master.gain.setTargetAtTime(store.soundOn ? store.volume : 0, ctx.currentTime, 0.08);
  const listener = ctx.listener;
  listener.positionX.value = camera.position.x;
  listener.positionY.value = camera.position.y;
  listener.positionZ.value = camera.position.z;
  camera.getWorldDirection(_fwd);
  if (listener.forwardX) {
    listener.forwardX.value = _fwd.x;
    listener.forwardY.value = _fwd.y;
    listener.forwardZ.value = _fwd.z;
    listener.upX.value = 0;
    listener.upY.value = 1;
    listener.upZ.value = 0;
  }
  for (const [name, node] of Object.entries(rooms)) {
    const room = name.startsWith('compute') ? 'compute' : name.startsWith('power') ? 'power' : name;
    node.gain.value = node.__base * (store.roomAudio[room] ?? 1);
  }
  for (const agent of agents) {
    if (agent.mode === 'walk') {
      const acc = (steps.get(agent) || 0) + agent.spec.speed * dt;
      if (acc > 0.72) {
        steps.set(agent, 0);
        const room = roomAt(agent.x, agent.z);
        burst(agent.x, 0.05, agent.z, room === 'power' ? 170 : 300, 0.045, 0.05, 'lowpass');
      } else steps.set(agent, acc);
    } else if (agent.anim === 'type') {
      const t = (keyTimers.get(agent) || 0) - dt;
      if (t <= 0) {
        keyTimers.set(agent, 0.08 + Math.random() * 0.2);
        burst(agent.x, 1.05, agent.z, 1600 + Math.random() * 1400, 0.025, 0.03);
      } else keyTimers.set(agent, t);
    }
  }
  for (const door of doors) {
    if (door.justOpened) burst(door.x, 1.1, door.z, 220, 0.1, 0.045, 'lowpass');
  }
}

import { RACKS } from './data.js';

const KEYS = [0, 6, 8, 10, 12, 14, 16, 18, 21, 24];
const DEMAND = [0.74, 0.7, 0.84, 0.96, 0.9, 1.02, 0.98, 0.88, 0.8, 0.74];

export function demandAt(minutes) {
  const h = ((minutes / 60) % 24 + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && h > KEYS[i + 1]) i++;
  const span = KEYS[i + 1] - KEYS[i];
  const t = span === 0 ? 0 : (h - KEYS[i]) / span;
  const smooth = t * t * (3 - 2 * t);
  return DEMAND[i] + (DEMAND[i + 1] - DEMAND[i]) * smooth;
}

function rackState(def) {
  return {
    id: def.id,
    cluster: def.cluster,
    model: def.model,
    base: def.base,
    phase: def.phase,
    hero: def.hero,
    util: def.base,
    temp: 48,
    power: 6,
    vram: 0.5,
    tokens: 0,
    rps: 0,
    maint: false,
    online: true,
    doorHeld: false,
  };
}

export function createSimulation() {
  return {
    minutes: 8 * 60,
    racks: RACKS.map(rackState),
    queue: 4,
    latency: 28,
    loss: 0.004,
    netGbps: 40,
    history: { util: [], power: [], tokens: [], rps: [], latency: [] },
    _histAcc: 0,
    plant: {
      supplySet: 18,
      supplyC: 18.2,
      returnC: 27,
      pumpRpm: 1420,
      flowLpm: 310,
      pressureBar: 2.3,
      upsLoad: 0.45,
      upsBattery: 0.98,
      upsRuntimeMin: 18,
      upsTest: 0,
      itKw: 0,
      facilityKw: 0,
      coolingKw: 0,
      pue: 1.25,
      avgUtil: 0.5,
      tokens: 0,
      rps: 0,
      activeReq: 0,
      roomTemp: { compute: 22, noc: 23, research: 23.2, power: 26 },
      packetLoss: 0.004,
      netGbps: 40,
    },
  };
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }

export function stepSimulation(sim, dt) {
  const demand = demandAt(sim.minutes);
  let it = 0;
  let utilSum = 0;
  let tokens = 0;
  let rps = 0;
  const serving = new Set(['LLM Inference Cluster', 'Model Serving Cluster', 'Embedding Workloads']);

  for (const rack of sim.racks) {
    const wander = Math.sin(sim.minutes * 0.017 + rack.phase) * 0.035;
    const burst = Math.sin(sim.minutes * 0.004 + rack.phase * 2) > 0.92 ? 0.06 : 0;
    let target = rack.base * demand + wander + burst;
    if (rack.maint) target = 0.06;
    target = clamp(target, 0.05, 0.98);
    const follow = 1 - Math.exp(-dt * 0.65);
    rack.util = lerp(rack.util, target, follow);
    rack.vram = clamp(0.28 + rack.util * 0.62 + Math.sin(rack.phase) * 0.02, 0.2, 0.97);
    const serves = serving.has(rack.cluster);
    rack.tokens = serves ? rack.util * (rack.cluster === 'Embedding Workloads' ? 4200 : 8600) : rack.util * 280;
    rack.rps = serves ? rack.util * (rack.cluster === 'Embedding Workloads' ? 90 : 46) : rack.util * 4;
    rack.power = (1.8 + rack.util * 12.2) * (rack.maint ? 0.42 : 1);
    it += rack.power;
    utilSum += rack.util;
    tokens += rack.tokens;
    rps += rack.rps;
  }

  const avg = utilSum / sim.racks.length;
  const capacity = Math.max(20, rps);
  const arrival = demand * 168;
  sim.queue = clamp(sim.queue + (arrival * 0.15 - capacity * 0.12) * dt * 0.35, 0.4, 36);
  const latTarget = 18 + sim.queue * 2.8 + Math.max(0, avg - 0.72) * 26;
  sim.latency = lerp(sim.latency, latTarget, 1 - Math.exp(-dt * 0.4));
  const lossTarget = 0.002 + Math.max(0, avg - 0.9) * 0.04 + sim.queue * 0.00015;
  sim.loss = lerp(sim.loss, lossTarget, 1 - Math.exp(-dt * 0.25));

  const p = sim.plant;
  const supplyTarget = p.supplySet + Math.max(0, it - 130) * 0.03;
  p.supplyC = lerp(p.supplyC, supplyTarget, 1 - Math.exp(-dt * 0.15));
  const coolingLoad = clamp(it / 140, 0.25, 1);
  p.pumpRpm = lerp(p.pumpRpm, 980 + coolingLoad * 820, 1 - Math.exp(-dt * 0.2));
  p.flowLpm = 180 + (p.pumpRpm - 900) * 0.28;
  p.pressureBar = 1.6 + coolingLoad * 1.15;
  const returnTarget = p.supplyC + 6.5 + it * 0.085;
  p.returnC = lerp(p.returnC, returnTarget, 1 - Math.exp(-dt * 0.12));
  const strain = clamp((p.returnC - p.supplyC - 10) / 12, 0, 1);

  for (const rack of sim.racks) {
    const eq = p.supplyC + 6 + rack.util * 48 + strain * 7;
    rack.temp = lerp(rack.temp, eq, 1 - Math.exp(-dt * 0.18));
    rack.online = !rack.maint;
  }

  p.itKw = it;
  p.coolingKw = it * (0.18 + strain * 0.08) + 3.5;
  p.facilityKw = p.itKw + p.coolingKw + 4.2;
  p.pue = p.itKw > 1 ? p.facilityKw / p.itKw : 1;
  p.upsLoad = clamp(p.facilityKw / 180, 0.08, 0.98);
  if (p.upsTest > 0) {
    p.upsTest = Math.max(0, p.upsTest - dt);
    p.upsBattery = lerp(p.upsBattery, 0.9, 1 - Math.exp(-dt));
  } else {
    p.upsBattery = lerp(p.upsBattery, 0.985, 1 - Math.exp(-dt * 0.05));
  }
  p.upsRuntimeMin = (1.05 - p.upsLoad) * 28 * p.upsBattery;
  p.avgUtil = avg;
  p.tokens = tokens;
  p.rps = rps;
  p.activeReq = rps * (sim.latency / 1000) * 3.2 + sim.queue;
  p.packetLoss = sim.loss;
  p.netGbps = 12 + rps * 0.18 + avg * 22;
  p.roomTemp.compute = 20.5 + (p.returnC - 24) * 0.18;
  p.roomTemp.noc = 22.6 + Math.sin(sim.minutes * 0.01) * 0.15;
  p.roomTemp.research = 23.1;
  p.roomTemp.power = 24 + coolingLoad * 4.5;

  sim._histAcc += dt;
  if (sim._histAcc > 8) {
    sim._histAcc = 0;
    const push = (k, v) => {
      sim.history[k].push(v);
      if (sim.history[k].length > 48) sim.history[k].shift();
    };
    push('util', avg);
    push('power', p.facilityKw);
    push('tokens', tokens);
    push('rps', rps);
    push('latency', sim.latency);
  }
}

export function clockLabel(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const min = Math.floor(m % 60);
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function statusOf(rack) {
  if (rack.maint) return 'MAINTENANCE';
  if (rack.temp > 82) return 'THERMAL WATCH';
  return 'ONLINE';
}

export function coolingOf(rack) {
  if (rack.temp > 82) return 'ELEVATED';
  if (rack.temp > 74) return 'WARM';
  return 'NORMAL';
}

export function networkOf(sim) {
  if (sim.loss > 0.02) return 'DEGRADED';
  return 'HEALTHY';
}

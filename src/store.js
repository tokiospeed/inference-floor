import { createSimulation } from './simulation.js';

export const store = {
  sim: createSimulation(),
  selection: null,
  viz: 'gpu',
  dayMode: 'auto',
  dayMix: 0.7,
  soundOn: false,
  volume: 0.72,
  paused: false,
  quality: 'high',
  roomAudio: { compute: 1, noc: 1, research: 1, power: 1 },
  roomLights: { compute: 1, noc: 1, research: 1, power: 1 },
  cluster: 'all',
  /** Sim-seconds advanced per real second. One facility hour is 30 real seconds. */
  clockRate: 120,
};

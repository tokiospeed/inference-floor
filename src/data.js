/** Meters. Y up. Character and rack fronts face local -Z. */

export const LAYOUT = {
  xW: -13, xM: 2.2, xE: 13,
  zS: -11, zP: -5.4, zR: 1.6, zN: 9.6,
  wallT: 0.22, wallH: 3.85, doorH: 2.28,
};

export const AISLE = {
  z: 1.45,
  northZ: 2.82,
  southZ: 0.08,
  xs: [-8.35, -7.49, -6.63, -5.77, -4.91, -4.05],
  rackW: 0.78,
  rackD: 1.18,
  rackH: 2.08,
};

const NORTH = [
  ['LLM Inference Cluster', 'Harbor-34B-Instruct', 0.86],
  ['LLM Inference Cluster', 'Harbor-34B-Instruct', 0.78],
  ['Model Serving Cluster', 'Harbor-34B-Instruct', 0.91],
  ['Model Serving Cluster', 'Harbor-34B-Instruct', 0.88],
  ['Embedding Workloads', 'Harbor-Embed-v2', 0.52],
  ['Embedding Workloads', 'Harbor-Embed-v2', 0.47],
];
const SOUTH = [
  ['GPU Compute Cluster', 'Mixed batch', 0.74],
  ['GPU Compute Cluster', 'Mixed batch', 0.69],
  ['Model Evaluation Cluster', 'Harbor-34B-Eval', 0.64],
  ['Model Evaluation Cluster', 'Harbor-34B-Eval', 0.58],
  ['Staging', 'Harbor-34B-Canary', 0.36],
  ['Staging', 'Harbor-34B-Canary', 0.28],
];

function row(prefix, z, rot, table) {
  return AISLE.xs.map((x, i) => {
    const [cluster, model, base] = table[i];
    const id = `${prefix}-${String(i + 1).padStart(2, '0')}`;
    return { id, cluster, model, base, phase: i * 1.7 + (prefix === 'B' ? 0.4 : 0), x, z, rot, hero: id === 'A-04', row: prefix };
  });
}

export const RACKS = [
  ...row('A', AISLE.northZ, 0, NORTH),
  ...row('B', AISLE.southZ, Math.PI, SOUTH),
];

export const DOORS = [
  { id: 'cp', axis: 'x', x0: -7.45, x1: -5.75, z: -5.4, double: true },
  { id: 'rp', axis: 'x', x0: 6.85, x1: 8.15, z: -5.4 },
  { id: 'cr', axis: 'z', z0: -0.95, z1: 0.35, x: 2.2 },
  { id: 'cn', axis: 'z', z0: 5.25, z1: 6.55, x: 2.2 },
  { id: 'rn', axis: 'x', x0: 5.5, x1: 6.9, z: 1.6 },
];

export function doorCenter(door) {
  if (door.axis === 'x') return { x: (door.x0 + door.x1) / 2, z: door.z };
  return { x: door.x, z: (door.z0 + door.z1) / 2 };
}

export const WAYPOINTS = [
  ['p_w', -11.2, -8.15],
  ['p_cdu', -9.5, -8.15, { face: [0, -1] }],
  ['p_cdu2', -7.2, -8.15, { face: [0, -1] }],
  ['p_cross', -6.6, -8.15],
  ['p_pump', -4.8, -8.15, { face: [0, -1] }],
  ['p_hx', -2.2, -8.15, { face: [0, -1] }],
  ['p_ahu', 2.6, -8.15, { face: [0, 1] }],
  ['p_ups', 5.3, -8.15, { face: [0, 1] }],
  ['p_cross_r', 7.5, -8.15],
  ['p_sw', 9.7, -8.15, { face: [0, 1] }],
  ['p_batt', 11.3, -8.15, { face: [0, 1] }],
  ['p_to_c', -6.6, -6.3],
  ['p_to_r', 7.5, -6.3],
  ['c_from_p', -6.6, -4.45],
  ['c_south', -6.6, -2.15],
  ['c_east_s', -1.15, -2.15],
  ['c_from_r', 1.05, -0.3],
  ['c_west', -10.5, -1.15],
  ['c_aisle_w', -9.2, 1.45],
  ['c_a1', -8.35, 1.45, { face: [0, 1] }],
  ['c_a4', -5.77, 1.45, { face: [0, 1] }],
  ['c_a6', -4.05, 1.45, { face: [0, -1] }],
  ['c_aisle_e', -3.15, 1.45],
  ['c_vest', -1.25, 1.45],
  ['c_meet_a', 0.2, 0.55, { face: [0, 1] }],
  ['c_meet_b', 0.2, 2.4, { face: [0, -1] }],
  ['c_meet_c', 1.05, 1.45, { face: [-1, 0] }],
  ['c_north', -1.25, 5.15],
  ['c_from_n', 1.05, 5.9],
  ['r_from_c', 3.35, -0.3],
  ['r_hub', 6.1, -0.45],
  ['r_desk', 10.0, -3.15, { face: [1, 0], seat: true }],
  ['r_desk2', 10.0, -0.85, { face: [1, 0], seat: true }],
  ['r_desk3', 10.0, 0.9, { face: [1, 0], seat: true }],
  ['r_board', 4.55, -3.9, { face: [0, -1] }],
  ['r_break', 3.85, 0.35],
  ['r_break2', 5.35, 0.9],
  ['r_break3', 4.35, 1.15],
  ['r_from_n', 6.2, 0.7],
  ['r_from_p', 7.5, -4.5],
  ['n_from_c', 3.4, 5.9],
  ['n_from_r', 6.2, 2.5],
  ['n_west', 4.15, 4.2],
  ['n_ops', 9.35, 4.25, { face: [0, 1], seat: true }],
  ['n_ops2', 6.35, 4.25, { face: [0, 1], seat: true }],
  ['n_wall', 7.9, 8.05, { face: [0, 1] }],
];

export const LINKS = [
  ['p_w', 'p_cdu'], ['p_cdu', 'p_cdu2'], ['p_cdu2', 'p_cross'], ['p_cross', 'p_pump'],
  ['p_pump', 'p_hx'], ['p_hx', 'p_ahu'], ['p_ahu', 'p_ups'], ['p_ups', 'p_cross_r'],
  ['p_cross_r', 'p_sw'], ['p_sw', 'p_batt'], ['p_cross', 'p_to_c'], ['p_cross_r', 'p_to_r'],
  ['p_to_c', 'c_from_p'], ['c_from_p', 'c_south'], ['c_south', 'c_west'], ['c_west', 'c_aisle_w'],
  ['c_aisle_w', 'c_a1'], ['c_a1', 'c_a4'], ['c_a4', 'c_a6'], ['c_a6', 'c_aisle_e'],
  ['c_aisle_e', 'c_vest'], ['c_south', 'c_east_s'], ['c_east_s', 'c_from_r'], ['c_east_s', 'c_vest'],
  ['c_vest', 'c_meet_a'], ['c_vest', 'c_meet_b'], ['c_vest', 'c_meet_c'], ['c_vest', 'c_north'],
  ['c_north', 'c_from_n'], ['c_from_r', 'r_from_c'], ['r_from_c', 'r_hub'],
  ['r_hub', 'r_desk'], ['r_hub', 'r_desk2'], ['r_hub', 'r_desk3'], ['r_hub', 'r_board'],
  ['r_hub', 'r_break'], ['r_hub', 'r_break2'], ['r_hub', 'r_break3'],
  ['r_hub', 'r_from_n'], ['r_hub', 'r_from_p'], ['r_from_p', 'p_to_r'],
  ['c_from_n', 'n_from_c'], ['n_from_c', 'n_west'], ['n_west', 'n_ops'], ['n_west', 'n_ops2'],
  ['n_west', 'n_wall'], ['n_from_c', 'n_from_r'], ['r_from_n', 'n_from_r'],
];

export const ROUTINES = {
  maya: [
    { from: 0, to: 8, nodes: ['n_ops'], anim: 'watch' },
    { from: 8, to: 9.5, nodes: ['c_a1', 'c_a4', 'c_a6', 'c_aisle_w'], anim: 'inspect' },
    { from: 9.5, to: 11, nodes: ['n_ops', 'n_wall'], anim: 'type' },
    { from: 11, to: 12, nodes: ['c_a4', 'c_aisle_e'], anim: 'inspect' },
    { from: 12, to: 13, nodes: ['r_break'], anim: 'talk' },
    { from: 13, to: 15, nodes: ['c_a6', 'c_a1', 'n_ops2'], anim: 'inspect' },
    { from: 15, to: 16, nodes: ['c_meet_a'], anim: 'talk' },
    { from: 16, to: 17.5, nodes: ['n_wall', 'c_a4'], anim: 'inspect' },
    { from: 17.5, to: 19, nodes: ['p_ups', 'c_aisle_e'], anim: 'inspect' },
    { from: 19, to: 24, nodes: ['n_ops'], anim: 'watch' },
  ],
  adrian: [
    { from: 0, to: 8, nodes: ['r_desk'], anim: 'watch' },
    { from: 8, to: 10, nodes: ['r_desk'], anim: 'type' },
    { from: 10, to: 11.5, nodes: ['r_board', 'r_desk2'], anim: 'inspect' },
    { from: 11.5, to: 12, nodes: ['n_wall'], anim: 'talk' },
    { from: 12, to: 13, nodes: ['r_break2'], anim: 'talk' },
    { from: 13, to: 15, nodes: ['r_desk3', 'r_desk'], anim: 'type' },
    { from: 15, to: 16, nodes: ['c_meet_b'], anim: 'talk' },
    { from: 16, to: 17.5, nodes: ['r_board', 'r_desk2'], anim: 'inspect' },
    { from: 17.5, to: 19, nodes: ['r_desk'], anim: 'type' },
    { from: 19, to: 24, nodes: ['r_desk'], anim: 'watch' },
  ],
  samira: [
    { from: 0, to: 8, nodes: ['p_ups', 'p_cdu'], anim: 'gauge' },
    { from: 8, to: 10, nodes: ['p_cdu', 'p_pump', 'p_hx'], anim: 'gauge' },
    { from: 10, to: 12, nodes: ['p_ahu', 'p_sw', 'p_ups'], anim: 'inspect' },
    { from: 12, to: 13, nodes: ['r_break3'], anim: 'talk' },
    { from: 13, to: 15, nodes: ['p_pump', 'p_cdu2', 'p_hx'], anim: 'gauge' },
    { from: 15, to: 16, nodes: ['c_meet_c'], anim: 'talk' },
    { from: 16, to: 18, nodes: ['p_sw', 'p_batt', 'p_ahu'], anim: 'gauge' },
    { from: 18, to: 24, nodes: ['p_ups', 'p_cdu'], anim: 'gauge' },
  ],
};

export const PEOPLE = [
  {
    id: 'maya', name: 'Maya Chen', role: 'AI Infrastructure Engineer', routine: 'maya',
    speed: 1.32, height: 1.68, shoulders: 0.195, skin: '#c48962', hair: '#1a1412',
    hairStyle: 'ponytail', shirt: '#3e4c59', pants: '#2a2e33', shoes: '#1a1c1e',
    sleeves: 'short', collar: 'polo', gait: 1.15,
  },
  {
    id: 'adrian', name: 'Adrian Cole', role: 'Machine Learning Researcher', routine: 'adrian',
    speed: 1.12, height: 1.84, shoulders: 0.205, skin: '#e0b394', hair: '#3a2a22',
    hairStyle: 'curly', shirt: '#6d5948', pants: '#44483f', shoes: '#2c3338',
    sleeves: 'long', collar: 'crew', glasses: true, gait: 0.82,
  },
  {
    id: 'samira', name: 'Samira Okonkwo', role: 'Data Center Facilities Technician', routine: 'samira',
    speed: 1.22, height: 1.74, shoulders: 0.23, skin: '#7a4b32', hair: '#14110f',
    hairStyle: 'bun', shirt: '#3a4660', pants: '#2e332f', shoes: '#3a2a1c',
    sleeves: 'rolled', collar: 'work', gait: 0.95,
  },
];

export function roomAt(x, z) {
  const { xM, zP, zR } = LAYOUT;
  if (z < zP) return 'power';
  if (x < xM) return 'compute';
  if (z < zR) return 'research';
  return 'noc';
}

export const ROOM_META = {
  compute: { name: 'AI Compute Hall', blurb: 'Cold-aisle GPU pod for inference, serving, evaluation, and embeddings.' },
  noc: { name: 'Network Operations Center', blurb: 'Cluster, inference, network, and facility monitoring.' },
  research: { name: 'AI Research Laboratory', blurb: 'Model development, evaluation, and benchmark review.' },
  power: { name: 'Power and Cooling Plant', blurb: 'UPS, switchgear, coolant distribution, and heat rejection.' },
};

export function rackBoxes() {
  const hw = AISLE.rackW / 2;
  const hd = AISLE.rackD / 2;
  return RACKS.map((r) => ({ id: r.id, x: r.x, z: r.z, hw, hd }));
}

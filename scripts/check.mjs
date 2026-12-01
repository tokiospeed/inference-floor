/**
 * Spatial and simulation checks. Run from the project root: node scripts/check.mjs
 * Facing oracle uses the nose marker, which the yaw helper does not read.
 */
import * as THREE from 'three';
import { PEOPLE, RACKS, ROUTINES, rackBoxes } from '../src/data.js';
import { NODES, findPath, reachableFrom, segmentHitsBox, yawToward } from '../src/nav.js';
import { createSimulation, stepSimulation } from '../src/simulation.js';
import { createPerson, tickPerson } from '../src/characters.js';
import { createAgents, updateAgents } from '../src/agents.js';

let failed = 0;
function assert(cond, msg) {
  if (cond) console.log(`ok  ${msg}`);
  else {
    failed += 1;
    console.error(`FAIL ${msg}`);
  }
}

function nearly(a, b, eps = 1e-4) {
  return Math.abs(a - b) < eps;
}

const cases = [
  [0, -1, 0],
  [0, 1, Math.PI],
  [1, 0, -Math.PI / 2],
  [-1, 0, Math.PI / 2],
];
for (const [dx, dz, yaw] of cases) {
  const got = yawToward(dx, dz);
  const delta = Math.atan2(Math.sin(got - yaw), Math.cos(got - yaw));
  assert(Math.abs(delta) < 1e-6, `yawToward(${dx}, ${dz}) = ${got.toFixed(3)}`);
  const obj = new THREE.Object3D();
  obj.rotation.y = got;
  const front = new THREE.Vector3(0, 0, -1).applyQuaternion(obj.quaternion);
  const travel = new THREE.Vector3(dx, 0, dz).normalize();
  assert(front.dot(travel) > 0.999, `parent -Z matches travel (${dx}, ${dz}) dot=${front.dot(travel).toFixed(3)}`);
}

function noseFront(person) {
  person.root.updateMatrixWorld(true);
  const nose = new THREE.Vector3();
  const head = new THREE.Vector3();
  person.nose.getWorldPosition(nose);
  person.head.getWorldPosition(head);
  return nose.sub(head).setY(0).normalize();
}

for (const spec of PEOPLE) {
  const person = createPerson(spec);
  for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    person.root.rotation.y = yawToward(dx, dz);
    const front = noseFront(person);
    const travel = new THREE.Vector3(dx, 0, dz).normalize();
    assert(front.dot(travel) > 0.9, `${spec.id} nose faces travel (${dx}, ${dz}) dot=${front.dot(travel).toFixed(3)}`);
  }
}

function soleGap(person) {
  person.root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  box.expandByObject(person.bones.legs.L.shoe);
  box.expandByObject(person.bones.legs.R.shoe);
  return box.min.y;
}

function soleAxis(person) {
  const shoe = person.bones.legs.L.shoe;
  shoe.updateWorldMatrix(true, false);
  const up = new THREE.Vector3(0, 0, 1).transformDirection(shoe.matrixWorld);
  return Math.abs(up.y);
}

const maya = createPerson(PEOPLE[0]);
for (let i = 0; i < 40; i++) tickPerson(maya, 0.08, 'idle', false, false);
const standY = soleGap(maya);
assert(standY > -0.06 && standY < 0.08, `standing sole y=${standY.toFixed(3)}`);
assert(soleAxis(maya) > 0.85, `standing sole faces up axis=${soleAxis(maya).toFixed(3)}`);

for (let i = 0; i < 50; i++) tickPerson(maya, 0.08, 'type', false, false);
assert(nearly(maya.bones.legs.L.thigh.rotation.x, Math.PI / 2, 0.15), `sit thigh ${maya.bones.legs.L.thigh.rotation.x.toFixed(2)}`);
assert(nearly(maya.bones.legs.L.knee.rotation.x, -Math.PI / 2, 0.15), `sit shin ${maya.bones.legs.L.knee.rotation.x.toFixed(2)}`);
const sitY = soleGap(maya);
assert(sitY > -0.08 && sitY < 0.12, `seated sole y=${sitY.toFixed(3)}`);
assert(soleAxis(maya) > 0.75, `seated sole faces up axis=${soleAxis(maya).toFixed(3)}`);

assert(RACKS.length >= 8 && RACKS.length <= 12, `rack count ${RACKS.length}`);
const reachable = reachableFrom('p_w');
assert(reachable.size === Object.keys(NODES).length, `graph connected ${reachable.size}/${Object.keys(NODES).length}`);

for (const [who, blocks] of Object.entries(ROUTINES)) {
  let cursor = 0;
  for (const block of blocks) {
    assert(nearly(block.from, cursor, 0.01), `${who} routine continues at ${block.from}`);
    cursor = block.to;
    for (const id of block.nodes) {
      assert(NODES[id], `${who} node ${id} exists`);
      assert(findPath('p_w', id), `${who} can reach ${id}`);
    }
  }
  assert(nearly(cursor, 24, 0.01), `${who} routine covers 24h`);
}

const boxes = rackBoxes();
let clipped = 0;
for (const node of Object.values(NODES)) {
  for (const nextId of node.links) {
    if (nextId < node.id) continue;
    const next = NODES[nextId];
    for (const box of boxes) {
      if (segmentHitsBox(node.x, node.z, next.x, next.z, box, 0.22)) {
        clipped += 1;
        console.error(`FAIL path ${node.id}->${nextId} clips ${box.id}`);
      }
    }
  }
}
assert(clipped === 0, 'walk links clear the racks');

const agents = createAgents(8 * 60);
const mayaAgent = agents.find((agent) => agent.spec.id === 'maya');
const adrian = agents.find((agent) => agent.spec.id === 'adrian');
const samira = agents.find((agent) => agent.spec.id === 'samira');
assert(mayaAgent.nodeId === 'c_a1' && mayaAgent.anim === 'inspect', `maya starts inspecting at ${mayaAgent.nodeId}/${mayaAgent.anim}`);
assert(adrian.nodeId === 'r_desk' && adrian.anim === 'type', `adrian starts typing at ${adrian.nodeId}/${adrian.anim}`);
assert(samira.anim === 'gauge', `samira starts on gauges (${samira.anim} @ ${samira.nodeId})`);

const doors = [{ id: 'test', x: mayaAgent.x, z: mayaAgent.z, angle: 0, target: 0, hinge: new THREE.Group(), hinge2: null }];
const x0 = mayaAgent.x;
const z0 = mayaAgent.z;
let inside = false;
let doorPeak = 0;
for (let i = 0; i < 160; i++) {
  updateAgents(agents, doors, 0.1, 12 * 60, false);
  doorPeak = Math.max(doorPeak, doors[0].angle);
  for (const agent of agents) {
    for (const box of boxes) {
      if (Math.abs(agent.x - box.x) < box.hw - 0.05 && Math.abs(agent.z - box.z) < box.hd - 0.05) inside = true;
    }
  }
}
const moved = Math.hypot(mayaAgent.x - x0, mayaAgent.z - z0);
assert(moved > 1.5, `maya leaves the rack at lunch, moved ${moved.toFixed(2)} m`);
assert(!inside, 'agents stay outside rack volumes');
assert(doorPeak > 0.5, `door opens while an agent passes (${doorPeak.toFixed(2)})`);

const walkFront = noseFront(mayaAgent.person);
const travel = new THREE.Vector3(mayaAgent.x - x0, 0, mayaAgent.z - z0).normalize();
if (moved > 1.5) {
  assert(walkFront.dot(travel) > 0.5, `maya nose follows the walk dot=${walkFront.dot(travel).toFixed(2)}`);
}

const sim = createSimulation();
for (let i = 0; i < 40; i++) stepSimulation(sim, 0.5);
const hot = sim.racks.find((rack) => rack.id === 'A-04');
const cool = sim.racks.find((rack) => rack.id === 'B-06');
assert(hot.power > cool.power + 2, `A-04 power ${hot.power.toFixed(2)} > B-06 ${cool.power.toFixed(2)}`);
assert(hot.temp > cool.temp + 4, `A-04 temp ${hot.temp.toFixed(1)} > B-06 ${cool.temp.toFixed(1)}`);
const expected = 1.8 + hot.util * 12.2;
assert(Math.abs(hot.power - expected) < 0.05, `A-04 power tracks util (${hot.power.toFixed(2)} vs ${expected.toFixed(2)})`);

const before = hot.temp;
hot.maint = true;
for (let i = 0; i < 30; i++) stepSimulation(sim, 0.5);
assert(hot.power < 4, `maintenance drops A-04 power to ${hot.power.toFixed(2)}`);
assert(hot.temp < before, `maintenance lets A-04 cool ${before.toFixed(1)} -> ${hot.temp.toFixed(1)}`);

sim.minutes = 22 * 60;
hot.maint = false;
for (let i = 0; i < 20; i++) stepSimulation(sim, 0.5);
assert(hot.util > 0.4 && hot.power > 6, `night shift still serving util=${hot.util.toFixed(2)} power=${hot.power.toFixed(1)}`);
assert(sim.plant.itKw > 40, `plant IT load stays up at night (${sim.plant.itKw.toFixed(1)} kW)`);
assert(sim.plant.coolingKw > 5 && sim.plant.pumpRpm > 1000, `cooling follows the load (${sim.plant.coolingKw.toFixed(1)} kW, ${sim.plant.pumpRpm.toFixed(0)} rpm)`);

if (failed) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log('all checks passed');

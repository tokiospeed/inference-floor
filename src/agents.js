import { PEOPLE, ROUTINES } from './data.js';
import { NODES, findPath, yawToward, dampAngle } from './nav.js';
import { createPerson, tickPerson } from './characters.js';

function hourOf(minutes) {
  return ((minutes / 60) % 24 + 24) % 24;
}

function blockFor(routine, minutes) {
  const h = hourOf(minutes);
  return routine.find((block) => h >= block.from && h < block.to) || routine[0];
}

function arrive(agent, node) {
  agent.mode = 'act';
  agent.dwell = 0;
  agent.path = [];
  const seated = node.seat;
  if (seated && (agent.blockAnim === 'inspect' || agent.blockAnim === 'gauge' || agent.blockAnim === 'talk')) {
    agent.anim = 'watch';
  } else {
    agent.anim = agent.blockAnim;
  }
  if (node.face) agent.yaw = yawToward(node.face[0], node.face[1]);
}

function go(agent, id) {
  if (agent.nodeId === id) {
    arrive(agent, NODES[id]);
    return;
  }
  const path = findPath(agent.nodeId, id);
  if (!path) return;
  agent.path = path.slice(1);
  agent.mode = agent.path.length ? 'walk' : 'act';
  agent.anim = agent.blockAnim;
  if (!agent.path.length) arrive(agent, NODES[id]);
}

export function createAgents(minutes) {
  return PEOPLE.map((spec) => {
    const person = createPerson(spec);
    const block = blockFor(ROUTINES[spec.routine], minutes);
    const node = NODES[block.nodes[0]];
    const agent = {
      spec,
      person,
      x: node.x,
      z: node.z,
      yaw: node.face ? yawToward(node.face[0], node.face[1]) : 0,
      nodeId: node.id,
      path: [],
      mode: 'act',
      anim: 'idle',
      blockAnim: block.anim,
      blockKey: `${block.from}:${block.anim}`,
      dwell: 0,
      look: null,
      selected: false,
    };
    arrive(agent, node);
    agent.blockKey = `${block.from}:${block.anim}`;
    person.root.position.set(agent.x, 0, agent.z);
    person.root.rotation.y = agent.yaw;
    return agent;
  });
}

function nearestTalk(agent, agents) {
  let best = null;
  let bestD = 2.5;
  for (const other of agents) {
    if (other === agent || other.mode === 'walk') continue;
    const d = Math.hypot(other.x - agent.x, other.z - agent.z);
    if (d < bestD) {
      bestD = d;
      best = other;
    }
  }
  return best;
}

function advance(agent, agents, dt, minutes) {
  const routine = ROUTINES[agent.spec.routine];
  const block = blockFor(routine, minutes);
  const key = `${block.from}:${block.anim}`;
  if (agent.blockKey !== key) {
    agent.blockKey = key;
    agent.blockAnim = block.anim;
    agent.dwell = 0;
    go(agent, block.nodes[Math.floor(Math.random() * block.nodes.length)]);
  }
  if (agent.mode === 'walk' && agent.path.length) {
    const node = NODES[agent.path[0]];
    const dx = node.x - agent.x;
    const dz = node.z - agent.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.07) {
      agent.x = node.x;
      agent.z = node.z;
      agent.nodeId = node.id;
      agent.path.shift();
      if (!agent.path.length) arrive(agent, node);
    } else {
      const step = Math.min(dist, agent.spec.speed * dt);
      agent.x += (dx / dist) * step;
      agent.z += (dz / dist) * step;
      agent.yaw = dampAngle(agent.yaw, yawToward(dx, dz), 8, dt);
    }
    return;
  }
  agent.dwell += dt;
  const node = NODES[agent.nodeId];
  let face = node?.face;
  if (agent.anim === 'talk') {
    const other = nearestTalk(agent, agents);
    if (other) face = [other.x - agent.x, other.z - agent.z];
  }
  if (face && Math.hypot(face[0], face[1]) > 0.001) {
    agent.yaw = dampAngle(agent.yaw, yawToward(face[0], face[1]), 6, dt);
  }
  if (agent.dwell > 12 && block.nodes.length > 1) {
    const options = block.nodes.filter((id) => id !== agent.nodeId);
    go(agent, options[Math.floor(Math.random() * options.length)]);
  }
}

function separate(agents) {
  for (let i = 0; i < agents.length; i++) {
    for (let j = i + 1; j < agents.length; j++) {
      const a = agents[i];
      const b = agents[j];
      let dx = a.x - b.x;
      let dz = a.z - b.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.0001 && d < 0.62) {
        const push = (0.62 - d) * 0.5;
        dx /= d;
        dz /= d;
        if (a.mode === 'walk' || a.mode === 'act') { a.x += dx * push; a.z += dz * push; }
        if (b.mode === 'walk' || b.mode === 'act') { b.x -= dx * push; b.z -= dz * push; }
      }
    }
  }
}

export function updateAgents(agents, doors, dt, minutes, paused) {
  if (!paused) {
    for (const agent of agents) advance(agent, agents, dt, minutes);
    separate(agents);
  }
  for (const door of doors) {
    let near = false;
    for (const agent of agents) {
      if ((agent.x - door.x) ** 2 + (agent.z - door.z) ** 2 < 2.1) near = true;
    }
    const prev = door.angle;
    door.target = near ? 1 : 0;
    door.angle += (door.target - door.angle) * (1 - Math.exp(-dt * 6));
    if (door.hinge) door.hinge.rotation.y = door.angle * 1.25;
    if (door.hinge2) door.hinge2.rotation.y = -door.angle * 1.25;
    door.justOpened = prev < 0.2 && door.angle >= 0.2;
  }
  for (const agent of agents) {
    agent.person.root.position.set(agent.x, 0, agent.z);
    agent.person.root.rotation.y = agent.yaw;
    agent.person.selected = agent.selected;
    tickPerson(agent.person, dt, agent.mode === 'walk' ? 'idle' : agent.anim, agent.mode === 'walk', agent.selected);
  }
}

export function activityText(agent) {
  const verbs = {
    inspect: 'Inspecting equipment',
    type: 'Working at a workstation',
    watch: 'Monitoring the floor',
    talk: 'In discussion',
    gauge: 'Checking gauges',
    idle: 'On station',
  };
  if (agent.mode === 'walk' && agent.path.length) {
    const dest = agent.path[agent.path.length - 1];
    return `Walking toward ${dest.replaceAll('_', ' ')}`;
  }
  return verbs[agent.anim] || 'On station';
}

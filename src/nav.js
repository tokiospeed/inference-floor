import { LINKS, WAYPOINTS } from './data.js';

/** Local forward is -Z. yawToward(1, 0) faces +X; yawToward(0, -1) faces -Z. */
export function yawToward(dx, dz) {
  return Math.atan2(-dx, -dz);
}

export function dampAngle(current, target, lambda, dt) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return current + d * (1 - Math.exp(-lambda * dt));
}

export const NODES = {};
for (const entry of WAYPOINTS) {
  const [id, x, z, extra] = entry;
  NODES[id] = {
    id, x, z,
    face: extra?.face ?? null,
    seat: !!extra?.seat,
    links: [],
  };
}
for (const [a, b] of LINKS) {
  if (!NODES[a] || !NODES[b]) throw new Error(`Bad link ${a}-${b}`);
  NODES[a].links.push(b);
  NODES[b].links.push(a);
}

export function findPath(fromId, toId) {
  if (!NODES[fromId] || !NODES[toId]) return null;
  if (fromId === toId) return [fromId];
  const prev = new Map([[fromId, null]]);
  const queue = [fromId];
  while (queue.length) {
    const id = queue.shift();
    for (const next of NODES[id].links) {
      if (prev.has(next)) continue;
      prev.set(next, id);
      if (next === toId) {
        const path = [toId];
        let cursor = toId;
        while (prev.get(cursor)) {
          cursor = prev.get(cursor);
          path.push(cursor);
        }
        path.reverse();
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

export function reachableFrom(startId) {
  const seen = new Set([startId]);
  const queue = [startId];
  while (queue.length) {
    const id = queue.shift();
    for (const next of NODES[id].links) {
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return seen;
}

export function segmentHitsBox(ax, az, bx, bz, box, pad) {
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = ax + (bx - ax) * t;
    const z = az + (bz - az) * t;
    if (Math.abs(x - box.x) < box.hw + pad && Math.abs(z - box.z) < box.hd + pad) return true;
  }
  return false;
}

import * as THREE from 'three';
import { store } from './store.js';
import { ROOM_META } from './data.js';

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function pickFrom(object) {
  let cursor = object;
  while (cursor) {
    if (cursor.userData?.pick) return cursor.userData.pick;
    cursor = cursor.parent;
  }
  return null;
}

export function attachInteraction({ dom, camera, scene, controls, agents, rackBundle, rooms }) {
  function setSelection(pick) {
    store.selection = pick ? { ...pick } : null;
    for (const agent of agents) agent.selected = store.selection?.type === 'person' && store.selection.id === agent.spec.id;
    for (const [id, line] of Object.entries(rooms.outlines)) line.visible = store.selection?.type === 'room' && store.selection.id === id;
  }

  function focusSelection(pick) {
    if (!pick) return;
    if (pick.type === 'room') {
      const centers = {
        compute: [-5.4, 1.3, 2.2, 16, 0.72],
        noc: [7.6, 1.4, 5.6, 11, 0.85],
        research: [7.6, 1.3, -1.8, 11, 0.85],
        power: [0, 1.3, -8.2, 16, 0.8],
      };
      const c = centers[pick.id];
      controls.focus(c[0], c[1], c[2], c[3], c[4]);
    } else if (pick.type === 'rack') {
      const rack = rackBundle.racks.find((item) => item.def.id === pick.id);
      if (!rack) return;
      controls.focus(rack.def.x, 1.3, rack.def.z, 7.5, 0.95, rack.def.rot === 0 ? Math.PI * 0.92 : -0.2);
    } else if (pick.type === 'person') {
      const agent = agents.find((item) => item.spec.id === pick.id);
      if (!agent) return;
      controls.focus(agent.x, 1.25, agent.z, 5.2, 1.02);
    } else if (pick.type === 'cdu' || pick.type === 'ups') {
      let found = null;
      scene.traverse((obj) => {
        if (obj.userData?.pick?.id === pick.id) found = obj;
      });
      if (found) controls.focus(found.position.x, 1.5, found.position.z, 8, 0.95);
    }
  }

  dom.addEventListener('pointermove', (event) => {
    const rect = dom.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(scene.children, true);
    const hit = hits.find((item) => pickFrom(item.object));
    dom.style.cursor = hit ? 'pointer' : 'grab';
  });

  dom.addEventListener('pointerup', (event) => {
    if (controls.consumedClick() || event.button !== 0) return;
    const rect = dom.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(scene.children, true);
    const hit = hits.find((item) => pickFrom(item.object));
    if (!hit) {
      setSelection(null);
      return;
    }
    const pick = pickFrom(hit.object);
    setSelection(pick);
    focusSelection(pick);
  });

  return {
    selectRoom(id) {
      setSelection({ type: 'room', id, name: ROOM_META[id].name });
      focusSelection({ type: 'room', id });
    },
    clear() { setSelection(null); },
  };
}

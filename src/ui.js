import { store } from './store.js';
import { ROOM_META, roomAt } from './data.js';
import { clockLabel, statusOf, coolingOf, networkOf } from './simulation.js';
import { activityText } from './agents.js';
import { enableAudio, disableAudio } from './audio.js';

let lastKey = '';
let built = null;

function rackById(world, id) {
  return world.rackBundle.racks.find((rack) => rack.def.id === id);
}

function selectionKey(sel) {
  return sel ? `${sel.type}:${sel.id}` : '';
}

function panelHTML(world) {
  const sel = store.selection;
  if (!sel) return '';
  if (sel.type === 'room') {
    const meta = ROOM_META[sel.id];
    const people = world.agents.filter((agent) => roomAt(agent.x, agent.z) === sel.id);
    const who = people.map((agent) => `<li><b>${agent.spec.name}</b> · ${activityText(agent)}</li>`).join('') || '<li>No staff in this room</li>';
    const temp = world.sim.plant.roomTemp[sel.id];
    return `
      <p class="kicker">${meta.name}</p>
      <p class="lead">${meta.blurb}</p>
      <p class="metric"><span>Room</span><b>${temp.toFixed(1)} °C</b></p>
      <p class="metric"><span>Lights</span><b>${Math.round(store.roomLights[sel.id] * 100)}%</b></p>
      <div class="row">
        <button data-act="light" data-val="1">Lights on</button>
        <button data-act="light" data-val="0.35">Dim</button>
      </div>
      <p class="kicker">On the floor</p>
      <ul>${who}</ul>`;
  }
  if (sel.type === 'rack') {
    const rack = rackById(world, sel.id);
    if (!rack) return '';
    const s = rack.sim;
    return `
      <p class="kicker">${s.id}</p>
      <p class="lead">${s.cluster}</p>
      <p class="metric"><span>Status</span><b>${statusOf(s)}</b></p>
      <p class="metric"><span>GPU utilization</span><b>${Math.round(s.util * 100)}%</b></p>
      <p class="metric"><span>GPU temperature</span><b>${s.temp.toFixed(1)} °C</b></p>
      <p class="metric"><span>Power draw</span><b>${s.power.toFixed(1)} kW</b></p>
      <p class="metric"><span>VRAM</span><b>${Math.round(s.vram * 100)}%</b></p>
      <p class="metric"><span>Tokens / s</span><b>${Math.round(s.tokens).toLocaleString('en-US')}</b></p>
      <p class="metric"><span>Active workload</span><b>${s.model}</b></p>
      <p class="metric"><span>Network</span><b>${networkOf(world.sim)}</b></p>
      <p class="metric"><span>Cooling</span><b>${coolingOf(s)}</b></p>
      <div class="row">
        <button data-act="maint">${s.maint ? 'Return to service' : 'Maintenance mode'}</button>
        <button data-act="door">${s.doorHeld ? 'Close door' : 'Open service door'}</button>
      </div>
      <p class="fine">Simulated facility metrics. Not connected to physical GPUs.</p>`;
  }
  if (sel.type === 'person') {
    const agent = world.agents.find((item) => item.spec.id === sel.id);
    if (!agent) return '';
    const hour = ((world.sim.minutes / 60) % 24 + 24) % 24;
    return `
      <p class="kicker">${agent.spec.name}</p>
      <p class="lead">${agent.spec.role}</p>
      <p class="metric"><span>Location</span><b>${ROOM_META[roomAt(agent.x, agent.z)].name}</b></p>
      <p class="metric"><span>Activity</span><b>${activityText(agent)}</b></p>
      <p class="metric"><span>Status</span><b>${hour >= 8 && hour < 19 ? 'On shift' : 'Night coverage'}</b></p>
      <p class="metric"><span>Destination</span><b>${agent.mode === 'walk' && agent.path.length ? agent.path[agent.path.length - 1] : 'At station'}</b></p>`;
  }
  if (sel.type === 'cdu') {
    const p = world.sim.plant;
    return `
      <p class="kicker">${sel.id}</p>
      <p class="lead">Coolant distribution</p>
      <p class="metric"><span>Supply</span><b>${p.supplyC.toFixed(1)} °C</b></p>
      <p class="metric"><span>Return</span><b>${p.returnC.toFixed(1)} °C</b></p>
      <p class="metric"><span>Pump</span><b>${p.pumpRpm.toFixed(0)} rpm</b></p>
      <p class="metric"><span>Flow</span><b>${p.flowLpm.toFixed(0)} L/min</b></p>
      <p class="metric"><span>Pressure</span><b>${p.pressureBar.toFixed(2)} bar</b></p>
      <div class="row">
        <button data-act="supply" data-val="-1">Supply −</button>
        <button data-act="supply" data-val="1">Supply +</button>
      </div>
      <p class="fine">Setpoint changes the regulated coolant supply. Rack temperatures follow.</p>`;
  }
  if (sel.type === 'ups') {
    const p = world.sim.plant;
    return `
      <p class="kicker">${sel.id}</p>
      <p class="lead">${p.upsTest > 0 ? 'Self-test running' : 'UPS normal'}</p>
      <p class="metric"><span>Load</span><b>${Math.round(p.upsLoad * 100)}%</b></p>
      <p class="metric"><span>Battery</span><b>${Math.round(p.upsBattery * 100)}%</b></p>
      <p class="metric"><span>Runtime</span><b>${p.upsRuntimeMin.toFixed(0)} min</b></p>
      <p class="metric"><span>Facility</span><b>${p.facilityKw.toFixed(1)} kW</b></p>
      <div class="row"><button data-act="upstest">Run self-test</button></div>`;
  }
  return '';
}

export function bindUI(world) {
  const clock = document.getElementById('clock-read');
  const pause = document.getElementById('pause');
  const panel = document.getElementById('panel');
  const soundBtn = document.getElementById('sound-btn');
  const pop = document.getElementById('sound-pop');

  pause.addEventListener('click', () => {
    store.paused = !store.paused;
    pause.classList.toggle('on', store.paused);
  });
  document.getElementById('day-seg').addEventListener('click', (event) => {
    const mode = event.target.dataset.day;
    if (!mode) return;
    store.dayMode = mode;
    for (const button of event.currentTarget.querySelectorAll('button')) {
      button.classList.toggle('on', button.dataset.day === mode);
    }
  });
  soundBtn.addEventListener('click', () => {
    if (!store.soundOn) enableAudio();
    else disableAudio();
    soundBtn.textContent = store.soundOn ? 'Sound on' : 'Sound off';
    pop.hidden = !store.soundOn;
  });
  document.getElementById('vol').addEventListener('input', (event) => {
    store.volume = Number(event.target.value);
  });
  pop.addEventListener('input', (event) => {
    const room = event.target.dataset.room;
    if (room) store.roomAudio[room] = Number(event.target.value);
  });
  document.getElementById('cam-reset').addEventListener('click', () => world.controls.reset());
  document.getElementById('quality-btn').addEventListener('click', (event) => {
    store.quality = store.quality === 'high' ? 'smooth' : 'high';
    event.target.textContent = store.quality === 'high' ? 'High' : 'Smooth';
    world.applyQuality();
  });
  document.getElementById('rooms').addEventListener('click', (event) => {
    const id = event.target.dataset.room;
    if (id) world.interaction.selectRoom(id);
  });
  document.getElementById('viz-seg').addEventListener('click', (event) => {
    const viz = event.target.dataset.viz;
    if (!viz) return;
    store.viz = viz;
    for (const button of event.currentTarget.querySelectorAll('button')) {
      button.classList.toggle('on', button.dataset.viz === viz);
    }
  });
  document.getElementById('cluster').addEventListener('change', (event) => {
    store.cluster = event.target.value;
  });
  panel.addEventListener('click', (event) => {
    const act = event.target.dataset.act;
    if (!act || !store.selection) return;
    const sel = store.selection;
    if (act === 'maint' && sel.type === 'rack') {
      const rack = rackById(world, sel.id);
      rack.sim.maint = !rack.sim.maint;
    } else if (act === 'door' && sel.type === 'rack') {
      const rack = rackById(world, sel.id);
      rack.sim.doorHeld = !rack.sim.doorHeld;
    } else if (act === 'light' && sel.type === 'room') {
      store.roomLights[sel.id] = Number(event.target.dataset.val);
    } else if (act === 'supply') {
      world.sim.plant.supplySet = Math.max(15, Math.min(24, world.sim.plant.supplySet + Number(event.target.dataset.val)));
    } else if (act === 'upstest') {
      world.sim.plant.upsTest = 4;
    }
    lastKey = '';
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') world.interaction.clear();
    if (event.key === 'r' || event.key === 'R') world.controls.reset();
    if (event.code === 'Space') {
      event.preventDefault();
      store.paused = !store.paused;
      pause.classList.toggle('on', store.paused);
    }
  });

  return function refresh() {
    clock.textContent = clockLabel(world.sim.minutes);
    pause.textContent = store.paused ? 'Resume' : 'Pause';
    const p = world.sim.plant;
    document.getElementById('st-mode').textContent = p.upsTest > 0 ? 'UPS SELF-TEST' : 'OPERATIONAL';
    document.getElementById('st-it').textContent = `IT ${p.itKw.toFixed(0)} kW`;
    document.getElementById('st-tok').textContent = `${Math.round(p.tokens).toLocaleString('en-US')} tok/s`;
    document.getElementById('st-pue').textContent = `PUE ${p.pue.toFixed(2)}`;
    document.getElementById('st-temp').textContent = `Hall ${p.roomTemp.compute.toFixed(1)} °C`;
    const key = selectionKey(store.selection) + (store.selection?.type === 'rack' ? rackById(world, store.selection.id)?.sim.maint : '');
    const html = panelHTML(world);
    if (html !== built || key !== lastKey) {
      panel.innerHTML = html;
      panel.classList.toggle('open', !!html);
      built = html;
      lastKey = key;
    } else if (html) {
      panel.innerHTML = html;
      built = html;
    }
  };
}

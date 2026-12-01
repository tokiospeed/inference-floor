import * as THREE from 'three';

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function bg(ctx, w, h) {
  ctx.fillStyle = '#12171e';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#182028';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = '#8eb4c8';
  ctx.fillRect(0, 58, w, 2);
}

function title(ctx, text, sub) {
  ctx.fillStyle = '#e6edf4';
  ctx.font = '600 30px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, 24, 38);
  if (sub) {
    ctx.fillStyle = '#8b97a6';
    ctx.font = '500 16px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(sub, ctx.canvas.width - 24, 36);
    ctx.textAlign = 'left';
  }
}

function bar(ctx, x, y, w, h, t, color) {
  ctx.fillStyle = '#24303c';
  rr(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  rr(ctx, x, y, Math.max(4, w * Math.max(0, Math.min(1, t))), h, 4);
  ctx.fill();
}

function spark(ctx, x, y, w, h, data, color) {
  ctx.fillStyle = '#1a222c';
  ctx.fillRect(x, y, w, h);
  if (!data || data.length < 2) return;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  ctx.beginPath();
  data.forEach((v, i) => {
    const px = x + (i / (data.length - 1)) * w;
    const py = y + h - ((v - min) / span) * (h - 8) - 4;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function stat(ctx, x, y, label, value, unit) {
  ctx.fillStyle = '#8b97a6';
  ctx.font = '500 15px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y);
  ctx.fillStyle = '#e7eef5';
  ctx.font = '600 28px ui-monospace, monospace';
  ctx.fillText(value, x, y + 34);
  if (unit) {
    ctx.fillStyle = '#8b97a6';
    ctx.font = '500 16px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(unit, x + ctx.measureText(value).width + 8, y + 34);
  }
}

export function createDisplay(widthPx, heightPx, worldW, worldH, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), mat);
  mesh.userData.live = true;
  let last = -10;
  return {
    mesh,
    update(sim, t, force) {
      if (!force && t - last < 0.45) return;
      last = t;
      draw(ctx, canvas.width, canvas.height, sim);
      tex.needsUpdate = true;
    },
  };
}

export function drawGpu(ctx, w, h, sim) {
  bg(ctx, w, h);
  const p = sim.plant;
  title(ctx, 'GPU INFRASTRUCTURE', 'POD A / B');
  const rows = [
    ['Utilization', p.avgUtil, `${Math.round(p.avgUtil * 100)}%`, '#7dcea0'],
    ['VRAM allocation', 0.34 + p.avgUtil * 0.55, `${Math.round((0.34 + p.avgUtil * 0.55) * 100)}%`, '#8eb4d4'],
    ['Mean accelerator', Math.min(1, (sim.racks.reduce((s, r) => s + r.temp, 0) / sim.racks.length) / 90),
      `${(sim.racks.reduce((s, r) => s + r.temp, 0) / sim.racks.length).toFixed(1)} °C`, '#e0b15a'],
    ['IT load', Math.min(1, p.itKw / 160), `${p.itKw.toFixed(1)} kW`, '#d7dee8'],
  ];
  rows.forEach((row, i) => {
    const y = 90 + i * 78;
    ctx.fillStyle = '#c5d0dc';
    ctx.font = '500 18px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(row[0], 28, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e7eef5';
    ctx.fillText(row[2], w - 28, y);
    ctx.textAlign = 'left';
    bar(ctx, 28, y + 14, w - 56, 16, row[1], row[3]);
  });
  spark(ctx, 28, h - 110, w - 56, 80, sim.history.util, '#7dcea0');
}

export function drawLlm(ctx, w, h, sim) {
  bg(ctx, w, h);
  const p = sim.plant;
  title(ctx, 'LLM INFERENCE', 'HARBOR-34B');
  const cells = [
    ['Active requests', p.activeReq.toFixed(0)],
    ['Requests / s', p.rps.toFixed(1)],
    ['Tokens / s', Math.round(p.tokens).toLocaleString('en-US')],
    ['Avg latency', `${sim.latency.toFixed(0)} ms`],
    ['Queue depth', sim.queue.toFixed(1)],
    ['Models ready', `${sim.racks.filter((r) => !r.maint).length}/12`],
  ];
  cells.forEach((c, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 28 + col * ((w - 40) / 3);
    const y = 100 + row * 150;
    ctx.fillStyle = '#1a222c';
    rr(ctx, x, y, (w - 70) / 3, 120, 8);
    ctx.fill();
    stat(ctx, x + 16, y + 36, c[0], c[1]);
  });
  spark(ctx, 28, h - 100, w - 56, 70, sim.history.rps, '#8eb4d4');
}

export function drawNet(ctx, w, h, sim) {
  bg(ctx, w, h);
  const p = sim.plant;
  title(ctx, 'NETWORK', p.packetLoss < 0.02 ? 'HEALTHY' : 'DEGRADED');
  stat(ctx, 28, 100, 'Fabric throughput', p.netGbps.toFixed(1), 'Gbps');
  stat(ctx, w / 2, 100, 'Packet loss', (p.packetLoss * 100).toFixed(3), '%');
  const links = ['csw-a', 'csw-b', 'tor-a1', 'tor-b3', 'border-1', 'oob-1'];
  links.forEach((name, i) => {
    const y = 210 + i * 48;
    ctx.fillStyle = '#c5d0dc';
    ctx.font = '500 18px ui-monospace, monospace';
    ctx.fillText(name.toUpperCase(), 28, y);
    const up = name !== 'oob-1' || sim.loss < 0.05;
    ctx.fillStyle = up ? '#7dcea0' : '#e0b15a';
    ctx.textAlign = 'right';
    ctx.fillText(up ? 'UP' : 'FLAP', w - 40, y);
    ctx.textAlign = 'left';
    bar(ctx, 220, y - 16, w - 340, 12, up ? 0.7 + (i % 3) * 0.08 : 0.2, up ? '#3d6d88' : '#e0b15a');
  });
}

export function drawFacility(ctx, w, h, sim) {
  bg(ctx, w, h);
  const p = sim.plant;
  title(ctx, 'FACILITY', `PUE ${p.pue.toFixed(2)}`);
  const cells = [
    ['Compute hall', `${p.roomTemp.compute.toFixed(1)} °C`],
    ['NOC', `${p.roomTemp.noc.toFixed(1)} °C`],
    ['Research', `${p.roomTemp.research.toFixed(1)} °C`],
    ['Plant', `${p.roomTemp.power.toFixed(1)} °C`],
    ['Supply', `${p.supplyC.toFixed(1)} °C`],
    ['Return', `${p.returnC.toFixed(1)} °C`],
    ['UPS load', `${Math.round(p.upsLoad * 100)}%`],
    ['UPS battery', `${Math.round(p.upsBattery * 100)}%`],
  ];
  cells.forEach((c, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    stat(ctx, 24 + col * (w / 4), 110 + row * 120, c[0], c[1]);
  });
  ctx.fillStyle = '#8b97a6';
  ctx.font = '500 16px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('Cooling and electrical values follow IT load. Servers stay online through the night.', 24, h - 36);
}

export function drawCode(ctx, w, h) {
  ctx.fillStyle = '#1c2128';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2a313c';
  ctx.fillRect(0, 0, w, 42);
  ctx.fillStyle = '#c5d0dc';
  ctx.font = '500 16px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('eval_batch.py', 16, 27);
  const lines = [
    ['def ', 'eval_batch', '(model, batch, temps=(0.2, 0.7)):'],
    ['    rows = []'],
    ['    for ', 'temp', ' in temps:'],
    ['        pred = model.generate(batch.prompt, temperature=temp)'],
    ['        rows.append({'],
    ['            "temp": temp,'],
    ['            "score": judge(pred, batch.target),'],
    ['        })'],
    ['    return ', 'rows'],
  ];
  lines.forEach((parts, i) => {
    let x = 54;
    const y = 78 + i * 32;
    ctx.fillStyle = '#5d6b7a';
    ctx.font = '500 18px ui-monospace, monospace';
    ctx.fillText(String(i + 1), 16, y);
    parts.forEach((part, pi) => {
      const kw = pi % 2 === 0;
      ctx.fillStyle = kw ? '#9fb4c8' : '#d5ddd4';
      ctx.fillText(part, x, y);
      x += ctx.measureText(part).width;
    });
  });
  ctx.fillStyle = '#8b97a6';
  ctx.font = '500 16px ui-monospace, monospace';
  ctx.fillText('harbor-34b  step 48112   loss 1.472', 16, h - 28);
}

export function drawEval(ctx, w, h, sim) {
  bg(ctx, w, h);
  title(ctx, 'EVAL  ·  HARBOR', 'step 48,112');
  const rows = [
    ['MMLU', 0.714, '71.4'],
    ['GSM8K', 0.781, '78.1'],
    ['HumanEval', 0.62, '62.0'],
    ['IFEval', 0.66, '66.0'],
  ];
  rows.forEach((r, i) => {
    const y = 100 + i * 78;
    ctx.fillStyle = '#c5d0dc';
    ctx.font = '600 20px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(r[0], 28, y);
    ctx.textAlign = 'right';
    ctx.fillText(r[2], w - 28, y);
    ctx.textAlign = 'left';
    bar(ctx, 28, y + 14, w - 56, 18, r[1], '#8eb4d4');
  });
  ctx.fillStyle = '#8b97a6';
  ctx.font = '500 16px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText(`Queue ${sim.queue.toFixed(1)}   latency ${sim.latency.toFixed(0)} ms`, 28, h - 28);
}

export function drawPrompt(ctx, w, h) {
  ctx.fillStyle = '#f4f1ea';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2c3138';
  ctx.font = '600 22px ui-sans-serif, system-ui, sans-serif';
  ctx.fillText('Prompt compare', 24, 40);
  ctx.font = '500 18px ui-sans-serif, system-ui, sans-serif';
  const blocks = [
    ['Prompt', 'Explain cold-aisle containment in one sentence.'],
    ['Harbor-34B', 'Cold air is supplied in a shared front aisle so intakes stay cool and hot exhaust leaves at the rear.'],
    ['Harbor-8B', 'It keeps the cold air in the front of the racks.'],
  ];
  blocks.forEach((b, i) => {
    const y = 70 + i * 150;
    ctx.fillStyle = '#e7e1d4';
    rr(ctx, 20, y, w - 40, 130, 8);
    ctx.fill();
    ctx.fillStyle = '#6a6258';
    ctx.font = '600 16px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(b[0], 36, y + 32);
    ctx.fillStyle = '#24282e';
    ctx.font = '500 20px ui-sans-serif, system-ui, sans-serif';
    wrap(ctx, b[1], 36, y + 64, w - 72, 26);
  });
}

function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawBoard(ctx, w, h) {
  ctx.fillStyle = '#f7f5f0';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#2a4a68';
  ctx.lineWidth = 4;
  ctx.font = '600 36px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#1d3a52';
  ctx.textAlign = 'center';
  const boxes = [
    [80, 80, 200, 90, 'Tokens'],
    [340, 80, 240, 90, 'Embed + RoPE'],
    [640, 80, 280, 90, 'N × Transformer'],
    [400, 280, 240, 90, 'LM Head'],
    [400, 460, 240, 90, 'Logits'],
  ];
  for (const b of boxes) {
    ctx.strokeRect(b[0], b[1], b[2], b[3]);
    ctx.fillText(b[4], b[0] + b[2] / 2, b[1] + 56);
  }
  ctx.beginPath();
  ctx.moveTo(280, 125); ctx.lineTo(340, 125);
  ctx.moveTo(580, 125); ctx.lineTo(640, 125);
  ctx.moveTo(780, 170); ctx.lineTo(780, 230); ctx.lineTo(520, 230); ctx.lineTo(520, 280);
  ctx.moveTo(520, 370); ctx.lineTo(520, 460);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '500 28px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#6e3030';
  ctx.fillText('RMSNorm · GQA · SwiGLU', 80, 620);
  ctx.fillStyle = '#1d3a52';
  ctx.fillText('eval @ step 48k    loss 1.472', 80, 680);
  ctx.font = '500 24px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#3d4a3a';
  ctx.fillText('34B vs 8B  —  judge delta +0.18', 80, 740);
}

export function drawHmi(ctx, w, h, sim) {
  ctx.fillStyle = '#1a211c';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#243028';
  ctx.fillRect(0, 0, w, 64);
  ctx.fillStyle = '#d5e2d4';
  ctx.font = '600 28px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PLANT HMI', 24, 42);
  const p = sim.plant;
  const testing = p.upsTest > 0;
  ctx.textAlign = 'right';
  ctx.fillStyle = testing ? '#e0b15a' : '#7dcea0';
  ctx.fillText(testing ? 'UPS SELF-TEST' : 'NORMAL', w - 24, 42);
  const cells = [
    ['UPS LOAD', `${Math.round(p.upsLoad * 100)}%`],
    ['BATTERY', `${Math.round(p.upsBattery * 100)}%`],
    ['RUNTIME', `${p.upsRuntimeMin.toFixed(0)} min`],
    ['SUPPLY', `${p.supplyC.toFixed(1)} °C`],
    ['RETURN', `${p.returnC.toFixed(1)} °C`],
    ['PUMP', `${p.pumpRpm.toFixed(0)} rpm`],
    ['FLOW', `${p.flowLpm.toFixed(0)} L/min`],
    ['PRESSURE', `${p.pressureBar.toFixed(2)} bar`],
  ];
  cells.forEach((c, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 24 + col * (w / 4);
    const y = 120 + row * 200;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8eaa92';
    ctx.font = '600 16px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(c[0], x, y);
    ctx.fillStyle = '#e7f2e4';
    ctx.font = '600 40px ui-monospace, monospace';
    ctx.fillText(c[1], x, y + 54);
  });
}

export function drawRack(ctx, w, h, rack) {
  ctx.fillStyle = '#12171e';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#d7dee6';
  ctx.font = '700 28px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(rack.id, 10, 32);
  ctx.font = '600 18px ui-monospace, monospace';
  ctx.fillStyle = rack.maint ? '#e0b15a' : '#7dcea0';
  ctx.fillText(rack.maint ? 'MAINT' : 'ONLINE', 150, 30);
  ctx.fillStyle = '#c5d0dc';
  ctx.font = '500 20px ui-monospace, monospace';
  ctx.fillText(`GPU ${Math.round(rack.util * 100)}%   ${rack.temp.toFixed(0)}C`, 10, 68);
  ctx.fillText(`${rack.power.toFixed(1)} kW`, 10, 98);
}

export function drawSensor(ctx, w, h, celsius, label) {
  ctx.fillStyle = '#e8e4dc';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#24303a';
  ctx.font = '700 28px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${celsius.toFixed(1)}°C`, w / 2, h / 2 - 6);
  ctx.font = '600 14px ui-sans-serif, system-ui, sans-serif';
  ctx.fillStyle = '#5c676f';
  ctx.fillText(label, w / 2, h / 2 + 22);
}

export function drawClock(ctx, w, h, label) {
  ctx.fillStyle = '#14181e';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#c5ccd2';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.fillStyle = '#e7eef5';
  ctx.font = '600 54px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h / 2);
}

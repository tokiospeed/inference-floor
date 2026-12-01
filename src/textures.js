import * as THREE from 'three';

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function noiseCanvas(size, painter) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  painter(ctx, size, rng(size * 17 + 3));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

export function perfAlpha() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#fff';
  for (let y = 6; y < 128; y += 10) {
    for (let x = 6; x < 128; x += 10) {
      ctx.beginPath();
      ctx.arc(x, y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

export function floorTexture(kind, worldW, worldH) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const rand = rng(kind.length * 99 + 11);
  if (kind === 'compute') {
    ctx.fillStyle = '#3e444b';
    ctx.fillRect(0, 0, 1024, 1024);
    const tile = 1024 / Math.max(8, worldW / 0.6);
    for (let y = 0; y < 1024; y += tile) {
      for (let x = 0; x < 1024; x += tile) {
        const n = 8 + rand() * 10;
        ctx.fillStyle = `rgb(${62 + n},${68 + n},${74 + n})`;
        ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
        if (rand() > 0.72) {
          ctx.fillStyle = 'rgba(180,190,200,0.18)';
          for (let dy = 4; dy < tile - 4; dy += 5) {
            for (let dx = 4; dx < tile - 4; dx += 5) ctx.fillRect(x + dx, y + dy, 1.4, 1.4);
          }
        }
      }
    }
  } else if (kind === 'power') {
    ctx.fillStyle = '#6e6a64';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 4000; i++) {
      const g = 90 + rand() * 30;
      ctx.fillStyle = `rgba(${g},${g - 4},${g - 8},0.25)`;
      ctx.fillRect(rand() * 1024, rand() * 1024, 2, 2);
    }
    ctx.strokeStyle = 'rgba(90,70,40,0.45)';
    ctx.lineWidth = 6;
    ctx.strokeRect(180, 80, 664, 864);
  } else if (kind === 'noc') {
    ctx.fillStyle = '#34383e';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.015 + rand() * 0.03})`;
      ctx.fillRect(rand() * 1024, rand() * 1024, 3, 3);
    }
  } else if (kind === 'site') {
    ctx.fillStyle = '#3c3e40';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 5000; i++) {
      const g = 50 + rand() * 24;
      ctx.fillStyle = `rgba(${g},${g},${g},0.35)`;
      ctx.fillRect(rand() * 1024, rand() * 1024, 2, 2);
    }
  } else {
    ctx.fillStyle = '#4a463f';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.02 + rand() * 0.03})`;
      ctx.fillRect(rand() * 1024, rand() * 1024, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

const labelCache = new Map();

export function labelMaterial(text, w = 256, h = 64, opt = {}) {
  if (typeof document === 'undefined') return new THREE.MeshBasicMaterial({ color: 0x22262c });
  const key = `${text}|${w}|${h}|${opt.bg || ''}|${opt.fg || ''}|${opt.size || ''}`;
  if (labelCache.has(key)) return labelCache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = opt.bg || '#1c2128';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.strokeRect(2, 2, w - 4, h - 4);
  ctx.fillStyle = opt.fg || '#e6e2da';
  ctx.font = `${opt.weight || 600} ${opt.size || Math.floor(h * 0.46)}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  labelCache.set(key, mat);
  return mat;
}

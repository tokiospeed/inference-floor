import * as THREE from 'three';

function std(color, roughness, metalness, env = 0.4, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    envMapIntensity: env,
    ...extra,
  });
}

export function createMaterials() {
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xc9d7e0,
    metalness: 0.04,
    roughness: 0.06,
    transmission: 0.15,
    thickness: 0.04,
    transparent: true,
    opacity: 0.22,
    envMapIntensity: 0.45,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  return {
    wall: std(0xd5d1c8, 0.88, 0.02, 0.25),
    trim: std(0xb7b2a8, 0.7, 0.08, 0.3),
    steel: std(0x5c646c, 0.42, 0.86, 0.55),
    steelDark: std(0x2a2e33, 0.4, 0.84, 0.5),
    graphite: std(0x2c3036, 0.46, 0.8, 0.48),
    chassis: std(0x14171a, 0.55, 0.42, 0.35),
    aluminum: new THREE.MeshPhysicalMaterial({
      color: 0xb7bec6, metalness: 0.92, roughness: 0.34, anisotropy: 0.55, envMapIntensity: 0.62,
    }),
    aluminumDark: std(0x8d959c, 0.38, 0.88, 0.5),
    concrete: std(0x8b867f, 0.94, 0.0, 0.15),
    tile: std(0x4a4f55, 0.72, 0.08, 0.25),
    carpet: std(0x3a3e44, 0.96, 0.0, 0.1),
    vinyl: std(0x4d4942, 0.84, 0.02, 0.15),
    asphalt: std(0x3a3c3e, 0.95, 0.0, 0.1),
    glass,
    glassSoft: new THREE.MeshPhysicalMaterial({
      color: 0xd5e2ea, metalness: 0, roughness: 0.08, transmission: 0.1,
      thickness: 0.01, transparent: true, opacity: 0.14, depthWrite: false,
      side: THREE.DoubleSide, envMapIntensity: 0.3,
    }),
    perf: null,
    rubber: std(0x1c1e20, 0.85, 0.05, 0.15),
    pcb: std(0x1d4a32, 0.55, 0.15, 0.3),
    heatsink: std(0xc5ccd2, 0.32, 0.9, 0.6),
    skin: {},
    cloth: {},
    hair: {},
    pipe: std(0xaeb6be, 0.32, 0.9, 0.6),
    supply: std(0x3d6d88, 0.45, 0.4, 0.35),
    returnBand: std(0x8a5c3c, 0.48, 0.35, 0.3),
    safety: std(0xb08a3e, 0.62, 0.15, 0.25),
    extinguisher: std(0x6e3030, 0.48, 0.25, 0.3),
    plant: std(0x3e5340, 0.8, 0.0, 0.2),
    ceramic: std(0xcfc8be, 0.55, 0.05, 0.25),
    screen: std(0x10141a, 0.35, 0.1, 0.2),
    lamp: std(0xf4f1ea, 0.4, 0.0, 0.2, { emissive: 0xf7f4ee, emissiveIntensity: 1.15 }),
    lampCool: std(0xe7eef8, 0.4, 0.0, 0.2, { emissive: 0xe7eef8, emissiveIntensity: 1.05 }),
    lampWarm: std(0xfff4e4, 0.42, 0.0, 0.2, { emissive: 0xfff1dc, emissiveIntensity: 0.9 }),
    lampPlant: std(0xf3f0e4, 0.45, 0.0, 0.15, { emissive: 0xf3f0e4, emissiveIntensity: 0.85 }),
    fiber: std(0xc6a15a, 0.4, 0.15, 0.3, { emissive: 0xc6a15a, emissiveIntensity: 0.12 }),
    copper: std(0xb9856a, 0.35, 0.85, 0.5),
    wood: std(0x6b5344, 0.7, 0.05, 0.2),
    paper: std(0xe7e2d6, 0.85, 0.0, 0.1),
    cup: std(0xd9d3c8, 0.4, 0.05, 0.25),
    darkGlass: std(0x1a1e24, 0.15, 0.4, 0.4),
    statusGreen: new THREE.MeshBasicMaterial({ color: 0x7dcea0 }),
    line: new THREE.LineBasicMaterial({ color: 0xd9d3c7 }),
  };
}

export function makeSkin(hex) {
  return new THREE.MeshPhysicalMaterial({
    color: hex, roughness: 0.55, metalness: 0, sheen: 0.25, sheenRoughness: 0.7,
    sheenColor: new THREE.Color(hex).offsetHSL(0, 0, 0.05), envMapIntensity: 0.25,
  });
}

export function makeCloth(hex, rough = 0.82) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0.02, envMapIntensity: 0.2 });
}

export function makeHair(hex) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: 0.62, metalness: 0.08, envMapIntensity: 0.3 });
}

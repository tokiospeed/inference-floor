import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

export function createControls(camera, dom) {
  const state = {
    target: new THREE.Vector3(0, 1.05, -0.7),
    theta: 2.35,
    phi: 0.78,
    radius: 34,
    goalTarget: new THREE.Vector3(0, 1.05, -0.7),
    goalTheta: 2.35,
    goalPhi: 0.78,
    goalRadius: 34,
    velTheta: 0,
    velPhi: 0,
    dragging: false,
    panning: false,
    moved: 0,
    lastX: 0,
    lastY: 0,
  };

  function apply() {
    const { target, theta, phi, radius } = state;
    const sinPhi = Math.sin(phi);
    camera.position.set(
      target.x + radius * sinPhi * Math.sin(theta),
      target.y + radius * Math.cos(phi),
      target.z + radius * sinPhi * Math.cos(theta),
    );
    if (camera.position.y < 0.45) camera.position.y = 0.45;
    camera.lookAt(target);
  }

  function focus(x, y, z, radius, phi, theta) {
    state.goalTarget.set(x, y, z);
    if (radius) state.goalRadius = radius;
    if (phi) state.goalPhi = phi;
    if (theta != null) state.goalTheta = theta;
  }

  function jump(x, y, z, radius, phi, theta) {
    focus(x, y, z, radius, phi, theta);
    state.target.copy(state.goalTarget);
    state.radius = state.goalRadius;
    state.phi = state.goalPhi;
    if (theta != null) state.theta = theta;
    apply();
  }

  function reset() {
    focus(0, 1.05, -0.7, 34, 0.78, 2.35);
  }

  dom.addEventListener('contextmenu', (event) => event.preventDefault());
  dom.addEventListener('pointerdown', (event) => {
    state.dragging = event.button === 0;
    state.panning = event.button === 2 || event.shiftKey;
    if (event.button === 0 && event.shiftKey) state.dragging = false;
    state.moved = 0;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    dom.setPointerCapture(event.pointerId);
  });
  dom.addEventListener('pointerup', () => {
    state.dragging = false;
    state.panning = false;
  });
  dom.addEventListener('pointermove', (event) => {
    const dx = event.clientX - state.lastX;
    const dy = event.clientY - state.lastY;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    state.moved += Math.abs(dx) + Math.abs(dy);
    if (state.panning) {
      const fwd = new THREE.Vector3();
      camera.getWorldDirection(fwd);
      fwd.y = 0;
      if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
      fwd.normalize();
      const right = new THREE.Vector3().crossVectors(fwd, UP).normalize();
      const scale = state.radius * 0.0016;
      state.target.addScaledVector(right, -dx * scale);
      state.target.addScaledVector(fwd, dy * scale);
      state.goalTarget.copy(state.target);
    } else if (state.dragging) {
      state.velTheta -= dx * 0.005;
      state.velPhi -= dy * 0.0035;
    }
  });
  dom.addEventListener('wheel', (event) => {
    event.preventDefault();
    const next = state.goalRadius * Math.exp(event.deltaY * 0.001);
    state.goalRadius = THREE.MathUtils.clamp(next, 3.2, 60);
  }, { passive: false });

  apply();

  return {
    state,
    apply,
    focus,
    jump,
    reset,
    tick(dt) {
      state.goalTheta += state.velTheta;
      state.goalPhi = THREE.MathUtils.clamp(state.goalPhi + state.velPhi, 0.42, 1.2);
      state.velTheta *= Math.exp(-dt * 6);
      state.velPhi *= Math.exp(-dt * 6);
      const k = 1 - Math.exp(-dt * 5);
      state.target.lerp(state.goalTarget, k);
      state.radius += (state.goalRadius - state.radius) * k;
      state.phi += (state.goalPhi - state.phi) * k;
      let dTheta = state.goalTheta - state.theta;
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;
      state.theta += dTheta * k;
      state.target.x = THREE.MathUtils.clamp(state.target.x, -20, 20);
      state.target.z = THREE.MathUtils.clamp(state.target.z, -16, 14);
      apply();
    },
    consumedClick() {
      return state.moved > 5;
    },
  };
}

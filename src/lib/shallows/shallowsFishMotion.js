/* Shallows: Fish paths and flocking update. Split out of createShallows.js (pure move). Reads shared state from ctx. */
import * as THREE from 'three';
import { bedHeight } from './shallowsMeshUtils.js';

export function buildFishMotion(ctx) {
  const { touchU, rockObstacles, waveEnvelopeU, timeU, fishCount, fishState, fishDummy, fish, fishShadows } = ctx;

const fishNow = new THREE.Vector3(), fishNext = new THREE.Vector3();
const fishDelta = new THREE.Vector3();
const fishCenter = new THREE.Vector3();
const fishAlign = new THREE.Vector3();
const fishSeparation = new THREE.Vector3();
let fishLastTime = -1;

function fishPath(state, t, out) {
  const q = t * (.10 + state.school * .018) + state.school * 2.1 + state.phase;
  const r = 2.1 + state.school * .38 + state.spread;
  out.set(
    Math.cos(q) * r + Math.sin(q) * state.trail + .15 * Math.sin(t * .21 + state.school),
    0,
    Math.sin(q) * r * .72 - Math.cos(q) * state.trail * .72 + .6
  );
  const age = t - touchU.value.z;
  const dx = out.x - touchU.value.x, dz = out.z - touchU.value.y, dist = Math.hypot(dx, dz);
  if (age >= 0 && age < 4 && dist < 3) {
    const flee = (1 - Math.exp(-age * 4)) * Math.exp(-age * .7) * (3 - dist) * .7;
    out.x += dx / Math.max(dist, .1) * flee;
    out.z += dz / Math.max(dist, .1) * flee;
  }
  for (let k = 0; k < rockObstacles.length; k++) {
    const stone = rockObstacles[k];
    const sx = out.x - stone.x, sz = out.z - stone.z;
    const d2 = sx * sx + sz * sz;
    if (d2 < stone.radius2) {
      const d = Math.sqrt(d2) || .001;
      out.x = stone.x + sx / d * stone.radius;
      out.z = stone.z + sz / d * stone.radius;
    }
  }
  // Fish ride higher during strong sets and settle a bit during lulls.
  const env = waveEnvelopeU.value;
  out.y = bedHeight(out.x, out.z) + .55 + .05 * Math.sin(q * 3 + state.phase) + env * 0.10;
  return out;
}

function fishPathDerivative(state, t, out) {
  const omega = .10 + state.school * .018;
  const q = t * omega + state.school * 2.1 + state.phase;
  const r = 2.1 + state.school * .38 + state.spread;
  out.set(
    -Math.sin(q) * omega * r + Math.cos(q) * omega * state.trail + .0315 * Math.cos(t * .21 + state.school),
    0,
    Math.cos(q) * omega * r * .72 - Math.sin(q) * omega * state.trail * .72
  );
  const age = t - touchU.value.z;
  if (age >= 0 && age < 4) {
    const pos = fishNow;
    const dx = pos.x - touchU.value.x, dz = pos.z - touchU.value.y;
    const dist = Math.hypot(dx, dz);
    if (dist < 3) {
      const steer = (1 - dist / 3) * Math.exp(-age * .7) * 1.4;
      out.x += dx / Math.max(dist, .1) * steer;
      out.z += dz / Math.max(dist, .1) * steer;
    }
  }
  return out;
}

function updateFish() {
  const dt = fishLastTime < 0 ? .016 : THREE.MathUtils.clamp(timeU.value - fishLastTime, .008, .04);
  fishLastTime = timeU.value;

  // First find each fish's authored anchor. Steering around these anchors
  // keeps the flock local to its original cove instead of drifting away.
  for (let i = 0; i < fishCount; i++) {
    const state = fishState[i];
    fishPath(state, timeU.value, state.anchor);
    if (!state.initialized) {
      state.position.copy(state.anchor);
      state.velocity.set(.08, 0, .02);
      state.initialized = true;
    }
  }

  for (let i = 0; i < fishCount; i++) {
    const state = fishState[i];
    fishNow.copy(state.anchor);

    if (state.boid) {
      const sepRadius = 1.05;
      const flockRadius = 2.1;
      let nearby = 0;
      fishCenter.set(0, 0, 0);
      fishAlign.set(0, 0, 0);
      fishSeparation.set(0, 0, 0);
      state.force.subVectors(state.anchor, state.position).multiplyScalar(1.65);

      for (let j = 0; j < fishCount; j++) {
        if (i === j || fishState[j].school !== state.school) continue;
        const other = fishState[j];
        fishDelta.subVectors(state.position, other.position);
        const d2 = fishDelta.lengthSq();
        if (d2 < .0001 || d2 > flockRadius * flockRadius) continue;
        nearby++;
        fishCenter.add(other.position);
        fishAlign.add(other.velocity);
        if (d2 < sepRadius * sepRadius) fishSeparation.addScaledVector(fishDelta, 1 / d2);
      }

      if (nearby > 0) {
        fishCenter.multiplyScalar(1 / nearby).sub(state.position).multiplyScalar(.18);
        fishAlign.multiplyScalar(1 / nearby).sub(state.velocity).multiplyScalar(.12);
        state.force.add(fishCenter).add(fishAlign).addScaledVector(fishSeparation, .08);
      }
      fishDelta.set(
        Math.sin(timeU.value * 1.7 + state.phase * 31.0),
        Math.sin(timeU.value * 2.3 + state.phase * 17.0) * .35,
        Math.cos(timeU.value * 1.9 + state.phase * 23.0),
      ).multiplyScalar(.045);
      state.force.add(fishDelta);
      state.velocity.addScaledVector(state.force, dt).multiplyScalar(.992).clampLength(.055, .52);
      state.position.addScaledVector(state.velocity, dt);
      fishNow.copy(state.position);
    } else {
      state.position.copy(state.anchor);
    }

    fishPathDerivative(state, timeU.value, fishNext);
    fishNext.x += state.boid ? state.velocity.x * .4 : 0;
    fishNext.z += state.boid ? state.velocity.z * .4 : 0;
    fishDummy.position.copy(fishNow);
    fishDummy.rotation.set(0, -Math.atan2(fishNext.z, fishNext.x), 0);
    fishDummy.scale.setScalar(state.scale);
    fishDummy.updateMatrix();
    fish.setMatrixAt(i, fishDummy.matrix);
    fishDummy.position.x -= .13;
    fishDummy.position.z -= .08;
    fishDummy.position.y -= .50;
    fishDummy.rotation.set(0, 0, 0);
    fishDummy.updateMatrix();
    fishShadows.setMatrixAt(i, fishDummy.matrix);
  }
  fish.instanceMatrix.needsUpdate = true;
  fishShadows.instanceMatrix.needsUpdate = true;
}
  return { updateFish };
}

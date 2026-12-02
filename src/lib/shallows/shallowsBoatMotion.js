/* Shallows: Boat and Polyfork motion on the wave field. Split out of createShallows.js (pure move). Reads shared state from ctx. */
import * as THREE from 'three';
import { SETTINGS } from './shallowsConfig.js';
import { bedHeight } from './shallowsMeshUtils.js';

export function buildBoatMotion(ctx) {
  const { timeU, surfDirectionU, gains, waveStrengthU, surfFrontU, surfHeightU, wakeU, boat, waterLevelU, boatShadow, waveEnvelopeU, polyforkBoat } = ctx;
/* ==========================================================================
   Boat motion — samples the same wave field the water uses, including the
   envelope gains so the boat rises and calms with the sets.
   ========================================================================== */
const BOAT_WAVES = [
  [ 1.0,  0.3, 0.8, .085, 1.2],
  [-0.7,  1.0, 1.3, .065, 1.6],
  [ 0.5, -1.0, 2.2, .042, 2.2],
  [-1.0, -0.4, 3.5, .022, 2.8],
].map(([a, b, f, amp, speed]) => {
  const len = Math.hypot(a, b);
  return { nx: a / len, nz: b / len, f, amp, speed };
});
const SWELL_WEIGHTS = [1, .78];
const _boatNormal = new THREE.Vector3();
const _boatForward = new THREE.Vector3();
const _boatRight = new THREE.Vector3();
const _boatBasis = new THREE.Matrix4();

function updateBoat() {
  const t = timeU.value;
  const x = .9 + Math.sin(t * .075) * 1.35, z = .35 + Math.cos(t * .075) * 1.1;
  const dir = surfDirectionU.value, dx = dir.x, dz = dir.y, ax = -dz, az = dx;
  let h = 0, gx = 0, gz = 0;
  // Chop waves — scaled by the current chop gain.
  const chopGain = gains.chop;
  for (let i = 0; i < 4; i++) {
    const w = BOAT_WAVES[i];
    const phase = (x * w.nx + z * w.nz) * w.f + t * w.speed;
    const s = Math.sin(phase), c = Math.cos(phase);
    h += w.amp * chopGain * s;
    gx += w.nx * w.f * w.amp * chopGain * c;
    gz += w.nz * w.f * w.amp * chopGain * c;
  }
  const amp = waveStrengthU.value;
  h *= amp; gx *= amp; gz *= amp;

  // Surf swells — scaled by the current swell gain.
  const swellGain = gains.swell;
  const along = x * dx + z * dz, cross = x * ax + z * az, bend = .32 * Math.sin(cross * .48);
  const frontX = surfFrontU.value.x, frontY = surfFrontU.value.y;
  const w2 = SETTINGS.surf.width * SETTINGS.surf.width;
  const slopeDirX = dx + ax * .1536 * Math.cos(cross * .48);
  const slopeDirZ = dz + az * .1536 * Math.cos(cross * .48);
  const sh = surfHeightU.value * swellGain;
  for (let i = 0; i < 2; i++) {
    const front = i === 0 ? frontX : frontY;
    const weight = SWELL_WEIGHTS[i];
    const d = along + bend - front, tail = d + 2;
    const peak = Math.exp(-d * d / w2), trough = Math.exp(-tail * tail / (3 * w2));
    h += weight * (peak - .24 * trough) * sh;
    const slope = weight * (-2 * d / w2 * peak + .16 * tail / w2 * trough) * sh;
    gx += slope * slopeDirX;
    gz += slope * slopeDirZ;
  }
  _boatNormal.set(-gx, 1, -gz).normalize();
  _boatForward.set(1.35 * Math.cos(t * .075), 0, -1.1 * Math.sin(t * .075)).normalize();
  wakeU.value.set(x, z, _boatForward.x, _boatForward.z);
  _boatForward.addScaledVector(_boatNormal, -_boatForward.dot(_boatNormal)).normalize();
  boat.position.set(x, waterLevelU.value + h + .11, z);
  _boatRight.crossVectors(_boatNormal, _boatForward);
  _boatBasis.makeBasis(_boatRight, _boatNormal, _boatForward);
  boat.quaternion.setFromRotationMatrix(_boatBasis);
  boatShadow.position.set(x - .5, bedHeight(x - .5, z - .3) + .028, z - .3);
  boatShadow.rotation.y = Math.atan2(_boatForward.x, _boatForward.z);

  // The Polyfork follows the incoming current instead of tracing an unrelated
  // circle. Its heading, wake and buoyancy all use the same flow and wave field.
  {
  const flowPhase = t * .065 + 1.8;
  const px = -2.6 + dx * Math.sin(flowPhase) * 1.05 + ax * Math.cos(flowPhase) * .28;
  const pz = -1.85 + dz * Math.sin(flowPhase) * 1.05 + az * Math.cos(flowPhase) * .28;
  let ph = 0, pgx = 0, pgz = 0;
  for (const w of BOAT_WAVES) {
    const phase = (px * w.nx + pz * w.nz) * w.f + t * w.speed;
    const s = Math.sin(phase), c = Math.cos(phase);
    ph += w.amp * gains.chop * s;
    pgx += w.nx * w.f * w.amp * gains.chop * c;
    pgz += w.nz * w.f * w.amp * gains.chop * c;
  }
  const waveFade = waveStrengthU.value * (1 - THREE.MathUtils.smoothstep(Math.hypot(px, pz), 18, 65));
  ph *= waveFade; pgx *= waveFade; pgz *= waveFade;
  const capNear = 1 - THREE.MathUtils.smoothstep(Math.hypot(px, pz), 3, 12);
  const capMul = .6 + 1.2 * waveEnvelopeU.value;
  const capWaves = [[.9,.7,11,.003,5.4],[-.6,.9,16,.002,6.8],[.3,-.95,23,.0012,8.6]];
  for (const [a, b, f, amp, speed] of capWaves) {
    const len = Math.hypot(a, b), nx = a / len, nz = b / len;
    const phase = (px * nx + pz * nz) * f + t * speed;
    ph += amp * capMul * Math.sin(phase) * capNear;
    const slope = amp * capMul * f * Math.cos(phase) * capNear;
    pgx += nx * slope; pgz += nz * slope;
  }
  const along = px * dx + pz * dz, cross = px * ax + pz * az;
  const bend = .32 * Math.sin(cross * .48);
  const slopeDirX = dx + ax * .1536 * Math.cos(cross * .48);
  const slopeDirZ = dz + az * .1536 * Math.cos(cross * .48);
  const swellGain = gains.swell, width2 = SETTINGS.surf.width ** 2;
  const shoreFade = 1 - THREE.MathUtils.smoothstep(Math.abs(along), 13, 23);
  const swellH = surfHeightU.value * swellGain * shoreFade;
  for (let i = 0; i < 2; i++) {
    const weight = SWELL_WEIGHTS[i], d = along + bend - (i ? surfFrontU.value.y : surfFrontU.value.x);
    const tail = d + 2, peak = Math.exp(-d * d / width2), trough = Math.exp(-tail * tail / (3 * width2));
    ph += weight * (peak - .24 * trough) * swellH;
    const slope = weight * (-2 * d / width2 * peak + .16 * tail / width2 * trough) * swellH;
    pgx += slope * slopeDirX; pgz += slope * slopeDirZ;
  }
  const polyNormal = _boatNormal.set(-pgx, 1, -pgz).normalize();
  _boatForward.set(dx, 0, dz).addScaledVector(polyNormal, -_boatForward.dot(polyNormal)).normalize();
  polyforkBoat.position.set(px, waterLevelU.value + ph + .12, pz);
  _boatRight.crossVectors(polyNormal, _boatForward);
  _boatBasis.makeBasis(_boatRight, polyNormal, _boatForward);
  polyforkBoat.quaternion.setFromRotationMatrix(_boatBasis);
  }
}
  return { updateBoat };
}

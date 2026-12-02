/* Shallows: Wave envelope and surf-front timing, shared by the water shader CPU mirror and the boat. Split out of createShallows.js (pure move). Reads shared state from ctx. */
import { SETTINGS } from './shallowsConfig.js';

export function buildWaves(ctx) {
  const { timeU, surfFrontU, waveEnvelopeU, gains } = ctx;
function updateSurf() {
  const { interval, separation, speed } = SETTINGS.surf;
  const phase = timeU.value + 5;
  const center = t => (((t % interval) + interval) % interval) * speed - interval * speed * .5;
  surfFrontU.value.set(center(phase), center(phase - separation));
}

// Smooth envelope: two overlapping Gaussian bumps per cycle.
// Returns 0 at the deepest lull, 1 at the peak of the main set.
function computeWaveEnvelope(t) {
  const s = SETTINGS.waveSets;
  const phase = (((t % s.period) + s.period) % s.period) / s.period;
  const main = Math.exp(-Math.pow((phase - s.mainCenter) / s.mainWidth, 2));
  const second = s.secondStrength * Math.exp(-Math.pow((phase - s.secondCenter) / s.secondWidth, 2));
  return Math.min(1, Math.max(main, second));
}

function updateWaveEnvelope() {
  const env = computeWaveEnvelope(timeU.value);
  waveEnvelopeU.value = env;
  gains.chop = 0.42 + 1.73 * env;
  gains.swell = 0.75 + 0.60 * env;
}
  return { updateSurf, updateWaveEnvelope };
}

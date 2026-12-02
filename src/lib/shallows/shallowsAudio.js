/* Shallows: Ocean sound control (the synth is in shallowsOceanSynth.js). Split out of createShallows.js (pure move). Reads shared state from ctx. */
import { SETTINGS } from './shallowsConfig.js';
import { createOceanAudio } from './shallowsOceanSynth.js';

export function buildAudio(ctx) {
  const { onStatus, camera, waveEnvelopeU, surfFrontU, timeU } = ctx;
/* ==========================================================================
   Audio
   ========================================================================== */
let oceanAudio = null, volume = .4;
let audioRevision = 0, audioSuspendTimer = 0, lastAudioUpdate = -Infinity;
function wantsAudio() { return ctx.soundEnabled && volume > 0 && ctx.running && !ctx.disposed; }


function audioFailed() {
  if (ctx.disposed) return;
  ctx.soundEnabled = false;
  onStatus({ kind: 'sound-failed', message: 'The ocean sound could not start in this browser.' });
  if (oceanAudio) {
    oceanAudio.master.gain.setValueAtTime(0, oceanAudio.context.currentTime);
    try { oceanAudio.context.suspend(); } catch {}
  }
}

function updateOceanAudio(force = false) {
  if (!oceanAudio || !wantsAudio() || oceanAudio.context.state !== 'running') return;
  const { context, bodyGain, bodyFilter, bodyFormant, washGain, washFilter, washFormant } = oceanAudio;
  const now = context.currentTime;
  if (!force && now - lastAudioUpdate < .05) return;
  lastAudioUpdate = now;
  const [dx, dz] = SETTINGS.surf.direction;
  const len = Math.hypot(dx, dz);
  const camAlong = (camera.position.x * dx + camera.position.z * dz) / len;
  const wash = distance => Math.exp(-Math.pow(distance / (distance < 0 ? 3.8 : 7.5), 2));
  // Mix the surf-front proximity with the wave envelope so the audio swells
  // with the same rhythm the visuals use.
  const env = waveEnvelopeU.value;
  const frontSurge = wash(surfFrontU.value.x - camAlong) + .78 * wash(surfFrontU.value.y - camAlong);
  const surge = Math.min(1, frontSurge * (0.55 + 0.70 * env) + env * 0.30);
  bodyGain.gain.setTargetAtTime(.10 + surge * .2, now, .18);
  bodyFilter.frequency.setTargetAtTime(180 + surge * 100, now, .2);
  bodyFormant.frequency.setTargetAtTime(135 + surge * 70, now, .2);
  bodyFormant.gain.setTargetAtTime(1.5 + surge * 1.5, now, .2);
  washGain.gain.setTargetAtTime(.02 + surge * .42, now, .12);
  washFilter.frequency.setTargetAtTime(1200 + surge * 2000, now, .2);
  washFormant.frequency.setTargetAtTime(1300 + surge * 1300, now, .2);
  washFormant.gain.setTargetAtTime(1 + surge * 2, now, .18);
}

function syncOceanAudio() {
  if (!oceanAudio || oceanAudio.context.state === 'closed') return;
  const revision = ++audioRevision;
  clearTimeout(audioSuspendTimer);
  const { context, master } = oceanAudio;
  if (wantsAudio()) {
    context.resume().then(() => {
      if (revision !== audioRevision || !wantsAudio()) return;
      updateOceanAudio(true);
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(volume * .7 * (ctx.mode === 'explore' ? 1 : .8), context.currentTime, .09);
    }).catch(() => { if (revision === audioRevision) audioFailed(); });
  } else {
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(0, context.currentTime, .04);
    audioSuspendTimer = setTimeout(() => {
      if (revision === audioRevision && !wantsAudio() && context.state !== 'closed') {
        try { context.suspend(); } catch {}
      }
    }, 240);
  }
}

function disposeOceanAudio() {
  ++audioRevision;
  clearTimeout(audioSuspendTimer);
  if (!oceanAudio) return;
  const { context, source } = oceanAudio;
  try { source.stop(); } catch {}
  for (const node of Object.values(oceanAudio)) if (node && node.disconnect) { try { node.disconnect(); } catch {} }
  try { context.close(); } catch {}
  oceanAudio = null;
}
// Browsers only let an AudioContext start after a user gesture. Sound is on
// by default site-wide (owner's call), so arm it on the first gesture.
function armAudio() {
  if (!ctx.soundEnabled || ctx.disposed) return;
  try {
    if (!oceanAudio) oceanAudio = createOceanAudio(timeU);
    syncOceanAudio();
  } catch { audioFailed(); }
}
  return { updateOceanAudio, syncOceanAudio, disposeOceanAudio, armAudio };
}

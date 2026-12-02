/* Shallows: Procedural ocean-sound buffer and filter graph. Split out of createShallows.js; see that file for the wiring. */
import { SETTINGS } from './shallowsConfig.js';
import * as THREE from 'three';

export function createOceanAudio(timeU) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) throw new Error('Ocean sound is not supported by this browser.');
  const context = new AudioContextClass({ latencyHint: 'playback' });
  try {
    const sampleRate = 22050;
    const cycleSeconds = SETTINGS.surf.interval;
    const frameCount = Math.round(sampleRate * cycleSeconds);
    const buffer = context.createBuffer(2, frameCount, sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      let noiseSeed = 1406 + channel * 7919;
      let lowRumble = 0, bodyNoise = 0;
      const softStep = (a, b, x) => {
        const q = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
        return q * q * (3 - 2 * q);
      };
      const waveWash = (t, center) => {
        const approach = softStep(center - 2.25, center - .05, t);
        const fall = Math.exp(-Math.max(0, t - center) * .52);
        return approach * fall;
      };
      for (let i = 0; i < data.length; i++) {
        noiseSeed = (Math.imul(noiseSeed, 1664525) + 1013904223) >>> 0;
        const white = noiseSeed / 2147483648 - 1;
        const t = i / sampleRate;
        lowRumble += .018 * (white - lowRumble);
        bodyNoise += .14 * (white - bodyNoise);
        const foamNoise = white - bodyNoise;
        const surf = Math.min(1, waveWash(t, 2) + .88 * waveWash(t, 2 + SETTINGS.surf.separation));
        const smallLaps = .72 + .18 * Math.sin(t * 2.17 + channel * .7) + .10 * Math.sin(t * 3.91 + channel * 1.3);
        const rumble = lowRumble * (.12 + .28 * surf);
        const rollingWater = (bodyNoise - lowRumble * .22) * (.045 + .30 * surf);
        const breakingFoam = foamNoise * (.012 + .19 * surf) * smallLaps;
        const sample = rumble + rollingWater + breakingFoam;
        data[i] = Math.tanh(sample * 1.8) / 1.8;
      }
      const seamFrames = Math.round(sampleRate * .09);
      for (let i = 0; i < seamFrames; i++) {
        const mix = i / seamFrames;
        const tail = frameCount - seamFrames + i;
        data[tail] = data[tail] * (1 - mix) + data[i] * mix;
      }
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const bodyFilter = context.createBiquadFilter();
    bodyFilter.type = 'lowpass'; bodyFilter.frequency.value = 220; bodyFilter.Q.value = .5;
    const bodyFormant = context.createBiquadFilter();
    bodyFormant.type = 'peaking'; bodyFormant.frequency.value = 175; bodyFormant.Q.value = .8; bodyFormant.gain.value = 2;
    const bodyGain = context.createGain();
    bodyGain.gain.value = .12;
    const washHighpass = context.createBiquadFilter();
    washHighpass.type = 'highpass'; washHighpass.frequency.value = 280; washHighpass.Q.value = .5;
    const washFilter = context.createBiquadFilter();
    washFilter.type = 'lowpass'; washFilter.frequency.value = 1100; washFilter.Q.value = .5;
    const washFormant = context.createBiquadFilter();
    washFormant.type = 'peaking'; washFormant.frequency.value = 1800; washFormant.Q.value = .75; washFormant.gain.value = 2;
    const washGain = context.createGain();
    washGain.gain.value = .025;
    const master = context.createGain();
    master.gain.value = 0;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -12; limiter.knee.value = 20; limiter.ratio.value = 8;
    source.connect(bodyFilter).connect(bodyFormant).connect(bodyGain).connect(master);
    source.connect(washHighpass).connect(washFilter).connect(washFormant).connect(washGain).connect(master);
    master.connect(limiter).connect(context.destination);
    source.playbackRate.value = SETTINGS.speed;
    source.start(0, timeU.value % cycleSeconds);
    return { context, source, buffer, bodyFilter, bodyFormant, bodyGain, washHighpass, washFilter, washFormant, washGain, master, limiter };
  } catch (err) {
    try { context.close(); } catch {}
    throw err;
  }
}

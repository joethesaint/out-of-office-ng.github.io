/* Shallows: Scene settings (constants only). Split out of createShallows.js; see that file for the wiring. */
/* ==========================================================================
   Settings
   ========================================================================== */
export const SETTINGS = {
  waterLevel: 1, seed: 2718, rocks: 72,
  // Base wave energy. The wave envelope multiplies this between ~0.42 (lull)
  // and ~2.15 (set), so peak turbulence is roughly 5× the calm state.
  waveStrength: .65, speed: 1,
  // Wave envelope: a slow breathing cycle. ~27 s period, with a main set
  // peaking near 0.30 of the cycle and a smaller second set at 0.68.
  waveSets: { period: 27.0, mainCenter: 0.30, mainWidth: 0.16, secondCenter: 0.68, secondWidth: 0.12, secondStrength: 0.65 },
  surf: { interval: 14, separation: 3.6, speed: 3.4, height: .48, width: 1.45, direction: [.28, .96] },
  absorption: [0.055, 0.012, 0.008],
  deepColor: [0.18, 0.36, 0.38],
  sssColor: [0.34, 0.58, 0.44],
  quality: {
    auto: { dpr: 2, pixels: 3500000, refraction: .85, segments: 128 },
    high: { dpr: 2, pixels: 7000000, refraction: 1, segments: 160 },
    low:  { dpr: 1, pixels: 800000, refraction: .6, segments: 64 },
  },
  dynamicScale: { enabled: true, min: .5, max: 1.0, targetMs: 16.6, sampleCount: 45, cooldownMs: 1800 },
};

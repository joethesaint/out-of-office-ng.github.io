/* Shallows: Resolution scaling, dynamic refraction scale, camera reset and mode. Split out of createShallows.js (pure move). Reads shared state from ctx. */
import * as THREE from 'three';
import { SETTINGS } from './shallowsConfig.js';

export function buildResolution(ctx) {
  const { quality, qualitySettings, camera, viewW, viewH, renderer, rt, waterMat, controls, waveStrengthU, surfHeightU } = ctx;
/* ==========================================================================
   Resolution / dynamic scaling
   ========================================================================== */
const bufferSize = new THREE.Vector2();
let dynamicScaleValue = 1.0;
let frameIntervals = [];
let lastAutoAdjustTime = 0;

function baseRefractionScale() {
  const quiet = ctx.mode !== 'explore';
  return quiet && quality === 'auto' ? .65 : qualitySettings.refraction;
}

function onResize() {
  if (ctx.disposed || ctx.contextLost) return;
  camera.aspect = viewW() / viewH();
  camera.updateProjectionMatrix();
  const quiet = ctx.mode !== 'explore';
  const dprCap = quiet && quality === 'auto' ? 1.25 : qualitySettings.dpr;
  const pixelBudget = qualitySettings.pixels * (quiet && quality === 'auto' ? .8 : 1);
  renderer.setPixelRatio(Math.min(devicePixelRatio, dprCap, Math.sqrt(pixelBudget / (viewW() * viewH()))));
  renderer.setSize(viewW(), viewH());
  renderer.getDrawingBufferSize(bufferSize);
  const scale = baseRefractionScale() * dynamicScaleValue;
  const nextSamples = renderer.capabilities.isWebGL2 && quality === 'high' ? 4 : 0;
  if (rt.samples !== nextSamples) { rt.dispose(); rt.samples = nextSamples; }
  rt.setSize(Math.max(1, Math.floor(bufferSize.x * scale)), Math.max(1, Math.floor(bufferSize.y * scale)));
  waterMat.uniforms.uTexel.value.set(1 / rt.width, 1 / rt.height);
  ctx.requestRender();
}

function updateDynamicScale(frameMs) {
  const cfg = SETTINGS.dynamicScale;
  if (!cfg.enabled || quality !== 'auto') return;
  if (frameMs <= 0 || frameMs > 80) return;
  frameIntervals.push(frameMs);
  if (frameIntervals.length > cfg.sampleCount) frameIntervals.shift();
  if (frameIntervals.length < cfg.sampleCount) return;
  const now = performance.now();
  if (now - lastAutoAdjustTime < cfg.cooldownMs) return;
  let sum = 0;
  for (let i = 0; i < frameIntervals.length; i++) sum += frameIntervals[i];
  const avg = sum / frameIntervals.length;
  let next = dynamicScaleValue;
  if (avg > cfg.targetMs * 1.35 && dynamicScaleValue > cfg.min) {
    next = Math.max(cfg.min, dynamicScaleValue - 0.10);
  } else if (avg < cfg.targetMs * 0.85 && dynamicScaleValue < cfg.max) {
    next = Math.min(cfg.max, dynamicScaleValue + 0.05);
  }
  if (next !== dynamicScaleValue) {
    dynamicScaleValue = next;
    onResize();
    frameIntervals.length = 0;
    lastAutoAdjustTime = now;
  } else {
    lastAutoAdjustTime = now;
  }
}

function resetCamera() {
  const damping = controls.enableDamping;
  controls.enableDamping = false;
  controls.update();
  controls.target.set(0, .4, 0);
  camera.position.set(...(ctx.mode === 'explore' ? [3.2, 9.8, 12.0] : [3, 12.5, 13.5]));
  controls.update();
  controls.enableDamping = damping;
  ctx.requestRender();
}

function setMode(nextMode = ctx.mode) {
  ctx.mode = nextMode === 'explore' ? 'explore' : 'preview';
  controls.enabled = ctx.mode === 'explore';
  renderer.domElement.tabIndex = ctx.mode === 'explore' ? 0 : -1;
  renderer.domElement.setAttribute('aria-hidden', String(ctx.mode !== 'explore'));
  renderer.domElement.style.touchAction = ctx.mode === 'explore' ? 'pan-y' : 'auto';
  waveStrengthU.value = SETTINGS.waveStrength * (ctx.mode === 'explore' ? 1 : .55);
  surfHeightU.value = SETTINGS.surf.height * (ctx.mode === 'explore' ? 1 : .75);
  resetCamera();
  onResize();
  ctx.syncAnimation();
}
  return { onResize, updateDynamicScale, resetCamera, setMode };
}

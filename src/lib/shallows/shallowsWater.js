/* Shallows: Water surface meshes, quality switch and day/night theme. Split out of createShallows.js (pure move). Reads shared state from ctx. */
import * as THREE from 'three';
import { SETTINGS } from './shallowsConfig.js';
import { vertexShader } from './shallowsWaterVertex.js';
import { fragmentShader } from './shallowsWaterFragment.js';
import { stretchEdges } from './shallowsMeshUtils.js';

export function buildWater(ctx) {
  const { renderer, quality, timeU, touchU, wakeU, waveStrengthU, waveEnvelopeU, lowQualityU, surfFrontU, surfDirectionU, surfHeightU, foamNoise, camera, sunDir, horizonColor, nightU, waterLevelU, scene, qualitySettings, initialQuality, onStatus, sun, hemi } = ctx;
const rt = new THREE.WebGLRenderTarget(1, 1);
rt.depthTexture = new THREE.DepthTexture(1, 1);
rt.texture.generateMipmaps = false;
if (renderer.capabilities.isWebGL2 && quality === 'high') rt.samples = 4;

const waterMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime: timeU,
    uTouch: touchU,
    uWake: wakeU,
    uWaveStrength: waveStrengthU,
    uWaveEnvelope: waveEnvelopeU,
    uLowQuality: lowQualityU,
    uSurfFront: surfFrontU,
    uSurfDirection: surfDirectionU,
    uSurfHeight: surfHeightU,
    uSurfWidth: { value: SETTINGS.surf.width },
    tRefraction: { value: rt.texture },
    tDepth: { value: rt.depthTexture },
    tFoam: { value: foamNoise },
    uNear: { value: camera.near },
    uFar: { value: camera.far },
    uSunDir: { value: sunDir },
    uAbsorption: { value: new THREE.Vector3(...SETTINGS.absorption) },
    uDeepColor: { value: new THREE.Color(...SETTINGS.deepColor) },
    uSssColor: { value: new THREE.Color(...SETTINGS.sssColor) },
    uHorizonColor: { value: horizonColor },
    uNight: nightU,
    uTexel: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader,
  fragmentShader,
});

function makeWaterGeometry(segments) {
  const geometry = new THREE.PlaneGeometry(40, 40, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  stretchEdges(geometry);
  return geometry;
}
// A quiet, oversized backing surface keeps touch orbiting from exposing a
// black clear-color wedge if the detailed water mesh moves out of frame.
const waterBacking = new THREE.Mesh(
  new THREE.PlaneGeometry(1200, 1200),
  new THREE.MeshBasicMaterial({ color: new THREE.Color(.12, .29, .32), toneMapped: false }),
);
waterBacking.name = 'Ocean edge fill';
waterBacking.rotation.x = -Math.PI / 2;
waterBacking.position.y = waterLevelU.value - 1.2;
waterBacking.layers.set(1);
scene.add(waterBacking);
const water = new THREE.Mesh(makeWaterGeometry(qualitySettings.segments), waterMat);
water.position.y = waterLevelU.value;
water.layers.set(1);
scene.add(water);

const lowWaterMat = new THREE.ShaderMaterial({
  uniforms: waterMat.uniforms,
  vertexShader,
  fragmentShader,
  side: THREE.DoubleSide,
});
const lowWater = new THREE.Mesh(makeWaterGeometry(28), lowWaterMat);
lowWater.name = 'Low-poly water surface';
lowWater.position.y = waterLevelU.value;
lowWater.layers.set(1);
lowWater.visible = false;
scene.add(lowWater);

function deviceNeedsLowWater() {
  const memory = Number(navigator.deviceMemory || 0);
  const cores = Number(navigator.hardwareConcurrency || 0);
  return renderer.capabilities.maxTextureSize < 4096 || (memory > 0 && memory <= 2) || (cores > 0 && cores <= 2);
}

ctx.qualityMode = initialQuality === 'low' || (initialQuality === 'auto' && deviceNeedsLowWater()) ? 'low' : 'rich';
function setQuality(next = ctx.qualityMode) {
  ctx.qualityMode = next === 'low' ? 'low' : 'rich';
  lowQualityU.value = ctx.qualityMode === 'low' ? 1 : 0;
  water.visible = ctx.qualityMode === 'rich';
  lowWater.visible = ctx.qualityMode === 'low';
  onStatus({ kind: 'quality', quality: ctx.qualityMode });
  ctx.onResize();
  ctx.requestRender();
}

/* ==========================================================================
   Day / night art direction
   ========================================================================== */
const dayHorizon = new THREE.Color(0.68, 0.82, 0.86);
const nightHorizon = new THREE.Color(0.035, 0.075, 0.12);
const dayDeep = new THREE.Color(...SETTINGS.deepColor);
const nightDeep = new THREE.Color(0.025, 0.13, 0.18);
const daySss = new THREE.Color(...SETTINGS.sssColor);
const nightSss = new THREE.Color(0.10, 0.23, 0.27);

function applyWaterTheme() {
  const night = document.documentElement.dataset.theme === 'dark';
  nightU.value = night ? 1 : 0;
  horizonColor.copy(night ? nightHorizon : dayHorizon);
  scene.background = horizonColor;
  scene.fog.color.copy(horizonColor);
  waterMat.uniforms.uDeepColor.value.copy(night ? nightDeep : dayDeep);
  waterMat.uniforms.uSssColor.value.copy(night ? nightSss : daySss);
  sun.color.set(night ? 0x8ea9d0 : 0xffedd3);
  sun.intensity = night ? .62 : 2.3;
  hemi.color.set(night ? 0x233b62 : 0xbfd9ff);
  hemi.groundColor.set(night ? 0x111a24 : 0x6b5f4f);
  hemi.intensity = night ? .72 : 1.15;
}

const themeObserver = new MutationObserver(applyWaterTheme);
themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
applyWaterTheme();
  return { rt, waterMat, setQuality, themeObserver };
}

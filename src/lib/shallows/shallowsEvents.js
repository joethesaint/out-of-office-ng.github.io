/* Shallows: Pointer, keyboard, observers, context loss, dispose and the start-up calls. Split out of createShallows.js (pure move). Reads shared state from ctx. */
import * as THREE from 'three';
import { SETTINGS } from './shallowsConfig.js';

export function buildEvents(ctx) {
  const { renderer, camera, boat, onBoatEgg, touchU, timeU, container, motionPreference, controls, onStatus, themeObserver, scene, rocks, fish, fishShadows, shells, stars, shadowTexture, bedShade, foamNoise, rt } = ctx;
/* ==========================================================================
   Events
   ========================================================================== */
const listeners = new AbortController();
const tapRay = new THREE.Raycaster();
const tapPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SETTINGS.waterLevel);
const tapPoint = new THREE.Vector3();
let pointerStart = null;
// Site easter egg (design room D4): the cube's old 10-click egg lives on the
// paper boat — the auto-reply in physical form. Taps must land on the boat
// within 3 s of each other; the tap still ripples the water as usual.
const BOAT_EGG_TAPS = 10;
let boatTaps = 0, lastBoatTap = 0;

renderer.domElement.addEventListener('pointerdown', e => {
  ctx.hideIntroOnce();
  pointerStart = { x: e.clientX, y: e.clientY };
}, { signal: listeners.signal });

renderer.domElement.addEventListener('pointerup', e => {
  if (ctx.mode !== 'explore' || !pointerStart || Math.hypot(e.clientX - pointerStart.x, e.clientY - pointerStart.y) > 7) {
    pointerStart = null;
    return;
  }
  const rect = renderer.domElement.getBoundingClientRect();
  tapRay.setFromCamera(new THREE.Vector2(
    (e.clientX - rect.left) / rect.width * 2 - 1,
    1 - (e.clientY - rect.top) / rect.height * 2
  ), camera);
  if (tapRay.intersectObject(boat, false).length) {
    const now = performance.now();
    boatTaps = now - lastBoatTap > 3000 ? 1 : boatTaps + 1;
    lastBoatTap = now;
    if (boatTaps >= BOAT_EGG_TAPS) { boatTaps = 0; onBoatEgg(); }
  }
  if (tapRay.ray.intersectPlane(tapPlane, tapPoint)) {
    touchU.value.set(tapPoint.x, tapPoint.z, timeU.value, 1);
    ctx.requestRender();
  }
  pointerStart = null;
}, { signal: listeners.signal });

function listen(target, event, callback, options = {}) {
  target.addEventListener(event, callback, { ...options, signal: listeners.signal });
}
const resizeObserver = new ResizeObserver(() => ctx.onResize());
resizeObserver.observe(container);
listen(document, 'visibilitychange', ctx.syncAnimation);
listen(motionPreference, 'change', () => { ctx.paused = motionPreference.matches || ctx.userPaused; ctx.syncAnimation(); });
// Only real input fades the hint: resetCamera()'s controls.update() also
// emits 'change' at startup, which faded it before anyone touched the water.
controls.addEventListener('change', ctx.requestRender);

listen(renderer.domElement, 'keydown', event => {
  if (ctx.mode !== 'explore' || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  ctx.hideIntroOnce();
  const offset = camera.position.clone().sub(controls.target);
  const spherical = new THREE.Spherical().setFromVector3(offset);
  if (event.key === 'ArrowLeft') spherical.theta -= .08;
  if (event.key === 'ArrowRight') spherical.theta += .08;
  if (event.key === 'ArrowUp') spherical.phi -= .08;
  if (event.key === 'ArrowDown') spherical.phi += .08;
  spherical.phi = THREE.MathUtils.clamp(spherical.phi, controls.minPolarAngle, controls.maxPolarAngle);
  camera.position.copy(controls.target).add(offset.setFromSpherical(spherical));
  controls.update();
  ctx.requestRender();
});

const observer = new IntersectionObserver(entries => {
  ctx.inView = entries[0].isIntersecting;
  ctx.syncAnimation();
});
observer.observe(renderer.domElement);

listen(renderer.domElement, 'webglcontextlost', event => {
  event.preventDefault();
  ctx.contextLost = true;
  ctx.syncAnimation();
  onStatus({ kind: 'context-lost', message: 'The water is taking a moment. It will return when graphics are available.' });
});
listen(renderer.domElement, 'webglcontextrestored', () => {
  ctx.contextLost = false;
  onStatus({ kind: 'ready' });
  ctx.onResize();
  ctx.syncAnimation();
});

function dispose() {
  if (ctx.disposed) return;
  ctx.disposed = true;
  ctx.disposeOceanAudio();
  renderer.setAnimationLoop(null);
  cancelAnimationFrame(ctx.renderRequest);
  observer.disconnect();
  resizeObserver.disconnect();
  themeObserver.disconnect();
  listeners.abort();
  controls.removeEventListener('change', ctx.requestRender);
  controls.dispose();
  scene.traverse(object => {
    if (!object.isMesh) return;
    try { object.geometry.dispose(); } catch {}
    try { if (object.material) object.material.dispose(); } catch {}
  });
  try { rocks.dispose(); } catch {}
  try { fish.dispose(); } catch {}
  try { fishShadows.dispose(); } catch {}
  try { shells.dispose(); } catch {}
  try { stars.dispose(); } catch {}
  try { shadowTexture.dispose(); } catch {}
  try { bedShade.dispose(); } catch {}
  try { foamNoise.dispose(); } catch {}
  try { rt.dispose(); } catch {}
  try { renderer.dispose(); } catch {}
}
listen(window, 'pagehide', event => {
  if (event.persisted) { renderer.setAnimationLoop(null); ctx.running = false; ctx.syncOceanAudio(); }
  else dispose();
});
listen(window, 'pageshow', event => { if (event.persisted) ctx.syncAnimation(); });

ctx.setQuality(ctx.qualityMode);
ctx.setMode();
ctx.renderFrame();
onStatus({ kind: 'ready' });

listen(window, 'pointerdown', ctx.armAudio);
listen(window, 'keydown', ctx.armAudio);
// The scene mounts lazily, usually long after the visitor's first click.
// User activation is sticky (HTML spec, navigator.userActivation), so if the
// page has already been interacted with, audio may start right away.
if (navigator.userActivation?.hasBeenActive) ctx.armAudio();
  return { dispose };
}

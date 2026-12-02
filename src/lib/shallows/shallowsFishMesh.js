/* Shallows: Fish geometry, material, shadows and per-fish state. Split out of createShallows.js (pure move). Reads shared state from ctx. */
import * as THREE from 'three';
import { triangles, preparePart, mergeParts } from './shallowsMeshUtils.js';

export function buildFishMesh(ctx) {
  const { random, timeU, scene } = ctx;
/* ==========================================================================
   Fish
   ========================================================================== */
const fishParts = [];
{
  const bodyG = new THREE.SphereGeometry(1, 20, 14);
  bodyG.scale(.31, .10, .085);
  const bodyP = bodyG.attributes.position;
  const bodyColors = [];
  for (let i = 0; i < bodyP.count; i++) {
    const dorsal = THREE.MathUtils.smoothstep(bodyP.getY(i), -.06, .07);
    const c = new THREE.Color(0xeef4dc).lerp(new THREE.Color(0x6aabaf), dorsal);
    const stripe = Math.exp(-Math.pow(bodyP.getY(i) / .02, 2));
    c.lerp(new THREE.Color(0xf0d094), stripe * .55);
    bodyColors.push(c.r, c.g, c.b);
  }
  bodyG.setAttribute('color', new THREE.Float32BufferAttribute(bodyColors, 3));
  fishParts.push(bodyG);
}
fishParts.push(triangles([
  [-.23, 0, 0], [-.47, .145, .012], [-.39, 0, 0],
  [-.23, 0, 0], [-.39, 0, 0], [-.47, -.145, -.012]
], 0xa3d0c6));
fishParts.push(triangles([[.08, .065, 0], [-.13, .20, 0], [-.23, .055, 0]], 0xb0d8c4));
for (const side of [-1, 1]) {
  fishParts.push(triangles([[.11, -.02, side * .055], [-.07, -.035, side * .23], [-.12, -.055, side * .05]], 0xd6e2ba));
  const eye = new THREE.SphereGeometry(.023, 10, 8);
  eye.translate(.223, .033, side * .064);
  fishParts.push(preparePart(eye, 0x0e1f22));
  const iris = new THREE.SphereGeometry(.009, 8, 6);
  iris.translate(.229, .04, side * .080);
  fishParts.push(preparePart(iris, 0xfff0c8));
}
const fishGeo = mergeParts(fishParts);
const fishCount = 30;
const phases = new Float32Array(fishCount);
for (let i = 0; i < fishCount; i++) phases[i] = random() * Math.PI * 2;
fishGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));

const fishMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .05, side: THREE.DoubleSide });
fishMat.toneMapped = false;
fishMat.onBeforeCompile = shader => {
  shader.uniforms.uFishTime = timeU;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uFishTime;\nattribute float aPhase;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      float tail=1.0-smoothstep(-.46,.1,position.x);
      transformed.z+=sin(uFishTime*7.5+aPhase-position.x*9.0)*.07*tail*tail;`);
};
fishMat.customProgramCacheKey = () => 'cove-fish-dimensional';
const fish = new THREE.InstancedMesh(fishGeo, fishMat, fishCount);
fish.name = 'Three schools of reef fish';
fish.frustumCulled = false;
fish.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
scene.add(fish);

const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = shadowCanvas.height = 64;
const shadowContext = shadowCanvas.getContext('2d');
const shadowGradient = shadowContext.createRadialGradient(32, 32, 3, 32, 32, 32);
shadowGradient.addColorStop(0, 'rgba(11,36,30,.38)');
shadowGradient.addColorStop(.45, 'rgba(11,36,30,.20)');
shadowGradient.addColorStop(1, 'rgba(11,36,30,0)');
shadowContext.fillStyle = shadowGradient;
shadowContext.fillRect(0, 0, 64, 64);
const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, opacity: .34, depthWrite: false });
shadowMat.toneMapped = false;
const fishShadowGeo = new THREE.PlaneGeometry(1.15, .42);
fishShadowGeo.rotateX(-Math.PI / 2);
const fishShadows = new THREE.InstancedMesh(fishShadowGeo, shadowMat, fishCount);
fishShadows.frustumCulled = false;
scene.add(fishShadows);

const fishState = [];
const fishDummy = new THREE.Object3D();
for (let i = 0; i < fishCount; i++) {
  const member = Math.floor(i / 3);
  fishState.push({
    school: i % 3,
    phase: random() * .035,
    trail: Math.floor(member / 3) * .72,
    spread: (member % 3 - 1) * .48 + (random() - .5) * .10,
    scale: .85 + random() * .35,
    // Most fish follow the authored school path. A randomized subset gets a
    // gentle boid layer so the scene feels alive without losing composition.
    boid: random() < .72,
    anchor: new THREE.Vector3(),
    position: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    force: new THREE.Vector3(),
    initialized: false,
  });
  fish.setColorAt(i, new THREE.Color(i % 9 === 0 ? 0xf4d59a : 0xffffff));
}
fish.instanceColor.needsUpdate = true;
  return { fish, fishShadows, fishState, fishCount, fishDummy, shadowMat, shadowTexture };
}

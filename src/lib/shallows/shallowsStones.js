/* Shallows: Instanced stones. Split out of createShallows.js (pure move). Reads shared state from ctx. */
import * as THREE from 'three';
import { SETTINGS } from './shallowsConfig.js';
import { bedHeight } from './shallowsMeshUtils.js';

export function buildStones(ctx) {
  const { addCaustics, random, shadeContext, scene, bedShade } = ctx;
/* ==========================================================================
   Stones
   ========================================================================== */
function makeRockGeometry(radius) {
  const geo = new THREE.SphereGeometry(radius, 32, 20);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = .87 + .10 * Math.sin(v.x * 3.1) * Math.sin(v.z * 4.2 + v.y * 2.7) + .045 * Math.cos(v.x * 7.2 + v.z * 5.3) * Math.sin(v.y * 6.8);
    v.multiplyScalar(n);
    pos.setXYZ(i, v.x, v.y * 0.7, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

const rockColors = [0xb0a494, 0xa89d8c, 0xbfb19c, 0x959a92, 0xc7b8a0];
const rockMat = new THREE.MeshStandardMaterial({ roughness: .78, flatShading: false });
rockMat.toneMapped = false;
addCaustics(rockMat);
const rocks = new THREE.InstancedMesh(makeRockGeometry(1), rockMat, SETTINGS.rocks + 3);
rocks.name = 'Stones';
const rockTransform = new THREE.Object3D();
const rockColor = new THREE.Color();
let rockIndex = 0;
const rockObstacles = [];
function addRock(x, z, radius) {
  const or = radius * 1.2 + .22;
  rockObstacles.push({ x, z, radius: or, radius2: or * or });
  rockTransform.position.set(x, bedHeight(x, z) + radius * .28, z);
  rockTransform.rotation.set(random() * .6, random() * Math.PI * 2, random() * .5);
  rockTransform.scale.set(radius * (.85 + random() * .3), radius, radius * (.8 + random() * .4));
  rockTransform.updateMatrix();
  rocks.setMatrixAt(rockIndex, rockTransform.matrix);
  rocks.setColorAt(rockIndex++, rockColor.setHex(rockColors[Math.floor(random() * rockColors.length)]));
  const sx = (x / 40 + .5) * 1024, sy = (z / 40 + .5) * 1024;
  const size = radius * 1.35 / 40 * 1024;
  const shade = shadeContext.createRadialGradient(sx, sy, size * .15, sx, sy, size);
  shade.addColorStop(0, 'rgba(0, 0, 0, .24)');
  shade.addColorStop(.45, 'rgba(0, 0, 0, .12)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shadeContext.fillStyle = shade;
  shadeContext.fillRect(sx - size, sy - size, size * 2, size * 2);
}

for (let i = 0; i < SETTINGS.rocks; i++) {
  const a = random() * Math.PI * 2, r = 4.6 + random() * 7;
  addRock(Math.cos(a) * r, Math.sin(a) * r, .10 + Math.pow(random(), 2) * .75);
}
addRock(-4.8, .4, 1.55);
addRock(4.6, -2.8, 1.6);
addRock(-1.8, -5.0, 1.45);
rocks.instanceMatrix.needsUpdate = true;
rocks.instanceColor.needsUpdate = true;
rocks.computeBoundingSphere();
scene.add(rocks);
bedShade.needsUpdate = true;
  return { rockObstacles, rocks };
}

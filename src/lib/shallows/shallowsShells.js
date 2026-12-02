/* Shallows: Scallop shells and terracotta sea stars. Split out of createShallows.js (pure move). Reads shared state from ctx. */
import * as THREE from 'three';
import { bedHeight } from './shallowsMeshUtils.js';

export function buildShells(ctx) {
  const { random, scene } = ctx;
/* ==========================================================================
   Shells
   ========================================================================== */
function shellGeometry() {
  const verts = [], colors = [], c = new THREE.Color();
  const rings = 8, steps = 24;
  function point(r, a) {
    const angle = (a / steps - .5) * Math.PI * 1.22;
    const radius = r / rings;
    return [
      Math.sin(angle) * radius * .38,
      Math.sin(radius * Math.PI) * .105 + .014 * Math.cos(angle * 22) * radius,
      Math.cos(angle) * radius * .42,
    ];
  }
  function tri(a, b, d, shade) {
    verts.push(...a, ...b, ...d);
    c.setHex(shade);
    for (let k = 0; k < 3; k++) colors.push(c.r, c.g, c.b);
  }
  for (let r = 0; r < rings; r++) for (let a = 0; a < steps; a++) {
    const p = point(r, a), q = point(r + 1, a), v = point(r + 1, a + 1), w = point(r, a + 1);
    const tint = a % 4 < 2 ? 0xf6d0ac : 0xffeccb;
    tri(p, v, q, tint);
    tri(p, w, v, tint);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
const shellMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide });
shellMat.toneMapped = false;
const shells = new THREE.InstancedMesh(shellGeometry(), shellMat, 24);
shells.name = 'Ribbed scallop shells';
const propDummy = new THREE.Object3D();
for (let i = 0; i < 24; i++) {
  const a = random() * 6.283, r = 4.0 + random() * 4.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
  propDummy.position.set(x, bedHeight(x, z) + .025, z);
  propDummy.rotation.set(0, random() * 6.283, 0);
  propDummy.scale.setScalar(.55 + random() * .6);
  propDummy.updateMatrix();
  shells.setMatrixAt(i, propDummy.matrix);
}
scene.add(shells);

/* ==========================================================================
   Starfish
   ========================================================================== */
const starPositions = [];
const starPoint = (j, r) => {
  const a = j / 48 * Math.PI * 2, R = (.24 + .14 * Math.cos(a * 5)) * r;
  return [Math.cos(a) * R, .085 * Math.pow(1 - r, .6) + .018, Math.sin(a) * R];
};
for (let r = 0; r < 6; r++) for (let j = 0; j < 48; j++) {
  const a = starPoint(j, r / 6), b = starPoint(j, (r + 1) / 6), c = starPoint(j + 1, (r + 1) / 6), d = starPoint(j + 1, r / 6);
  starPositions.push(...a, ...c, ...b, ...a, ...d, ...c);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
starGeo.computeVertexNormals();
const starMat = new THREE.MeshStandardMaterial({ color: 0xe07a48, roughness: .94, side: THREE.DoubleSide });
starMat.toneMapped = false;
const stars = new THREE.InstancedMesh(starGeo, starMat, 6);
stars.name = 'Terracotta sea stars';
[[3.5, 3.2], [-4.1, 2.2], [5, -2], [-2.8, 5.6], [1.2, 5.1], [-5.5, -3]].forEach(([x, z], i) => {
  propDummy.position.set(x, bedHeight(x, z) + .04, z);
  propDummy.rotation.set(0, i * 1.7, 0);
  propDummy.scale.setScalar(.8 + random() * .5);
  propDummy.updateMatrix();
  stars.setMatrixAt(i, propDummy.matrix);
});
scene.add(stars);
  return { shells, stars };
}

/* Shallows: Geometry helpers, the terrain height function and the seeded random generator. Split out of createShallows.js; see that file for the wiring. */
import * as THREE from 'three';

/* ==========================================================================
   Geometry helpers
   ========================================================================== */
export function stretchEdges(geometry) {
  const pos = geometry.attributes.position;
  const stretch = n => Math.abs(n) <= 16 ? n : Math.sign(n) * (16 + Math.pow((Math.abs(n) - 16) / 4, 2) * 130);
  for (let i = 0; i < pos.count; i++) { pos.setX(i, stretch(pos.getX(i))); pos.setZ(i, stretch(pos.getZ(i))); }
}

export function preparePart(g, fallbackColor = 0xffffff) {
  let geo = g.index ? g.toNonIndexed() : g.clone();
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const count = geo.attributes.position.count;
  if (!geo.attributes.color) {
    const c = new THREE.Color(fallbackColor);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { arr[i*3] = c.r; arr[i*3+1] = c.g; arr[i*3+2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  }
  return geo;
}

export function mergeParts(parts, fallbackColor = 0xffffff) {
  const prepared = parts.map(p => preparePart(p, fallbackColor));
  let total = 0;
  for (const p of prepared) total += p.attributes.position.count;
  const pos = new Float32Array(total * 3);
  const nrm = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  let off = 0;
  for (const p of prepared) {
    pos.set(p.attributes.position.array, off * 3);
    nrm.set(p.attributes.normal.array, off * 3);
    col.set(p.attributes.color.array, off * 3);
    off += p.attributes.position.count;
    p.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return merged;
}

export function triangles(vertices, color) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices.flat(), 3));
  g.computeVertexNormals();
  return preparePart(g, color);
}
export function bedHeight(x, z) {
  return -.18 - .42 * Math.exp(-(x*x+z*z)/38) + 0.16 * Math.sin(x * 0.35) * Math.sin(z * 0.3)
       + 0.10 * Math.sin(x * 1.1 + 1.7) * Math.sin(z * 0.9 + 0.6);
}

export function makeRandom(seedValue) {
  let seed = seedValue;
  return function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

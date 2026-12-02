/* Shallows: Paper boat, its shadow and the Polyfork sailboat. Split out of createShallows.js (pure move). Reads shared state from ctx. */
import * as THREE from 'three';
import { createAsset as createPolyforkSailboat } from '../vendor/polyfork-sailboat.mjs';
import { triangles, mergeParts } from './shallowsMeshUtils.js';

export function buildBoatMesh(ctx) {
  const { scene, shadowMat } = ctx;
/* ==========================================================================
   Paper boat — bright pink
   ========================================================================== */
const boatParts = [];
{
  const bow = [0, .14, .9], stern = [0, .14, -.9], port = [-.43, .21, 0], starboard = [.43, .21, 0];
  const keel = [0, -.10, 0], frontKeel = [0, -.035, .63], rearKeel = [0, -.035, -.63];
  boatParts.push(triangles([bow, port, frontKeel, port, keel, frontKeel, port, rearKeel, keel, port, stern, rearKeel], 0xef8bb0));
  boatParts.push(triangles([bow, frontKeel, starboard, starboard, frontKeel, keel, starboard, keel, rearKeel, starboard, rearKeel, stern], 0xf9bcd0));
  boatParts.push(triangles([bow, [0, .035, 0], port, port, [0, .035, 0], stern, stern, [0, .035, 0], starboard, starboard, [0, .035, 0], bow], 0xe07ba0));
  boatParts.push(triangles([[0, .08, .59], [0, .76, -.08], [-.075, .10, -.55]], 0xffe0ec));
  boatParts.push(triangles([[0, .08, .59], [.045, .09, -.55], [0, .76, -.08]], 0xf0a8c4));
  boatParts.push(triangles([[.008, .64, -.05], [.008, .71, -.071], [.008, .58, .065]], 0xb8345e));
  boatParts.push(triangles([[0, .76, -.08], [0, .73, .18], [0, .65, -.06]], 0xd45a82));
}
const boatGeo = mergeParts(boatParts);
const boatMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: .74,
  side: THREE.DoubleSide,
  emissive: 0xf9c8d8,
  emissiveIntensity: .22,
});
boatMat.toneMapped = false;
const boat = new THREE.Mesh(boatGeo, boatMat);
boat.name = 'Pink folded paper boat';
scene.add(boat);
const boatShadowGeo = new THREE.PlaneGeometry(1.5, 2.6);
boatShadowGeo.rotateX(-Math.PI / 2);
const boatShadow = new THREE.Mesh(boatShadowGeo, shadowMat);
scene.add(boatShadow);

// A second, low-poly sailboat from Polyfork sits farther out in the pool.
// It complements the paper boat without replacing it: the paper boat carries
// the site's identity, while this one gives the water a small sense of scale.
const polyforkBoat = createPolyforkSailboat();
polyforkBoat.name = 'Polyfork low-poly sailboat';
polyforkBoat.scale.setScalar(4.6);
polyforkBoat.traverse(part => {
  if (part.isMesh) {
    part.castShadow = false;
    part.receiveShadow = false;
    part.frustumCulled = false;
  }
});
scene.add(polyforkBoat);
  return { boat, boatShadow, polyforkBoat };
}

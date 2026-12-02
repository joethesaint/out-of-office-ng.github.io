/* Shallows: Riverbed, its caustics and the foam noise texture. Split out of createShallows.js (pure move). Reads shared state from ctx. */
import * as THREE from 'three';
import { stretchEdges, bedHeight } from './shallowsMeshUtils.js';

export function buildBed(ctx) {
  const { timeU, waterLevelU, scene } = ctx;
/* ==========================================================================
   Riverbed
   ========================================================================== */
const shadeCanvas = document.createElement('canvas');
shadeCanvas.width = shadeCanvas.height = 1024;
const shadeContext = shadeCanvas.getContext('2d');
shadeContext.fillStyle = '#fff';
shadeContext.fillRect(0, 0, 1024, 1024);
const bedShade = new THREE.CanvasTexture(shadeCanvas);
bedShade.flipY = false;
function makeFoamNoise() {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const hash = (x, y, cells) => {
    let n = Math.imul((x % cells) + 37, 374761393) ^ Math.imul((y % cells) + 91, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  function noise(x, y, cells) {
    const px = x / size * cells, py = y / size * cells;
    const ix = Math.floor(px), iy = Math.floor(py);
    let u = px - ix, v = py - iy;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = hash(ix, iy, cells) * (1 - u) + hash(ix + 1, iy, cells) * u;
    const b = hash(ix, iy + 1, cells) * (1 - u) + hash(ix + 1, iy + 1, cells) * u;
    return a * (1 - v) + b * v;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    data[i] = Math.round(noise(x, y, 16) * 255);
    data[i + 1] = Math.round(noise(x, y, 64) * 255);
    data[i + 2] = Math.round(noise(x, y, 32) * 255);
    data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
const foamNoise = makeFoamNoise();
function addCaustics(mat, isBed = false) {
  mat.customProgramCacheKey = () => isBed ? 'bed-caustics-v10' : 'rock-caustics-v10';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeU;
    shader.uniforms.uWaterLevel = waterLevelU;
    if (isBed) shader.uniforms.tBedShade = { value: bedShade };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCausticPos;')
      .replace('#include <project_vertex>', `
        vec4 causticPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          causticPosition = instanceMatrix * causticPosition;
        #endif
        vCausticPos = (modelMatrix * causticPosition).xyz;
        #include <project_vertex>`);
    let frag = shader.fragmentShader
      .replace('#include <common>',
        '#include <common>\nuniform float uTime;\nuniform float uWaterLevel;\nvarying vec3 vCausticPos;\n' + (isBed ? 'uniform sampler2D tBedShade;\n' : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        float under = 1.0 - smoothstep(uWaterLevel - 0.05, uWaterLevel + 0.05, vCausticPos.y);
        vec2 cp = vCausticPos.xz * 2.0;
        float t = uTime * .65;
        float w1 = sin(cp.x * 1.3 + sin(cp.y * 1.6 + t) + t);
        float w2 = sin(cp.y * 1.5 + sin(cp.x * 1.2 - t * .8) - t);
        float c = pow(1.0 - abs(w1 * w2), 22.0);
        float depthBelow = max(uWaterLevel - vCausticPos.y, 0.0);
        diffuseColor.rgb += c * under * exp(-depthBelow * .18) * vec3(0.34, 0.40, 0.30);
        ${isBed ? 'diffuseColor.rgb *= texture2D(tBedShade, vCausticPos.xz / 40.0 + .5).r; float sandWave=sin(vCausticPos.z*17.0+sin(vCausticPos.x*.8)*1.9); float grain=fract(sin(dot(vCausticPos.xz,vec2(127.1,311.7)))*43758.5453); diffuseColor.rgb *= .96+.04*sandWave+.02*grain;' : `
        float wetBand = 1.0 - smoothstep(uWaterLevel + .02, uWaterLevel + .28, vCausticPos.y);
        diffuseColor.rgb *= mix(1.0, .72, wetBand);
        `}
      }`);
    if (!isBed) {
      frag = frag.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      {
        float wetBand = 1.0 - smoothstep(uWaterLevel + .02, uWaterLevel + .28, vCausticPos.y);
        roughnessFactor *= mix(1.0, .78, wetBand);
      }`);
    }
    shader.fragmentShader = frag;
  };
}

const bedGeo = new THREE.PlaneGeometry(40, 40, 96, 96);
bedGeo.rotateX(-Math.PI / 2);
stretchEdges(bedGeo);
{
  const pos = bedGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, bedHeight(pos.getX(i), pos.getZ(i)));
  bedGeo.computeVertexNormals();
}
const bedMat = new THREE.MeshStandardMaterial({ color: 0xf2e0bc, roughness: 0.94 });
bedMat.toneMapped = false;
addCaustics(bedMat, true);
scene.add(new THREE.Mesh(bedGeo, bedMat));
  return { bedShade, shadeContext, foamNoise, addCaustics };
}

// Luftbild (data/ortho/midtown.jpg) auf Boden und Daechern.
// Das Bild ist nordausgerichtet in Laenge/Breite; Laenge und Breite haengen linear von x und z ab (osm-geo.mjs),
// also auch die Bildkoordinaten: uv = u0 + ux * x + uz * z. Die Dachflaechen holen sich so im Shader ihr Stueck Bild.
import * as THREE from 'three';
import { toLatLon } from '../../scripts/osm-geo.mjs';
import meta from '../../data/ortho/midtown.json';
import imageUrl from '../../data/ortho/midtown.jpg?url';

// Das Luftbild enthaelt schon Tageslicht; zur Haelfte leuchtet es selbst, sonst bleibt es in der flachen Abendsonne fast schwarz
const SELF_LIGHT = 0.5;
const ROOF_SELF_LIGHT = 0.2; // Daecher leuchten weniger, sonst stechen sie gegen die Fassaden heraus
const ROOF_TINT = 0.55; // so viel Farbe des eigenen Gebaeudes bekommt das Dach (Details bleiben aus dem Luftbild)

const at = (x, z) => {
  const p = toLatLon(x, z);
  return [(p.lon - meta.west) / (meta.east - meta.west), (p.lat - meta.south) / (meta.north - meta.south)];
};
const [u0, v0] = at(0, 0);
const [u1, v1] = at(1, 0);
const [u2, v2] = at(0, 1);
export const UV = { u0, v0, ux: u1 - u0, vx: v1 - v0, uz: u2 - u0, vz: v2 - v0 };

// Bildkoordinaten (0..1, v = 0 unten = Sueden) fuer einen Punkt im Spiel
export const orthoUv = (x, z) => [UV.u0 + UV.ux * x + UV.uz * z, UV.v0 + UV.vx * x + UV.vz * z];

let texture = null;
export function orthoTexture(renderer) {
  if (texture) return texture;
  texture = new THREE.TextureLoader().load(imageUrl);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer?.capabilities.getMaxAnisotropy() ?? 1; // scharf auch bei flachem Blick
  return texture;
}

// Boden: Ebene mit Bildkoordinaten an den Ecken (linear, also exakt)
export function texturedGround(g, renderer) {
  const geometry = new THREE.PlaneGeometry(g.maxX - g.minX, g.maxZ - g.minZ);
  geometry.translate((g.minX + g.maxX) / 2, -(g.minZ + g.maxZ) / 2, 0); // nach dem Drehen: z = -y
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, ...orthoUv(pos.getX(i), -pos.getY(i))); // nach dem Drehen: z = -y
  const map = orthoTexture(renderer);
  const ground = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color(1, 1, 1).multiplyScalar(SELF_LIGHT) }));
  ground.rotation.x = -Math.PI / 2;
  return ground;
}

// Daecher: nach oben zeigende Flaechen der Gebaeude bekommen ihr Stueck Luftbild, Waende behalten die Farbe
export function addRoofs(material, renderer) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.orthoMap = { value: orthoTexture(renderer) };
    shader.uniforms.orthoUv = { value: new THREE.Vector3() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vOrthoUv;\nvarying float vUp;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec4 orthoWorld = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        vOrthoUv = vec2(${UV.u0}, ${UV.v0}) + vec2(${UV.ux}, ${UV.vx}) * orthoWorld.x + vec2(${UV.uz}, ${UV.vz}) * orthoWorld.z;
        vUp = normal.y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D orthoMap;\nvarying vec2 vOrthoUv;\nvarying float vUp;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 orthoColor = texture2D(orthoMap, vOrthoUv).rgb;
        if (vUp > 0.5) {
          float l = dot(orthoColor, vec3(0.299, 0.587, 0.114));
          orthoColor = mix(orthoColor, diffuseColor.rgb * (0.5 + l), ${ROOF_TINT}); // Helligkeit aus dem Bild, Farbe vom Gebaeude
          diffuseColor.rgb = orthoColor;
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif (vUp > 0.5) totalEmissiveRadiance += orthoColor * ${ROOF_SELF_LIGHT.toFixed(2)};`);
  };
  return material;
}

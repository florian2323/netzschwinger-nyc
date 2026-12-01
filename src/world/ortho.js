// Luftbilder (data/ortho/<name>.jpg, je eine Kachel, ORTHO_TILES in osm-geo.mjs) auf Boden und Daechern.
// Jedes Bild ist nordausgerichtet in Laenge/Breite; Laenge und Breite haengen linear von x und z ab (osm-geo.mjs),
// also auch die Bildkoordinaten: uv = u0 + ux * x + uz * z. Die Dachflaechen holen sich so im Shader ihr Stueck Bild.
import * as THREE from 'three';
import { toLatLon, ORTHO_TILES } from '../../scripts/osm-geo.mjs';

// alle Bilder aus data/ortho (Vite liest den Ordner beim Bauen)
const metas = import.meta.glob('../../data/ortho/*.json', { eager: true, import: 'default' });
const urls = import.meta.glob('../../data/ortho/*.jpg', { eager: true, query: '?url', import: 'default' });
const image = (name) => [metas[`../../data/ortho/${name}.json`], urls[`../../data/ortho/${name}.jpg`]];

// Das Luftbild enthaelt schon Tageslicht; zur Haelfte leuchtet es selbst, sonst bleibt es in der flachen Abendsonne fast schwarz
const SELF_LIGHT = 0.5;
const ROOF_SELF_LIGHT = 0.2; // Daecher leuchten weniger, sonst stechen sie gegen die Fassaden heraus
const ROOF_TINT = 0.55; // so viel Farbe des eigenen Gebaeudes bekommt das Dach (Details bleiben aus dem Luftbild)

function uvOf(meta) {
  const at = (x, z) => {
    const p = toLatLon(x, z);
    return [(p.lon - meta.west) / (meta.east - meta.west), (p.lat - meta.south) / (meta.north - meta.south)];
  };
  const [u0, v0] = at(0, 0);
  const [u1, v1] = at(1, 0);
  const [u2, v2] = at(0, 1);
  return { u0, v0, ux: u1 - u0, vx: v1 - v0, uz: u2 - u0, vz: v2 - v0 };
}
export const TILES = ORTHO_TILES.map((t) => ({ ...t, url: image(t.name)[1], uv: uvOf(image(t.name)[0]) }));

// Kachel, in der (x, z) liegt; ausserhalb des Bodens die naechste
export const tileAt = (x, z) => TILES.find((t) => x < t.maxX && z < t.maxZ && (x >= t.minX || t.minX === TILES[0].minX)) ?? TILES.at(-1);

// Bildkoordinaten (0..1, v = 0 unten = Sueden) fuer einen Punkt im Spiel, im Bild seiner Kachel (oder in tile)
export function orthoUv(x, z, tile = tileAt(x, z)) {
  const { uv } = tile;
  return [uv.u0 + uv.ux * x + uv.uz * z, uv.v0 + uv.vx * x + uv.vz * z];
}

const textures = new Map();
function orthoTexture(tile, renderer) {
  if (textures.has(tile.name)) return textures.get(tile.name);
  const texture = new THREE.TextureLoader().load(tile.url);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer?.capabilities.getMaxAnisotropy() ?? 1; // scharf auch bei flachem Blick
  textures.set(tile.name, texture);
  return texture;
}

// Boden: je Kachel eine Ebene mit Bildkoordinaten an den Ecken (linear, also exakt)
export function texturedGround(g, renderer) {
  const ground = new THREE.Group();
  for (const tile of TILES) {
    const [minX, maxX] = [Math.max(g.minX, tile.minX), Math.min(g.maxX, tile.maxX)];
    const [minZ, maxZ] = [Math.max(g.minZ, tile.minZ), Math.min(g.maxZ, tile.maxZ)];
    const geometry = new THREE.PlaneGeometry(maxX - minX, maxZ - minZ);
    geometry.translate((minX + maxX) / 2, -(minZ + maxZ) / 2, 0); // nach dem Drehen: z = -y
    const pos = geometry.attributes.position;
    const uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, ...orthoUv(pos.getX(i), -pos.getY(i), tile));
    const map = orthoTexture(tile, renderer);
    const plane = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color(1, 1, 1).multiplyScalar(SELF_LIGHT) }));
    plane.rotation.x = -Math.PI / 2;
    plane.receiveShadow = true;
    ground.add(plane);
  }
  return ground;
}

// Daecher: nach oben zeigende Flaechen der Gebaeude bekommen ihr Stueck Luftbild, Waende behalten die Farbe.
// Ein Material je Kachel (das Gebaeudestueck nimmt das Material seiner Kachel, buildings.js): Bild und Bildkoordinaten
// kommen als Uniforms, der Shader ist fuer alle Kacheln derselbe (sonst je Kachel ein Shader; und mehr als etwa
// 16 Bilder in einem Shader kann die Grafikkarte nicht).
export function addRoofs(material, tile, renderer) {
  const before = material.onBeforeCompile;
  const { uv } = tile;
  material.onBeforeCompile = (shader, r) => {
    before?.(shader, r);
    Object.assign(shader.uniforms, {
      orthoMap: { value: orthoTexture(tile, renderer) },
      orthoUv0: { value: new THREE.Vector2(uv.u0, uv.v0) },
      orthoUvX: { value: new THREE.Vector2(uv.ux, uv.vx) },
      orthoUvZ: { value: new THREE.Vector2(uv.uz, uv.vz) },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
uniform vec2 orthoUv0, orthoUvX, orthoUvZ;
varying vec2 vOrthoUv;
varying float vUp;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec4 orthoWorld = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        vOrthoUv = orthoUv0 + orthoUvX * orthoWorld.x + orthoUvZ * orthoWorld.z;
        vUp = normal.y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D orthoMap;
varying vec2 vOrthoUv;
varying float vUp;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 orthoColor = texture2D(orthoMap, vOrthoUv).rgb;
        if (vUp > 0.5) {
          float l = dot(orthoColor, vec3(0.299, 0.587, 0.114));
          orthoColor = mix(orthoColor, diffuseColor.rgb * (0.5 + l), ${ROOF_TINT}); // Helligkeit aus dem Bild, Farbe vom Gebaeude
          diffuseColor.rgb = orthoColor;
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (vUp > 0.5) totalEmissiveRadiance += orthoColor * ${ROOF_SELF_LIGHT.toFixed(2)};`);
  };
  return material;
}

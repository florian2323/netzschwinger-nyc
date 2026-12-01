// Luftbilder (data/ortho/<name>.jpg, je ein Streifen entlang z, ORTHO_TILES in osm-geo.mjs) auf Boden und Daechern.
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

// Kachel, in der (x, z) liegt; Kacheln liegen zeilenweise (osm-geo.mjs). Genau so waehlt auch der Shader in addRoofs.
export const tileAt = (x, z) => TILES.find((t) => x < t.maxX && z < t.maxZ) ?? TILES.at(-1);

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

// Daecher: nach oben zeigende Flaechen der Gebaeude bekommen ihr Stueck Luftbild, Waende behalten die Farbe
export function addRoofs(material, renderer) {
  const before = material.onBeforeCompile;
  // je Kachel ein Bild; das Dach nimmt das Bild der Kachel, in der es liegt (Reihenfolge wie tileAt)
  const uvLines = TILES.map((t, i) => `vOrthoUv${i} = vec2(${t.uv.u0}, ${t.uv.v0}) + vec2(${t.uv.ux}, ${t.uv.vx}) * orthoWorld.x + vec2(${t.uv.uz}, ${t.uv.vz}) * orthoWorld.z;`).join('\n');
  const varyings = TILES.map((_, i) => `varying vec2 vOrthoUv${i};`).join('\n');
  const pick = TILES.map((t, i) => (i < TILES.length - 1 ? `vOrthoXZ.x < ${t.maxX.toFixed(1)} && vOrthoXZ.y < ${t.maxZ.toFixed(1)} ? texture2D(orthoMap${i}, vOrthoUv${i}).rgb : ` : `texture2D(orthoMap${i}, vOrthoUv${i}).rgb`)).join('');
  material.onBeforeCompile = (shader, r) => {
    before?.(shader, r);
    TILES.forEach((t, i) => { shader.uniforms[`orthoMap${i}`] = { value: orthoTexture(t, renderer) }; });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
${varyings}
varying vec2 vOrthoXZ;
varying float vUp;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec4 orthoWorld = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        ${uvLines}
        vOrthoXZ = orthoWorld.xz;
        vUp = normal.y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
${TILES.map((_, i) => `uniform sampler2D orthoMap${i};`).join('\n')}
${varyings}
varying vec2 vOrthoXZ;
varying float vUp;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 orthoColor = ${pick};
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

// Luftbilder (data/ortho/<name>.jpg, je eine Kachel, ORTHO_TILES in osm-geo.mjs) auf Boden und Daechern.
// Jedes Bild ist nordausgerichtet in Laenge/Breite; Laenge und Breite haengen linear von x und z ab (osm-geo.mjs),
// also auch die Bildkoordinaten: uv = u0 + ux * x + uz * z. Die Dachflaechen holen sich so im Shader ihr Stueck Bild.
// Speicher: Je Kachel gibt es eine kleine Vorschau (<name>.klein.jpg, immer geladen) und ein scharfes Bild, das nur
// in der Naehe der Kamera geladen und weiter weg wieder freigegeben wird (updateOrtho).
import * as THREE from 'three';
import { toLatLon, ORTHO_TILES } from '../../scripts/osm-geo.mjs';

// alle Bilder aus data/ortho (Vite liest den Ordner beim Bauen; geladen wird erst, wenn ein Bild gebraucht wird)
const metas = import.meta.glob('../../data/ortho/*.json', { eager: true, import: 'default' });
const urls = import.meta.glob('../../data/ortho/*.jpg', { eager: true, query: '?url', import: 'default' });

// Das Luftbild enthaelt schon Tageslicht; zur Haelfte leuchtet es selbst, sonst bleibt es in der flachen Abendsonne fast schwarz
const SELF_LIGHT = 0.5;
const ROOF_SELF_LIGHT = 0.2; // Daecher leuchten weniger, sonst stechen sie gegen die Fassaden heraus
const ROOF_TINT = 0.55; // so viel Farbe des eigenen Gebaeudes bekommt das Dach (Details bleiben aus dem Luftbild)
export const SHARP_DISTANCE = 1500; // m: naeher an der Kachel laedt das scharfe Bild (130 bis 160 MB statt 460 MB Grafikspeicher)
export const SHARP_KEEP = 500; // m Spielraum, bevor es wieder freigegeben wird (kein Hin und Her an der Grenze)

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
const image = (name) => ({ url: urls[`../../data/ortho/${name}.jpg`], uv: uvOf(metas[`../../data/ortho/${name}.json`]) });
export const TILES = ORTHO_TILES.map((t) => ({ ...t, sharp: image(t.name), small: image(`${t.name}.klein`), uv: image(t.name).uv }));

// Kachel, in der (x, z) liegt; ausserhalb des Bodens die naechste
export const tileAt = (x, z) => TILES.find((t) => x < t.maxX && z < t.maxZ && (x >= t.minX || t.minX === TILES[0].minX)) ?? TILES.at(-1);

// Bildkoordinaten (0..1, v = 0 unten = Sueden) fuer einen Punkt im Spiel, im Bild seiner Kachel (scharf; oder uv eines anderen Bildes)
export function orthoUv(x, z, tile = tileAt(x, z), uv = tile.uv) {
  return [uv.u0 + uv.ux * x + uv.uz * z, uv.v0 + uv.vx * x + uv.vz * z];
}

// Abstand eines Punkts zur Kachel (0, wenn er darin liegt)
export const tileDistance = (t, x, z) => Math.hypot(Math.max(t.minX - x, 0, x - t.maxX), Math.max(t.minZ - z, 0, z - t.maxZ));

// Reine Funktion: welche Kacheln sollen scharf sein? Nah heran: ja; weit weg: nein; dazwischen bleibt es, wie es ist.
export function wantSharp(tiles, x, z, isSharp) {
  return tiles.map((t, i) => {
    const d = tileDistance(t, x, z);
    return d < SHARP_DISTANCE || (isSharp[i] && d < SHARP_DISTANCE + SHARP_KEEP);
  });
}

// Laufzeit je Kachel: gemeinsame Uniforms fuer alle Materialien der Kachel (Bild und Bildkoordinaten), Bodenebene, Texturen
let renderer = null;
const states = new Map();
function load(url, onLoad) {
  const texture = new THREE.TextureLoader().load(url, onLoad);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer?.capabilities.getMaxAnisotropy() ?? 1; // scharf auch bei flachem Blick
  return texture;
}
function stateOf(tile) {
  if (!states.has(tile.name)) {
    const small = load(tile.small.url);
    const uv = tile.small.uv;
    states.set(tile.name, {
      tile, small, sharp: null, planes: [],
      uniforms: {
        orthoMap: { value: small },
        orthoUv0: { value: new THREE.Vector2(uv.u0, uv.v0) },
        orthoUvX: { value: new THREE.Vector2(uv.ux, uv.vx) },
        orthoUvZ: { value: new THREE.Vector2(uv.uz, uv.vz) },
      },
    });
  }
  return states.get(tile.name);
}

// Bild einer Kachel wechseln: Uniforms der Daecher und Bodenebene (Textur und Bildkoordinaten an den Ecken)
function show(state, texture, uv) {
  const u = state.uniforms;
  u.orthoMap.value = texture;
  u.orthoUv0.value.set(uv.u0, uv.v0);
  u.orthoUvX.value.set(uv.ux, uv.vx);
  u.orthoUvZ.value.set(uv.uz, uv.vz);
  for (const plane of state.planes) {
    const pos = plane.geometry.attributes.position;
    const attr = plane.geometry.attributes.uv;
    for (let i = 0; i < pos.count; i++) attr.setXY(i, ...orthoUv(pos.getX(i), -pos.getY(i), state.tile, uv)); // nach dem Drehen: z = -y
    attr.needsUpdate = true;
    plane.material.map = plane.material.emissiveMap = texture;
  }
}

// Je Bild aufrufen (kostet kaum etwas): scharfe Bilder in der Naehe laden, ferne freigeben (Grafikspeicher)
export function updateOrtho(at) {
  const list = [...states.values()];
  const want = wantSharp(list.map((s) => s.tile), at.x, at.z, list.map((s) => s.sharp !== null));
  list.forEach((s, i) => {
    if (want[i] && !s.sharp) {
      const texture = load(s.tile.sharp.url, () => {
        if (s.sharp === texture) show(s, texture, s.tile.sharp.uv); // erst zeigen, wenn geladen (sonst kurz schwarz)
      });
      s.sharp = texture;
    } else if (!want[i] && s.sharp) {
      show(s, s.small, s.tile.small.uv);
      s.sharp.dispose();
      s.sharp = null;
    }
  });
}

// Wie viele Kacheln gerade scharf sind (zum Pruefen im Browser)
export const sharpCount = () => [...states.values()].filter((s) => s.sharp).length;

// Boden: je Kachel eine Ebene mit Bildkoordinaten an den Ecken (linear, also exakt)
export function texturedGround(g, r) {
  renderer = r;
  const ground = new THREE.Group();
  for (const tile of TILES) {
    const state = stateOf(tile);
    const [minX, maxX] = [Math.max(g.minX, tile.minX), Math.min(g.maxX, tile.maxX)];
    const [minZ, maxZ] = [Math.max(g.minZ, tile.minZ), Math.min(g.maxZ, tile.maxZ)];
    const geometry = new THREE.PlaneGeometry(maxX - minX, maxZ - minZ);
    geometry.translate((minX + maxX) / 2, -(minZ + maxZ) / 2, 0); // nach dem Drehen: z = -y
    const plane = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ emissive: new THREE.Color(1, 1, 1).multiplyScalar(SELF_LIGHT) }));
    plane.rotation.x = -Math.PI / 2;
    plane.receiveShadow = true;
    state.planes.push(plane);
    show(state, state.small, tile.small.uv);
    ground.add(plane);
  }
  return ground;
}

// Daecher: nach oben zeigende Flaechen der Gebaeude bekommen ihr Stueck Luftbild, Waende behalten die Farbe.
// Ein Material je Kachel (das Gebaeudestueck nimmt das Material seiner Kachel, buildings.js): Bild und Bildkoordinaten
// kommen als gemeinsame Uniforms der Kachel, der Shader ist fuer alle Kacheln derselbe (sonst je Kachel ein Shader;
// und mehr als etwa 16 Bilder in einem Shader kann die Grafikkarte nicht).
export function addRoofs(material, tile, r) {
  renderer ??= r;
  const before = material.onBeforeCompile;
  const state = stateOf(tile);
  material.onBeforeCompile = (shader, gl) => {
    before?.(shader, gl);
    Object.assign(shader.uniforms, state.uniforms);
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

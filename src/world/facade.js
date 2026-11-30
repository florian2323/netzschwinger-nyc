// Fassaden je Gebaeude: Wandfarbe, Stockwerkhoehe und Glasanteil (Groesse der Fenster) aus Baujahr, Nutzung und Stockwerken.
// Drei Varianten zur Wahl (Geschmack: Florian), umschaltbar ueber die Adresse: ?fassade=a | b | c
import * as THREE from 'three';

const DEFAULT_FLOOR = 3.6; // m, wenn die Stockwerkzahl fehlt
const hash = (id) => { let h = 0; for (const c of id.replace(/-\d+$/, '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 1000) / 1000; };

const BRICK = [0x9a5a44, 0x8a4e3c, 0xa86a4e]; // Backstein, leicht verschieden
const LIMESTONE = 0xcdbb9a; // Kalkstein
const BROWNSTONE = 0x6e4a3a;
const CONCRETE = 0xb8b2a8;
const GLASS_TOWER = 0x5d7290; // blaugraues Glas

export const STYLES = {
  // A: nach Baujahr: Altbau Backstein/Kalkstein, Nachkriegszeit Beton, ab 1980 Glas
  a: { name: 'Nach Baujahr', pick: (b, h) => {
    const y = b.year ?? 1930;
    if (y < 1940) return h < 0.45 ? [BRICK[Math.floor(h * 6.6) % 3], 0.15] : h < 0.8 ? [LIMESTONE, 0.2] : [BROWNSTONE, 0.15];
    if (y < 1980) return [CONCRETE, 0.35];
    return [GLASS_TOWER, 0.85];
  } },
  // B: ruhig: ein heller Steinton mit leichter Abweichung je Gebaeude, Fenstergroesse nach Baujahr
  b: { name: 'Ruhig', pick: (b, h) => [new THREE.Color(0xc9b9a0).multiplyScalar(0.92 + 0.16 * h), (b.year ?? 1930) < 1980 ? 0.2 : 0.7] },
  // C: nach Nutzung: Bueros Glas, Wohnhaeuser Backstein, Hotels Sandstein, Laeden Terrakotta
  c: { name: 'Nach Nutzung', pick: (b, h) => ({
    office: [GLASS_TOWER, 0.75], residential: [BRICK[Math.floor(h * 3) % 3], 0.2], hotel: [0xd2c2a4, 0.35], retail: [0xb07a5a, 0.4],
  })[b.use] ?? [0xa8a49c, 0.3] },
};

export function styleFromUrl() {
  const key = new URLSearchParams(globalThis.location?.search ?? '').get('fassade');
  return STYLES[key] ? key : 'a';
}

// Setzt je Instanz Farbe (instanceColor) und aFacade = (Stockwerkhoehe, Glasanteil); Reihenfolge wie list
export function applyFacades(mesh, list, key = 'a') {
  const style = STYLES[key];
  const facade = new Float32Array(list.length * 2);
  const color = new THREE.Color();
  list.forEach((b, i) => {
    const [c, glass] = style.pick(b, hash(b.id));
    mesh.setColorAt(i, color.set(c));
    const floor = b.floors > 0 ? Math.min(6, Math.max(2.8, ((b.base ?? 0) + b.height) / b.floors)) : DEFAULT_FLOOR;
    facade.set([floor, glass], i * 2);
  });
  mesh.instanceColor.needsUpdate = true;
  mesh.geometry.setAttribute('aFacade', new THREE.InstancedBufferAttribute(facade, 2));
  return mesh;
}

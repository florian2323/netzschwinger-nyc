// Fassaden je Gebaeude: Wandfarbe, Stockwerkhoehe und Glasanteil aus Baujahr, Nutzung und Stockwerken.
// Glasanteil ueber 0,8 = Glasfassade: spiegelt den Himmel und glitzert (windows.js).
// Farbwahl (kraeftig): siehe TASKS.md, Geschmacksentscheidungen.
import * as THREE from 'three';

const DEFAULT_FLOOR = 3.6; // m, wenn die Stockwerkzahl fehlt
const NO_WINDOWS = 10000; // m Stockwerkhoehe: alles liegt im Erdgeschoss-Sockel, der keine Fenster hat (windows.js)
const BRIDGE = 0xb8b0a0; // Brueckentuerme und Denkmaeler: heller Stein
const PLAIN = new Set(['bridge', 'monument']); // ohne Fenster, heller Stein
const hash = (id) => { let h = 0; for (const c of id.replace(/-\d+$/, '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 1000) / 1000; };
const pick = (list, h) => list[Math.floor(h * list.length) % list.length];

const GLASS = [0x2f6fc0, 0x1f9a9a, 0xb08a3a, 0xa8b8cc, 0x2a4fa0]; // tiefes Blau, Tuerkis, Gold, Silber, Dunkelblau
const MODERN = [0xa0a8b0, 0xd0ccc4, 0x7f8a96]; // Granit, Beton
const STONE = [0xf2e2b8, 0xfaf3e0, 0xe8b878, 0xffffff]; // Kalkstein, Creme, Terrakotta, Weiss
const BRICK = [0xc0482e, 0xa83a26, 0xd2703e, 0x8c3a2a, 0xb85a3a]; // leuchtender Backstein

// Nach Baujahr und Nutzung: Glastuerme ab 1980 (Bueros ab 1955), Art-Deco-Hochhaeuser in Stein, Wohnhaeuser in Backstein
export function pickFacade(b, h) {
  const y = b.year ?? 1930;
  const office = b.use === 'office' || b.use === 'hotel';
  if (y >= 1980 || (office && y >= 1955)) return [pick(GLASS, h), 0.92];
  if (y >= 1940) return [pick(MODERN, h), 0.4];
  if (office || b.use === 'retail') return [pick(STONE, h), 0.25];
  return [pick(BRICK, h), 0.18];
}

// Setzt je Instanz Farbe (instanceColor) und aFacade = (Stockwerkhoehe, Glasanteil); city aus buildings.js, list wie dort
export function applyFacades(city, list) {
  for (const mesh of city.children) applyToMesh(mesh, mesh.userData.indices.map((i) => list[i]));
  return city;
}

function applyToMesh(mesh, list) {
  const facade = new Float32Array(list.length * 2);
  const color = new THREE.Color();
  list.forEach((b, i) => {
    const [c, glass] = PLAIN.has(b.use) ? [BRIDGE, 0] : pickFacade(b, hash(b.id));
    mesh.setColorAt(i, color.set(c));
    const floor = PLAIN.has(b.use) ? NO_WINDOWS : b.floors > 0 ? Math.min(6, Math.max(2.8, ((b.base ?? 0) + b.height) / b.floors)) : DEFAULT_FLOOR;
    facade.set([floor, glass], i * 2);
  });
  mesh.instanceColor.needsUpdate = true;
  mesh.geometry.setAttribute('aFacade', new THREE.InstancedBufferAttribute(facade, 2));
}

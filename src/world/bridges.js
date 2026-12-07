// Bruecken (data/bridges/bridges.json, scripts/bridges-convert.mjs): Fahrbahn als schraege Platten entlang der Achse,
// bei Haengebruecken Tragseile von Turmspitze zu Turmspitze mit senkrechten Haengern. Nur Grafik; Tuerme und Widerlager
// sind Quader in der Gebaeudeliste (city.js) und haben dort ihre Physik.
import * as THREE from 'three';

const DECK = 4; // m dick
const TRUSS = 14; // m: Auslegerbruecke (Queensboro) als hoher Fachwerktraeger
const CABLE_RADIUS = 0.7; // m
const SAG_ABOVE_DECK = 4; // m: so tief haengt das Tragseil in der Mitte ueber der Fahrbahn
const HANGER_STEP = 12; // m zwischen zwei Haengern
const ANCHOR_HEIGHT = 12; // m: hier enden die Seile an den Bruckenenden (Widerlager)

// Queensboro (3 km, Task 145) und Williamsburg (4 km, Task 149) dunkel und ohne Dunst, damit sie vom Empire State Building
// auffallen. Williamsburg dazu mit dickeren Seilen und hoeherer Fahrbahnkante (nach unten).
export const isBold = (bridge) => bridge.name === 'Williamsburg Bridge';
const BOLD = { deck: 9, cable: 2.2 }; // m
const darkColor = (bridge) => (bridge.cantilever ? 0x143a52 : isBold(bridge) ? 0x4a1710 : null);
export const bridgeMaterial = (bridge) => new THREE.MeshStandardMaterial(
  darkColor(bridge) === null ? { color: bridge.color, roughness: 0.8 } : { color: darkColor(bridge), roughness: 0.8, fog: false });

const v3 = (p, y = p.y) => new THREE.Vector3(p.x, y, p.z);

// Hoehe der Fahrbahn an einem Punkt der Achse (linear zwischen den Stuetzpunkten aus bridges.json)
function deckY(deck, x, z) {
  const along = (p) => Math.hypot(p.x - deck[0].x, p.z - deck[0].z);
  const s = Math.hypot(x - deck[0].x, z - deck[0].z);
  for (let i = 1; i < deck.length; i++) {
    const a = along(deck[i - 1]);
    const b = along(deck[i]);
    if (s <= b || i === deck.length - 1) return deck[i - 1].y + (deck[i].y - deck[i - 1].y) * Math.min(1, Math.max(0, (s - a) / (b - a || 1)));
  }
  return 0;
}

// Tragseil einer Seite: Endpunkt, Turm, Durchhang, Turm, Endpunkt (Parabeln je Feld)
export function cablePoints(bridge, side) {
  const [t1, t2] = bridge.towers;
  const dx = t2.x - t1.x;
  const dz = t2.z - t1.z;
  const len = Math.hypot(dx, dz);
  const off = { x: (-dz / len) * side, z: (dx / len) * side }; // quer zur Achse
  const shift = (p, y) => new THREE.Vector3(p.x + off.x, y, p.z + off.z);
  const ends = [bridge.deck[0], bridge.deck.at(-1)];
  const low = bridge.deck[1].y + SAG_ABOVE_DECK;
  const pts = [];
  const span = (a, b, ya, yb, yMid, n) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const base = ya + (yb - ya) * t;
      const sag = (yMid - (ya + yb) / 2) * 4 * t * (1 - t); // Parabel durch Mitte
      pts.push(shift({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, base + sag));
    }
  };
  span(ends[0], t1, ANCHOR_HEIGHT, t1.top, (ANCHOR_HEIGHT + t1.top) / 2 - 8, 12);
  pts.pop();
  span(t1, t2, t1.top, t2.top, low, 40);
  pts.pop();
  span(t2, ends[1], t2.top, ANCHOR_HEIGHT, (ANCHOR_HEIGHT + t2.top) / 2 - 8, 12);
  return pts;
}

export function createBridges(list) {
  const group = new THREE.Group();
  for (const bridge of list) {
    const material = bridgeMaterial(bridge);
    const thick = bridge.cantilever ? TRUSS : isBold(bridge) ? BOLD.deck : DECK;
    // Fahrbahn: eine Platte je Abschnitt, Oberkante auf der Hoehe aus den Daten
    for (let i = 1; i < bridge.deck.length; i++) {
      const a = v3(bridge.deck[i - 1], bridge.deck[i - 1].y - thick / 2);
      const b = v3(bridge.deck[i], bridge.deck[i].y - thick / 2);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(bridge.width, thick, a.distanceTo(b)), material);
      slab.position.copy(a).add(b).multiplyScalar(0.5);
      slab.lookAt(b);
      slab.castShadow = slab.receiveShadow = true;
      group.add(slab);
    }
    if (bridge.towers.length !== 2) continue;
    const hangers = [];
    for (const side of [-1, 1]) {
      const pts = cablePoints(bridge, side * (bridge.width / 2 - 1));
      const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, isBold(bridge) ? BOLD.cable : CABLE_RADIUS, 6), material);
      cable.castShadow = true;
      group.add(cable);
      // Haenger: senkrecht vom Seil zur Fahrbahn
      for (let i = 1; i < pts.length; i++) {
        const n = Math.floor(pts[i - 1].distanceTo(pts[i]) / HANGER_STEP);
        for (let k = 0; k < n; k++) {
          const p = pts[i - 1].clone().lerp(pts[i], k / n);
          const y = deckY(bridge.deck, p.x, p.z);
          if (p.y - y > 2) hangers.push(p.x, p.y, p.z, p.x, y, p.z);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(hangers, 3));
    group.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: darkColor(bridge) ?? bridge.color, fog: darkColor(bridge) === null })));
  }
  return group;
}

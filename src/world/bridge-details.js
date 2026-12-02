// Brueckendetails (Variante b, ?bruecke=a fuer schlicht): Steintuerme der Brooklyn Bridge mit gotischen Doppelboegen,
// Gelaender an der Fahrbahn, Fachwerk unter der Fahrbahn der Haengebruecken, abends Lichter entlang der Tragseile.
// Nur Grafik. Die Physik der Tuerme bleibt bei den Quadern aus der Gebaeudeliste; unter dem neuen Turm werden sie
// unsichtbar gezeichnet (hideBlocks), sonst stuenden sie in den Boegen.
import * as THREE from 'three';
import { cablePoints } from './bridges.js';

export function bridgeStyleFromUrl() {
  return new URLSearchParams(globalThis.location?.search ?? '').get('bruecke') === 'a' ? 'a' : 'b';
}

const GOTHIC = ['Brooklyn Bridge']; // Tuerme mit Spitzboegen
const TOWER_REACH = 30; // m: Quader so nah an der Turmmitte gehoeren zum Turm
const RAIL_HEIGHT = 1.2; // m
const TRUSS_DEPTH = 6; // m unter der Fahrbahnplatte
const TRUSS_STEP = 8; // m je Fachwerkfeld
const LIGHT_STEP = 15; // m zwischen zwei Lichtern am Seil
const DECK = 4; // m, wie bridges.js

const axisOf = (b) => {
  const [t1, t2] = b.towers;
  const len = Math.hypot(t2.x - t1.x, t2.z - t1.z);
  return { ax: (t2.x - t1.x) / len, az: (t2.z - t1.z) / len };
};

// Quader eines Turms: alle Stuetzen-Quader nahe der Turmmitte
export function towerBlocks(supports, tower) {
  return supports.filter((s) => Math.hypot(s.x - tower.x, s.z - tower.z) < TOWER_REACH);
}

// Ausdehnung der Quader quer zur und entlang der Achse
function extent(blocks, tower, { ax, az }) {
  let cross = 0;
  let along = 0;
  for (const s of blocks) {
    for (const [dx, dz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      const x = s.x + (dx * s.width) / 2 - tower.x;
      const z = s.z + (dz * s.depth) / 2 - tower.z;
      along = Math.max(along, Math.abs(x * ax + z * az));
      cross = Math.max(cross, Math.abs(-x * az + z * ax));
    }
  }
  return { cross: cross * 2, along: along * 2 };
}

// Turmansicht: Rechteck mit zwei Spitzboegen, von der Fahrbahn bis etwa drei Viertel der Hoehe darueber
function gothicShape(width, height, deck) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0).lineTo(width / 2, 0).lineTo(width / 2, height).lineTo(-width / 2, height).closePath();
  const w = width * 0.27;
  const top = deck + (height - deck) * 0.72;
  const spring = top - w * 0.75;
  for (const c of [-width * 0.22, width * 0.22]) {
    const hole = new THREE.Path();
    hole.moveTo(c - w / 2, deck - 3).lineTo(c + w / 2, deck - 3).lineTo(c + w / 2, spring)
      .quadraticCurveTo(c + w / 2, top - w * 0.15, c, top)
      .quadraticCurveTo(c - w / 2, top - w * 0.15, c - w / 2, spring).closePath();
    shape.holes.push(hole);
  }
  return shape;
}

function gothicTower(bridge, tower, blocks, material) {
  const axis = axisOf(bridge);
  const { cross, along } = extent(blocks, tower, axis);
  const geo = new THREE.ExtrudeGeometry(gothicShape(cross + 0.6, tower.top, bridge.deck[1].y), { depth: along + 0.6, bevelEnabled: false });
  geo.translate(0, 0, -(along + 0.6) / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(tower.x, 0, tower.z);
  mesh.rotation.y = Math.atan2(axis.ax, axis.az); // lokale z-Achse entlang der Bruecke
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Gelaender auf beiden Seiten jeder Fahrbahnplatte
function rails(bridge, material, group) {
  for (let i = 1; i < bridge.deck.length; i++) {
    const a = bridge.deck[i - 1];
    const b = bridge.deck[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    const flat = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const off = { x: -(b.z - a.z) / flat, z: (b.x - a.x) / flat };
    for (const side of [-1, 1]) {
      const d = side * (bridge.width / 2 - 0.2);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, RAIL_HEIGHT, len), material);
      rail.position.set((a.x + b.x) / 2 + off.x * d, (a.y + b.y) / 2 + RAIL_HEIGHT / 2, (a.z + b.z) / 2 + off.z * d);
      rail.lookAt(b.x + off.x * d, b.y + RAIL_HEIGHT / 2, b.z + off.z * d);
      group.add(rail);
    }
  }
}

// Fachwerk: Zickzack-Streben und Untergurt unter beiden Fahrbahnraendern (Haengebruecken; Queensboro ist schon ein Fachwerk)
function truss(bridge, lines) {
  for (let i = 1; i < bridge.deck.length; i++) {
    const a = bridge.deck[i - 1];
    const b = bridge.deck[i];
    const flat = Math.hypot(b.x - a.x, b.z - a.z);
    if (a.y < 5 && b.y < 5) continue; // am Ufer liegt die Fahrbahn auf
    const off = { x: -(b.z - a.z) / flat, z: (b.x - a.x) / flat };
    const n = Math.max(1, Math.round(flat / TRUSS_STEP));
    for (const side of [-1, 1]) {
      const d = side * (bridge.width / 2 - 0.5);
      const at = (t, down) => [a.x + (b.x - a.x) * t + off.x * d, a.y + (b.y - a.y) * t - DECK - down, a.z + (b.z - a.z) * t + off.z * d];
      for (let k = 0; k < n; k++) {
        const t0 = k / n;
        const t1 = (k + 1) / n;
        lines.push(...at(t0, 0), ...at((t0 + t1) / 2, TRUSS_DEPTH)); // Strebe nach unten
        lines.push(...at((t0 + t1) / 2, TRUSS_DEPTH), ...at(t1, 0)); // Strebe nach oben
        lines.push(...at(t0, TRUSS_DEPTH), ...at(t1, TRUSS_DEPTH)); // Untergurt
      }
    }
  }
}

// Lichter entlang der Tragseile
function cableLights(bridge, spots) {
  for (const side of [-1, 1]) {
    const pts = cablePoints(bridge, side * (bridge.width / 2 - 1));
    let left = 0;
    for (let i = 1; i < pts.length; i++) {
      const seg = pts[i - 1].distanceTo(pts[i]);
      for (let s = left; s < seg; s += LIGHT_STEP) spots.push(pts[i - 1].clone().lerp(pts[i], s / seg));
      left = (left - seg) % LIGHT_STEP;
      if (left < 0) left += LIGHT_STEP;
    }
  }
}

// evening: Lichter an den Seilen zeigen (nur bei ?licht=abend)
export function createBridgeDetails(bridges, supports, evening) {
  const group = new THREE.Group();
  const hidden = [];
  const lines = [];
  const spots = [];
  for (const bridge of bridges) {
    const material = new THREE.MeshStandardMaterial({ color: bridge.color, roughness: 0.8 });
    rails(bridge, material, group);
    if (bridge.towers.length !== 2) continue;
    if (!bridge.cantilever) truss(bridge, lines);
    if (evening) cableLights(bridge, spots);
    if (!GOTHIC.includes(bridge.name)) continue;
    for (const tower of bridge.towers) {
      const blocks = towerBlocks(supports, tower);
      hidden.push(...blocks.map((b) => b.id));
      group.add(gothicTower(bridge, tower, blocks, material));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  group.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x8a8578 })));
  if (spots.length) {
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.7, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }), spots.length);
    const m = new THREE.Matrix4();
    spots.forEach((p, i) => bulbs.setMatrixAt(i, m.makeTranslation(p.x, p.y + 0.8, p.z)));
    group.add(bulbs);
  }
  return { group, hidden };
}

// Quader mit diesen ids unsichtbar zeichnen (Groesse 0); city aus buildings.js, list wie dort
export function hideBlocks(city, list, ids) {
  const set = new Set(ids);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const mesh of city.children) {
    mesh.userData.indices.forEach((i, n) => { if (set.has(list[i].id)) mesh.setMatrixAt(n, zero); });
    mesh.instanceMatrix.needsUpdate = true;
  }
}

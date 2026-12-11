// Brueckendetails (Variante b, ?bruecke=a fuer schlicht): Steintuerme der Brooklyn Bridge mit gotischen Doppelboegen,
// Gelaender an der Fahrbahn, Fachwerk unter der Fahrbahn der Haengebruecken, abends Lichter entlang der Tragseile.
// Nur Grafik. Die Physik der Tuerme bleibt bei den Quadern aus der Gebaeudeliste; unter dem neuen Turm werden sie
// unsichtbar gezeichnet (hideBlocks), sonst stuenden sie in den Boegen.
import * as THREE from 'three';
import { bridgeMaterial, cablePoints, isBold } from './bridges.js';
import { GOTHIC, axisOf, towerBlocks, extent, arches, archHalfWidth } from './tower-shape.js';
export { towerBlocks };

export function bridgeStyleFromUrl() {
  return new URLSearchParams(globalThis.location?.search ?? '').get('bruecke') === 'a' ? 'a' : 'b';
}

const RAIL_HEIGHT = 1.2; // m
const TRUSS_DEPTH = 6; // m unter der Fahrbahnplatte
const TRUSS_STEP = 8; // m je Fachwerkfeld
const LIGHT_STEP = 15; // m zwischen zwei Lichtern am Seil
const DECK = 4; // m, wie bridges.js




// Turmansicht: Rechteck mit zwei Spitzboegen, von der Fahrbahn bis etwa drei Viertel der Hoehe darueber
function gothicShape(width, height, deck) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0).lineTo(width / 2, 0).lineTo(width / 2, height).lineTo(-width / 2, height).closePath();
  const a = arches(width, height, deck);
  const { w, top, spring, bottom, centers } = a;
  const n = 12; // Strecken je Bogenseite
  const side = Array.from({ length: n - 1 }, (_, i) => spring + ((top - spring) * (i + 1)) / n);
  for (const c of centers) {
    const hole = new THREE.Path();
    hole.moveTo(c - w / 2, bottom).lineTo(c + w / 2, bottom).lineTo(c + w / 2, spring);
    for (const y of side) hole.lineTo(c + archHalfWidth(a, y), y);
    hole.lineTo(c, top);
    for (const y of [...side].reverse()) hole.lineTo(c - archHalfWidth(a, y), y);
    hole.lineTo(c - w / 2, spring).closePath();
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

// Queensboro (Auslegerbruecke): Stahlfachwerk haengt in hohen Bogen zwischen den vier Tuermen aus den Daten, die Tuerme
// bekommen eine dunkle Huelle mit Zinnen. Nur Grafik; die Physik bleibt bei Fahrbahn und Turmquadern.
const CANTILEVER_RISE = 68; // m ueber der Fahrbahn am Turm (Turmquader enden bei 110 m)
const CANTILEVER_LOW = 16; // m: so hoch bleibt das Fachwerk zwischen den Tuermen
const CANTILEVER_REACH = 220; // m vom Turm bis der Bogen unten ist
const CANTILEVER_STEP = 20; // m zwischen zwei Pfosten
const FINIAL = 18; // m hohe Spitzen auf den Tuermen
function cantilever(bridge, towers, group, material) {
  const [, a, b] = bridge.deck; // waagerechtes Mittelstueck
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const ux = (b.x - a.x) / len;
  const uz = (b.z - a.z) / len;
  const stations = towers.map((t) => (t.x - a.x) * ux + (t.z - a.z) * uz);
  const h = (s) => {
    const d = Math.min(...stations.map((t) => Math.abs(s - t)));
    return CANTILEVER_LOW + (CANTILEVER_RISE - CANTILEVER_LOW) * Math.max(0, 1 - d / CANTILEVER_REACH) ** 2;
  };
  const add = (w, hgt, d, pos) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), material);
    mesh.position.copy(pos);
    group.add(mesh);
    return mesh;
  };
  const beam = (p, q, size) => add(size, size, p.distanceTo(q), p.clone().add(q).multiplyScalar(0.5)).lookAt(q);
  for (const side of [-1, 1]) {
    const edge = side * (bridge.width / 2 - 1);
    const at = (s, up) => new THREE.Vector3(a.x + ux * s - uz * edge, a.y + up, a.z + uz * s + ux * edge);
    for (let s = 0; s < len; s += CANTILEVER_STEP) {
      const t = Math.min(len, s + CANTILEVER_STEP);
      beam(at(s, 0), at(s, h(s)), 2.5); // Pfosten
      beam(at(s, h(s)), at(t, h(t)), 5); // Obergurt
      beam(at(s, 0), at(t, h(t)), 2); // Strebe
    }
  }
  for (const t of towers) {
    add(t.width + 3, t.height, t.depth + 2, new THREE.Vector3(t.x, t.height / 2, t.z));
    for (const side of [-1, 1]) add(5, FINIAL, 5, new THREE.Vector3(t.x, t.height + FINIAL / 2, t.z + side * (t.depth / 2 - 2)));
  }
}

// Turmquader der Auslegerbruecke: die hohen Stuetzen auf ihrer Achse
export const queensboroTowers = (bridge, supports) =>
  supports.filter((q) => q.height > bridge.deck[1].y * 2 && Math.abs(q.z - bridge.deck[1].z) < bridge.width);

// Williamsburg: fast schwarze Huelle um die Turmquader, 1,5 m groesser, damit die hellen Quader darin verschwinden
// (Task 149). Davor rostrotes Stahlfachwerk (Pfosten, Riegel, Kreuzstreben): der dunkle Grund liest sich als offener
// Turm. Wirklich offen waere unsichtbare Wand, denn die Physik bleibt beim vollen Quader (Task 176).
const SHELL = 1.5; // m je Seite
const BAR = 1.6; // m dick
const BAY = 14; // m: Hoehe eines Fachwerkfelds
function towerShell(blocks, group, back, steel) {
  const add = (material, w, h, d, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  for (const b of blocks) {
    const height = b.height + SHELL;
    const half = { x: b.width / 2 + SHELL, z: b.depth / 2 + SHELL };
    add(back, half.x * 2, height, half.z * 2, b.x, height / 2, b.z);
    if (b.depth < 5) continue; // schmale OSM-Splitter bleiben glatt
    const rows = Math.round(height / BAY);
    const step = height / rows;
    for (const [flat, across] of [['x', 'z'], ['z', 'x']]) {
      for (const side of [-1, 1]) {
        // Punkt auf der Seitenflaeche: u quer ueber die Flaeche, y Hoehe
        const at = (u, y) => {
          const p = new THREE.Vector3(b.x, y, b.z);
          p[flat] += side * half[flat];
          p[across] += u;
          return p;
        };
        const beam = (p, q) => {
          const mid = p.clone().add(q).multiplyScalar(0.5);
          add(steel, BAR, BAR, p.distanceTo(q), mid.x, mid.y, mid.z).lookAt(q);
        };
        const edge = half[across] - BAR / 2;
        for (const u of [-edge, edge]) beam(at(u, 0), at(u, height));
        for (let k = 0; k < rows; k++) {
          beam(at(-edge, (k + 1) * step - BAR / 2), at(edge, (k + 1) * step - BAR / 2));
          beam(at(-edge, k * step), at(edge, (k + 1) * step));
          beam(at(edge, k * step), at(-edge, (k + 1) * step));
        }
      }
    }
  }
}

// Manhattan Bridge (Task 177) und George Washington Bridge (Task 178, grauer Gittermast ohne Kugeln, weiter Bogen, dichtere Streben): blaue Stahltuerme mit vier Pfosten, Kreuzstreben, grossem Rundbogen ueber der Fahrbahn und Kugeln
// auf den Spitzen (Task 177). Eine dunkle, schraeg stehende Scheibe umschliesst die Turmquader und liest sich als
// Oeffnung; wie bei Williamsburg bleibt die Physik beim vollen Turm.
const ARCH_SPRING = 76; // m: hier beginnt die Rundung des Bogens
const BALL = 2.4; // m Radius
function archTower(bridge, tower, blocks, group, back, steel, { inner: innerFrac = 0.2, bay = BAY, balls = true } = {}) {
  const axis = axisOf(bridge);
  const { cross, along } = extent(blocks, tower, axis);
  const { ax, az } = axis;
  const at = (u, y, t = 0) => new THREE.Vector3(tower.x - az * u + ax * t, y, tower.z + ax * u + az * t);
  const add = (geo, material, pos) => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.copy(pos);
    group.add(mesh);
    return mesh;
  };
  const turn = Math.atan2(ax, az); // lokale z-Achse entlang der Bruecke
  const slab = (material, width, h, depth, y) => {
    add(new THREE.BoxGeometry(width, h, depth), material, at(0, y)).rotation.y = turn;
  };
  const height = tower.top;
  slab(back, cross + 0.6, height, along + 0.6, height / 2);
  slab(steel, cross + 1.6, 3, along + 1.6, height - 1.5); // Kopfgesims
  const edge = cross / 2 - BAR / 2;
  const inner = cross * innerFrac;
  for (const side of [-1, 1]) {
    const t = side * (along / 2 + 0.5);
    const beam = (u0, y0, u1, y1, size = BAR) => {
      const p = at(u0, y0, t);
      const q = at(u1, y1, t);
      add(new THREE.BoxGeometry(size, size, p.distanceTo(q)), steel, p.clone().add(q).multiplyScalar(0.5)).lookAt(q);
    };
    for (const u of [-edge, -inner, inner, edge]) beam(u, 0, u, height, 2.2);
    const braces = (u0, u1, top) => {
      const rows = Math.max(1, Math.round(top / bay));
      for (let k = 0; k < rows; k++) {
        const y0 = (k * top) / rows;
        const y1 = ((k + 1) * top) / rows;
        beam(u0, y0, u1, y1, 1);
        beam(u1, y0, u0, y1, 1);
        beam(u0, y1, u1, y1);
      }
    };
    braces(-edge, -inner, height - 3);
    braces(inner, edge, height - 3);
    braces(-inner, inner, bridge.deck[1].y - DECK); // unter der Fahrbahn
    // Rundbogen und Riegel darueber
    const point = (i) => [-inner * Math.cos((i / 10) * Math.PI), ARCH_SPRING + inner * Math.sin((i / 10) * Math.PI)];
    for (let i = 0; i < 10; i++) beam(...point(i), ...point(i + 1), 2.6);
    beam(-inner, ARCH_SPRING + inner + 2, inner, ARCH_SPRING + inner + 2, 2.6);
  }
  if (balls) for (const u of [-edge, -inner, inner, edge]) add(new THREE.SphereGeometry(BALL, 12, 8), steel, at(u, height + BALL));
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
  const back = new THREE.MeshStandardMaterial({ color: 0x1c0a07, roughness: 0.9, fog: false });
  const steel = new THREE.MeshStandardMaterial({ color: 0xa63c24, roughness: 0.7, fog: false });
  const blueBack = new THREE.MeshStandardMaterial({ color: 0x0e1c2c, roughness: 0.9 });
  const blueSteel = new THREE.MeshStandardMaterial({ color: 0x5b93c4, roughness: 0.6 });
  const greyBack = new THREE.MeshStandardMaterial({ color: 0x14181c, roughness: 0.9 });
  const greySteel = new THREE.MeshStandardMaterial({ color: 0x9aa4ad, roughness: 0.5 });
  for (const bridge of bridges) {
    const material = bridgeMaterial(bridge);
    rails(bridge, material, group);
    if (bridge.cantilever) cantilever(bridge, queensboroTowers(bridge, supports), group, material);
    if (bridge.towers.length !== 2) continue;
    if (!bridge.cantilever) truss(bridge, lines);
    if (evening) cableLights(bridge, spots);
    if (isBold(bridge)) for (const tower of bridge.towers) towerShell(towerBlocks(supports, tower), group, back, steel);
    if (bridge.name === 'Manhattan Bridge') for (const tower of bridge.towers) archTower(bridge, tower, towerBlocks(supports, tower), group, blueBack, blueSteel);
    if (bridge.name === 'George Washington Bridge') for (const tower of bridge.towers) archTower(bridge, tower, towerBlocks(supports, tower), group, greyBack, greySteel, { inner: 0.3, bay: 9, balls: false });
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

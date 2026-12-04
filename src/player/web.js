// Faden: sucht entlang eines Strahls den ersten Punkt auf einem Gebaeude (reine Funktion, ohne Szene).
// origin und dir sind { x, y, z }; dir muss Laenge 1 haben. Ergebnis: { x, y, z, distance, normal, pole } oder null.
// normal ist die Flaechennormale am Treffer, pole ist true, wenn der Faden an einem Mast (src/world/poles.js) haengt.
import { top } from './movement.js';

export const MAX_WEB_DISTANCE = 300; // m
export const POLE_SNAP = 0.1; // rad (etwa 6 Grad): so ungenau darf man auf einen Mast zielen
export const WALL_OFFSET = 6; // m, der Drehpunkt liegt so weit vor einer getroffenen Wand (sonst zieht der Schwung in die Wand)

export function findAnchor(origin, dir, buildings, maxDistance = MAX_WEB_DISTANCE, poles = [], auto = false) {
  if (auto) {
    const best = autoPole(origin, dir, buildings, poles, maxDistance);
    if (best) return best;
  }
  const wall = firstHit(origin, dir, buildings, maxDistance);
  const pole = aimedPole(origin, dir, buildings, maxDistance, poles);
  if (pole && (!wall || pole.distance <= wall.distance + 1)) return pole;
  return wall;
}

// Automatischer Anker (wie in den grossen Spider-Man-Spielen): bester Mast im Blickkegel. Genau anvisiert (POLE_SNAP)
// gewinnt immer; sonst zaehlen Naehe zum Fadenkreuz, Bodenfreiheit (tiefster Punkt des Bogens = Masthoehe - Seillaenge)
// und Entfernung (Florian: weit entfernte Masten wurden gewaehlt, obwohl ein naeherer anvisiert war; langes Seil = Strasse).
export const AUTO_CONE = (35 * Math.PI) / 180; // rad um die Blickrichtung
export const AUTO_MIN_RISE = 5; // m, so viel hoeher als das Auge muss der Mast mindestens haengen
export const AUTO_MAX_DISTANCE = 150; // m, weiter weg sucht der automatische Anker nicht
const AUTO_GOOD_CLEARANCE = 30; // m Bodenfreiheit, mehr bringt keinen Vorteil
const AUTO_CHECKS = 5; // so viele beste Kandidaten werden auf Verdeckung geprueft
export function autoPole(origin, dir, buildings, poles, maxDistance = MAX_WEB_DISTANCE) {
  const minCos = Math.cos(AUTO_CONE);
  const found = [];
  for (const list of polesNear(poles, origin, Math.min(maxDistance, AUTO_MAX_DISTANCE))) for (const p of list) {
    const dx = p.x - origin.x, dy = p.y - origin.y, dz = p.z - origin.z;
    if (dy < AUTO_MIN_RISE) continue;
    const d = Math.hypot(dx, dy, dz);
    if (d > Math.min(maxDistance, AUTO_MAX_DISTANCE)) continue;
    const cos = (dx * dir.x + dy * dir.y + dz * dir.z) / d;
    if (cos < minCos) continue;
    const angle = Math.acos(Math.min(1, cos));
    const clearance = Math.max(-1, Math.min((p.y - d) / AUTO_GOOD_CLEARANCE, 1));
    // Genau angepeilt (im Fangkegel POLE_SNAP) entscheidet allein der Winkel: sonst schlug ein Mast daneben mit mehr
    // Bodenfreiheit den angepeilten (Florian, Task 52; gemessen 10 von 300 genau angepeilten Masten)
    const score = angle < POLE_SNAP ? 100 + (POLE_SNAP - angle) * 1000 : -angle / AUTO_CONE + 0.6 * clearance - 0.5 * (d / AUTO_MAX_DISTANCE);
    found.push({ p, d, score });
  }
  found.sort((a, b) => b.score - a.score);
  for (const { p, d } of found.slice(0, AUTO_CHECKS)) {
    const toPole = { x: (p.x - origin.x) / d, y: (p.y - origin.y) / d, z: (p.z - origin.z) / d };
    const blocker = firstHit(origin, toPole, buildings, d);
    if (!blocker || blocker.distance >= d - 0.5) return { x: p.x, y: p.y, z: p.z, distance: d, normal: { x: p.dx ?? 0, y: 0, z: p.dz ?? 0 }, pole: true, target: p };
  }
  return null;
}

// Drehpunkt fuers Seil: an Waenden um WALL_OFFSET nach aussen versetzt, an Masten und Daechern der Treffer selbst
export function pivot(hit) {
  if (hit.pole || hit.normal.y !== 0) return { x: hit.x, y: hit.y, z: hit.z };
  return { x: hit.x + hit.normal.x * WALL_OFFSET, y: hit.y, z: hit.z + hit.normal.z * WALL_OFFSET };
}

// Die ganze Stadt (140 000 Quader, 52 000 Masten) je Strahl durchzugehen kostete bis ueber 100 ms je Anker-Suche
// (Task 63). Grosse Listen werden darum einmal in Kacheln sortiert (jeder Eintrag in genau einer).
const TILE = 100; // m
const INDEX_FROM = 10000; // Eintraege; kleinere Listen (Umkreis der Bots, Tests) lohnen das Sortieren nicht
const indexes = new WeakMap(); // Liste -> { count, tiles }

function indexOf(list, build) {
  if (list.length < INDEX_FROM) return null;
  let index = indexes.get(list);
  if (index?.count !== list.length) indexes.set(list, (index = { count: list.length, tiles: build(list) }));
  return index.tiles;
}

function byTile(list) {
  const tiles = new Map();
  for (const item of list) {
    const key = `${Math.floor(item.x / TILE)},${Math.floor(item.z / TILE)}`;
    if (!tiles.has(key)) tiles.set(key, []);
    tiles.get(key).push(item);
  }
  return tiles;
}

// Quader-Masse als Zahlenfeld [x0, x1, y0, y1, z0, z1, ...]: Die Gebaeude-Objekte haben verschiedene Formen, ueber sie zu
// laufen warf beim ersten weiten Strahl den uebersetzten Code weg (bis 100 ms in einem Bild, Task 66).
function boxesOf(list) {
  const boxes = new Float64Array(list.length * 6);
  list.forEach((b, i) => boxes.set([b.x - b.width / 2, b.x + b.width / 2, b.base ?? 0, top(b), b.z - b.depth / 2, b.z + b.depth / 2], i * 6));
  return boxes;
}

// Je Kachel die Masse und ihr Umriss (Quader ragen ueber den Kachelrand)
const buildingTiles = (buildings) => [...byTile(buildings).values()].map((list) => {
  const tile = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, boxes: boxesOf(list) };
  for (let i = 0; i < tile.boxes.length; i += 6) {
    tile.x0 = Math.min(tile.x0, tile.boxes[i]);
    tile.x1 = Math.max(tile.x1, tile.boxes[i + 1]);
    tile.z0 = Math.min(tile.z0, tile.boxes[i + 4]);
    tile.z1 = Math.max(tile.z1, tile.boxes[i + 5]);
  }
  return tile;
});

// Mast-Listen, die alle Masten im Umkreis radius (waagerecht) enthalten (eher zu viele als zu wenige)
function polesNear(poles, origin, radius) {
  const tiles = indexOf(poles, byTile);
  if (!tiles) return [poles];
  const found = [];
  for (let i = Math.floor((origin.x - radius) / TILE); i <= Math.floor((origin.x + radius) / TILE); i++) {
    for (let k = Math.floor((origin.z - radius) / TILE); k <= Math.floor((origin.z + radius) / TILE); k++) {
      const list = tiles.get(`${i},${k}`);
      if (list) found.push(list);
    }
  }
  return found;
}

// Beide Indizes vorab bauen (rund 130 ms): sonst entstehen sie erst beim ersten Schuss, und der ruckelt (Task 66)
export function prepareAnchors(buildings, poles) {
  indexOf(buildings, buildingTiles);
  indexOf(poles, byTile);
}

function firstHit(origin, dir, buildings, maxDistance) {
  let best = null;
  // Grob aussortieren: nur Quader, deren Grundflaeche das Rechteck um die Strecke beruehrt (spart die meisten Strahltests)
  const ex = origin.x + dir.x * maxDistance, ez = origin.z + dir.z * maxDistance;
  const x0 = Math.min(origin.x, ex), x1 = Math.max(origin.x, ex), z0 = Math.min(origin.z, ez), z1 = Math.max(origin.z, ez);
  const test = (boxes) => {
    for (let i = 0; i < boxes.length; i += 6) {
      if (boxes[i + 1] < x0 || boxes[i] > x1 || boxes[i + 5] < z0 || boxes[i + 4] > z1) continue;
      const hit = rayBox(origin, dir, boxes, i);
      if (hit !== null && hit.t <= maxDistance && (best === null || hit.t < best.t)) best = hit;
    }
  };
  const tiles = indexOf(buildings, buildingTiles);
  if (!tiles) test(boxesOf(buildings));
  else for (const t of tiles) if (!(t.x1 < x0 || t.x0 > x1 || t.z1 < z0 || t.z0 > z1)) test(t.boxes);
  if (best === null) return null;
  const t = best.t;
  return { x: origin.x + dir.x * t, y: origin.y + dir.y * t, z: origin.z + dir.z * t, distance: t, normal: best.normal, pole: false };
}

// Mast mit dem kleinsten Winkel zur Zielrichtung, sofern kein Gebaeude davor steht
function aimedPole(origin, dir, buildings, maxDistance, poles) {
  let best = null;
  let bestAngle = POLE_SNAP;
  for (const list of polesNear(poles, origin, maxDistance)) for (const p of list) {
    const dx = p.x - origin.x, dy = p.y - origin.y, dz = p.z - origin.z;
    // erst billig aussortieren
    if (Math.abs(dx) > maxDistance || Math.abs(dz) > maxDistance || dx * dir.x + dy * dir.y + dz * dir.z <= 0) continue;
    const d = Math.hypot(dx, dy, dz);
    if (d === 0 || d > maxDistance) continue;
    const angle = Math.acos(Math.min(1, (dx * dir.x + dy * dir.y + dz * dir.z) / d));
    if (angle < bestAngle) { best = { p, d }; bestAngle = angle; }
  }
  if (!best) return null;
  const { p, d } = best;
  const toPole = { x: (p.x - origin.x) / d, y: (p.y - origin.y) / d, z: (p.z - origin.z) / d };
  const blocker = firstHit(origin, toPole, buildings, d);
  if (blocker && blocker.distance < d - 0.5) return null;
  return { x: p.x, y: p.y, z: p.z, distance: d, normal: { x: p.dx ?? 0, y: 0, z: p.dz ?? 0 }, pole: true };
}

// Eintritt in den Quader (Slab-Verfahren): { t, normal } oder null bei Fehlschuss oder Start im Quader.
function rayBox(o, d, boxes, i) {
  // Ohne Hilfsobjekte je Quader: bei 13 000 Gebaeuden je Strahl zaehlt jede Zuteilung
  let near = -Infinity;
  let far = Infinity;
  let axis = 0; // 0 = x, 1 = y, 2 = z
  for (let k = 0; k < 3; k++) {
    const ok = k === 0 ? o.x : k === 1 ? o.y : o.z;
    const dk = k === 0 ? d.x : k === 1 ? d.y : d.z;
    const lo = boxes[i + 2 * k];
    const hi = boxes[i + 2 * k + 1];
    if (dk === 0) {
      if (ok < lo || ok > hi) return null;
      continue;
    }
    const t1 = (lo - ok) / dk;
    const t2 = (hi - ok) / dk;
    const enter = t1 < t2 ? t1 : t2;
    const exit = t1 < t2 ? t2 : t1;
    if (enter > near) { near = enter; axis = k; }
    if (exit < far) far = exit;
    if (near > far || far < 0) return null;
  }
  if (near < 0) return null;
  const s = (axis === 0 ? d.x : axis === 1 ? d.y : d.z) > 0 ? -1 : 1;
  return { t: near, normal: { x: axis === 0 ? s : 0, y: axis === 1 ? s : 0, z: axis === 2 ? s : 0 } };
}

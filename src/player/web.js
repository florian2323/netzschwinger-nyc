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
  for (const p of poles) {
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

// Die ganze Stadt (140 000 Quader) je Strahl durchzugehen kostete bis ueber 100 ms je Anker-Suche (Task 63). Grosse
// Listen werden darum einmal in Kacheln sortiert (jeder Quader in genau einer, die Kachel kennt ihren Umriss).
const TILE = 100; // m
const INDEX_FROM = 10000; // Quader; kleinere Listen (Umkreis der Bots, Tests) lohnen das Sortieren nicht
const indexes = new WeakMap();

function tilesOf(buildings) {
  if (buildings.length < INDEX_FROM) return null;
  let index = indexes.get(buildings);
  if (index?.count === buildings.length) return index.tiles;
  const tiles = new Map();
  for (const b of buildings) {
    const key = `${Math.floor(b.x / TILE)},${Math.floor(b.z / TILE)}`;
    let tile = tiles.get(key);
    if (!tile) tiles.set(key, (tile = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, list: [] }));
    tile.x0 = Math.min(tile.x0, b.x - b.width / 2);
    tile.x1 = Math.max(tile.x1, b.x + b.width / 2);
    tile.z0 = Math.min(tile.z0, b.z - b.depth / 2);
    tile.z1 = Math.max(tile.z1, b.z + b.depth / 2);
    tile.list.push(b);
  }
  index = { count: buildings.length, tiles: [...tiles.values()] };
  indexes.set(buildings, index);
  return index.tiles;
}

function firstHit(origin, dir, buildings, maxDistance) {
  let best = null;
  // Grob aussortieren: nur Quader, deren Grundflaeche das Rechteck um die Strecke beruehrt (spart die meisten Strahltests)
  const ex = origin.x + dir.x * maxDistance, ez = origin.z + dir.z * maxDistance;
  const x0 = Math.min(origin.x, ex), x1 = Math.max(origin.x, ex), z0 = Math.min(origin.z, ez), z1 = Math.max(origin.z, ez);
  const test = (list) => {
    for (const b of list) {
      if (b.x + b.width / 2 < x0 || b.x - b.width / 2 > x1 || b.z + b.depth / 2 < z0 || b.z - b.depth / 2 > z1) continue;
      const hit = rayBox(origin, dir, b);
      if (hit !== null && hit.t <= maxDistance && (best === null || hit.t < best.t)) best = hit;
    }
  };
  const tiles = tilesOf(buildings);
  if (!tiles) test(buildings);
  else for (const t of tiles) if (!(t.x1 < x0 || t.x0 > x1 || t.z1 < z0 || t.z0 > z1)) test(t.list);
  if (best === null) return null;
  const t = best.t;
  return { x: origin.x + dir.x * t, y: origin.y + dir.y * t, z: origin.z + dir.z * t, distance: t, normal: best.normal, pole: false };
}

// Mast mit dem kleinsten Winkel zur Zielrichtung, sofern kein Gebaeude davor steht
function aimedPole(origin, dir, buildings, maxDistance, poles) {
  let best = null;
  let bestAngle = POLE_SNAP;
  for (const p of poles) {
    const dx = p.x - origin.x, dy = p.y - origin.y, dz = p.z - origin.z;
    // erst billig aussortieren (52 000 Masten)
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
function rayBox(o, d, b) {
  // Ohne Hilfsobjekte je Quader: bei 13 000 Gebaeuden je Strahl zaehlt jede Zuteilung
  let near = -Infinity;
  let far = Infinity;
  let axis = 0; // 0 = x, 1 = y, 2 = z
  for (let k = 0; k < 3; k++) {
    const ok = k === 0 ? o.x : k === 1 ? o.y : o.z;
    const dk = k === 0 ? d.x : k === 1 ? d.y : d.z;
    const lo = k === 0 ? b.x - b.width / 2 : k === 1 ? (b.base ?? 0) : b.z - b.depth / 2;
    const hi = k === 0 ? b.x + b.width / 2 : k === 1 ? top(b) : b.z + b.depth / 2;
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

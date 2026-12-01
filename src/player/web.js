// Faden: sucht entlang eines Strahls den ersten Punkt auf einem Gebaeude (reine Funktion, ohne Szene).
// origin und dir sind { x, y, z }; dir muss Laenge 1 haben. Ergebnis: { x, y, z, distance, normal, pole } oder null.
// normal ist die Flaechennormale am Treffer, pole ist true, wenn der Faden an einem Mast (src/world/poles.js) haengt.
import { top } from './movement.js';

export const MAX_WEB_DISTANCE = 300; // m
export const POLE_SNAP = 0.1; // rad (etwa 6 Grad): so ungenau darf man auf einen Mast zielen
export const WALL_OFFSET = 4; // m, der Drehpunkt liegt so weit vor einer getroffenen Wand (sonst zieht der Schwung in die Wand)

export function findAnchor(origin, dir, buildings, maxDistance = MAX_WEB_DISTANCE, poles = []) {
  const wall = firstHit(origin, dir, buildings, maxDistance);
  const pole = aimedPole(origin, dir, buildings, maxDistance, poles);
  if (pole && (!wall || pole.distance <= wall.distance + 1)) return pole;
  return wall;
}

// Drehpunkt fuers Seil: an Waenden um WALL_OFFSET nach aussen versetzt, an Masten und Daechern der Treffer selbst
export function pivot(hit) {
  if (hit.pole || hit.normal.y !== 0) return { x: hit.x, y: hit.y, z: hit.z };
  return { x: hit.x + hit.normal.x * WALL_OFFSET, y: hit.y, z: hit.z + hit.normal.z * WALL_OFFSET };
}

function firstHit(origin, dir, buildings, maxDistance) {
  let best = null;
  for (const b of buildings) {
    const hit = rayBox(origin, dir, b);
    if (hit !== null && hit.t <= maxDistance && (best === null || hit.t < best.t)) best = hit;
  }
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
  const min = { x: b.x - b.width / 2, y: b.base ?? 0, z: b.z - b.depth / 2 };
  const max = { x: b.x + b.width / 2, y: top(b), z: b.z + b.depth / 2 };
  let near = -Infinity;
  let far = Infinity;
  let axis = null;
  for (const k of ['x', 'y', 'z']) {
    if (d[k] === 0) {
      if (o[k] < min[k] || o[k] > max[k]) return null;
      continue;
    }
    const t1 = (min[k] - o[k]) / d[k];
    const t2 = (max[k] - o[k]) / d[k];
    if (Math.min(t1, t2) > near) { near = Math.min(t1, t2); axis = k; }
    far = Math.min(far, Math.max(t1, t2));
  }
  if (near > far || far < 0 || near < 0) return null;
  const normal = { x: 0, y: 0, z: 0 };
  normal[axis] = d[axis] > 0 ? -1 : 1;
  return { t: near, normal };
}

// Faden: sucht entlang eines Strahls den ersten Punkt auf einem Gebaeude (reine Funktion, ohne Szene).
// origin und dir sind { x, y, z }; dir muss Laenge 1 haben. Ergebnis: { x, y, z, distance } oder null.
import { top } from './movement.js';

export const MAX_WEB_DISTANCE = 300; // m

export function findAnchor(origin, dir, buildings, maxDistance = MAX_WEB_DISTANCE) {
  let best = null;
  for (const b of buildings) {
    const t = rayBox(origin, dir, b);
    if (t !== null && t <= maxDistance && (best === null || t < best)) best = t;
  }
  if (best === null) return null;
  return { x: origin.x + dir.x * best, y: origin.y + dir.y * best, z: origin.z + dir.z * best, distance: best };
}

// Abstand bis zum Eintritt in den Quader (Slab-Verfahren), null bei Fehlschuss oder Start im Quader.
function rayBox(o, d, b) {
  const min = { x: b.x - b.width / 2, y: b.base ?? 0, z: b.z - b.depth / 2 };
  const max = { x: b.x + b.width / 2, y: top(b), z: b.z + b.depth / 2 };
  let near = -Infinity;
  let far = Infinity;
  for (const k of ['x', 'y', 'z']) {
    if (d[k] === 0) {
      if (o[k] < min[k] || o[k] > max[k]) return null;
      continue;
    }
    const t1 = (min[k] - o[k]) / d[k];
    const t2 = (max[k] - o[k]) / d[k];
    near = Math.max(near, Math.min(t1, t2));
    far = Math.min(far, Math.max(t1, t2));
  }
  if (near > far || far < 0 || near < 0) return null;
  return near;
}

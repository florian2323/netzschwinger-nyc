// Ziele (Florian): rote Kreise oben auf markanten Daechern. Erreicht, wer mit den Fuessen im Kreis steht oder hindurchfliegt.
// Das Ziel auf dem ESB zaehlt erst, wenn man einmal weg war: man muss hinschwingen, nicht stehen bleiben.
import { top } from '../player/movement.js';

export const GOAL_RADIUS = 6; // m, waagerecht um die Mitte
const GOAL_HEIGHT = 3; // m, so weit ueber oder unter dem Dach zaehlt es noch
const AWAY = 50; // m, so weit muss man vom Startziel weg gewesen sein
const NEAR_START = [150, 450]; // m, Abstand der Ziele nahe am Start
const NEAR_COUNT = 3;
const NEAR_TOP = [80, 160]; // m: Dachhoehe der Ziele nahe am Start, deutlich unter dem ESB, im Abwaertsschwung erreichbar
const MIN_ROOF = 15; // m: nur Dachteile, auf denen der Kreis Platz hat (viele Quader sind schmale Streifen eines Grundrisses)

// Bekannte Gebaeude: Mitte des hoechsten Teils in Spielmetern (aus OSM-Lage per scripts/osm-geo.mjs toLocal, 2026-12-02)
const LANDMARKS = [
  { name: 'One Vanderbilt', x: 280, z: -731 },
  { name: 'Chrysler Building', x: 583, z: -731 },
  { name: 'Bank of America Tower', x: -314, z: -733 },
  { name: 'Rockefeller Center', x: -136, z: -1286 },
  { name: '432 Park Avenue', x: 307, z: -1855 },
  { name: 'Flatiron Building', x: 102, z: 868 },
  { name: 'One World Trade Center', x: -117, z: 4569 },
];

const inside = (b, x, z) => Math.abs(b.x - x) <= b.width / 2 && Math.abs(b.z - z) <= b.depth / 2;

// Hoechstes Dach ueber dem Punkt, null wenn dort kein Gebaeude steht
function roofAt(buildings, x, z) {
  let best = null;
  for (const b of buildings) if (inside(b, x, z) && (!best || top(b) > top(best))) best = b;
  return best && top(best);
}

// Ziele aus den Gebaeuden: ESB-Spitze (Start), drei mittelhohe Daecher nahe am Start, bekannte Gebaeude
export function createGoals(buildings, start) {
  const goals = [{ name: 'Empire State Building', x: start.x, z: start.z, y: start.y, away: true }];
  const nearby = buildings
    .filter((b) => { const d = Math.hypot(b.x - start.x, b.z - start.z); return d >= NEAR_START[0] && d <= NEAR_START[1] && Math.min(b.width, b.depth) >= MIN_ROOF && top(b) >= NEAR_TOP[0] && top(b) <= NEAR_TOP[1]; })
    .sort((a, b) => top(b) - top(a));
  for (const b of nearby) {
    if (goals.length > NEAR_COUNT) break;
    if (goals.every((g) => Math.hypot(g.x - b.x, g.z - b.z) > 80)) goals.push({ name: 'Dach nahe am Start', x: b.x, z: b.z, y: top(b) });
  }
  for (const l of LANDMARKS) {
    const y = roofAt(buildings, l.x, l.z);
    if (y !== null) goals.push({ ...l, y });
  }
  return goals;
}

// Merkt sich, welche Ziele erreicht sind; check(state) gibt neu erreichte Ziele zurueck
export function createTracker(goals) {
  const reached = new Set();
  const armed = goals.map((g) => !g.away);
  function check(s) {
    const fresh = [];
    goals.forEach((g, i) => {
      const d = Math.hypot(s.x - g.x, s.z - g.z);
      if (!armed[i]) { if (d > AWAY) armed[i] = true; return; }
      if (!reached.has(i) && d <= GOAL_RADIUS && Math.abs(s.y - g.y) <= GOAL_HEIGHT) { reached.add(i); fresh.push(i); }
    });
    return fresh;
  }
  return { reached, armed, check, reset: () => { reached.clear(); goals.forEach((g, i) => { armed[i] = !g.away; }); } };
}

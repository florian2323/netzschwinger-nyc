// Ziele (Florian): rote Kreise oben auf markanten Daechern. Erreicht, wer mit den Fuessen im Kreis steht oder hindurchfliegt.
// Das ESB-Ziel ist ein senkrechter Ring zum Durchfliegen neben der oberen Terrasse, 15 m ueber dem Dach: zu Fuss und mit
// Sprung nicht zu erreichen, nur im Schwung (Florian, Task 45). Ueber der Antennenspitze waere er unerreichbar: Hilfen
// tragen hoechstens 20 m ueber den Anker (rope.js HELP_CAP), hoeher als die Spitze gibt es keinen Anker.
import { top } from '../player/movement.js';

export const GOAL_RADIUS = 6; // m, waagerecht um die Mitte
const GOAL_HEIGHT = 3; // m, so weit ueber oder unter dem Dach zaehlt es noch
export const THROUGH_RADIUS = 5; // m, Innenmass des senkrechten Rings
const RING_ABOVE = 15; // m ueber der Terrasse: Mitte des Rings (Unterkante 10 m darueber, Sprung reicht 4,4 m)
const RING_OUT = 4; // m vor der Suedkante der Terrasse, in der Luft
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

// Freie Ringe (Task 190, Florian #21): senkrechte Ringe zum Durchfliegen, nicht auf einem Dach, mit fester Hoehe.
// Gehoeren keiner Strecke und nicht zu `goals`; sichtbar und zaehlbar im freien Schwingen. Stellen per scripts/ring-suchen.mjs
// gefunden (Ring samt 60 m Flugbahn frei von Gebaeuden, Gasse mit Daechern ab 35 m links und rechts).
// axis: Richtung, in der sich der Ring oeffnet (durchflogen wird entlang dieser Achse), ohne Angabe 'x'. Der Chrysler-Ring
// oeffnet sich nach Nord/Sued ('z'): so schwingt man westlich am Turm vorbei (Task 204, Florian #24). ?ring=a: wie vorher quer zu x.
export const freeRings = (search = '') => [
  { name: 'Gasse in Midtown', x: 130, y: 14, z: -288, through: true }, // Querstrasse, Daecher ringsum mindestens 35 m
  { name: 'Vor dem Chrysler Building', x: 540, y: 230, z: -731, through: true, axis: new URLSearchParams(search).get('ring') === 'a' ? 'x' : 'z' }, // 43 m westlich der Turmwand, auf Hoehe der Krone
  { name: 'Unter der Brooklyn Bridge', x: 1330, y: 26, z: 4536, through: true }, // 44 m vom Turm, 15 m unter der Fahrbahn
  // Task 191: dazu die beiden anderen Bruecken der Strecke „Brücken“, gleiche Lage zum Turm (Fahrbahn dort rund 38 bis 39 m)
  { name: 'Unter der Williamsburg Bridge', x: 2590, y: 26, z: 2874, through: true },
  { name: 'Unter der Manhattan Bridge', x: 1663, y: 26, z: 4057, through: true },
];
export const FREE_RINGS = freeRings(globalThis.location?.search ?? '');
// Alles, was eine Strecke als Ziel nehmen kann: die Ziele und die freien Ringe (Index wie in dieser Liste)
export const raceGoals = (goals) => [...goals, ...FREE_RINGS];

const inside = (b, x, z) => Math.abs(b.x - x) <= b.width / 2 && Math.abs(b.z - z) <= b.depth / 2;

// Hoechstes Dach ueber dem Punkt, null wenn dort kein Gebaeude steht
function roofAt(buildings, x, z) {
  let best = null;
  for (const b of buildings) if (inside(b, x, z) && (!best || top(b) > top(best))) best = b;
  return best && top(best);
}

// Ziele aus den Gebaeuden: ESB-Spitze (Start), drei mittelhohe Daecher nahe am Start, bekannte Gebaeude
export function createGoals(buildings, start) {
  // Terrasse: hoechster Quader unter dem Start, der deutlich tiefer endet (unterhalb der Antenne)
  const terrace = buildings
    .filter((b) => Math.abs(b.x - start.x) <= b.width / 2 && Math.abs(b.z - start.z) <= b.depth / 2 && top(b) < start.y - 60)
    .reduce((a, b) => (!a || top(b) > top(a) ? b : a), null);
  const goals = [{ name: 'Empire State Building', x: start.x, y: top(terrace) + RING_ABOVE, z: terrace.z + terrace.depth / 2 + RING_OUT, through: true }];
  const nearby = buildings
    .filter((b) => !b.hold)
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

// Merkt sich, welche Ziele erreicht sind; check(state) gibt neu erreichte Ziele zurueck. Ringe zum Durchfliegen (through)
// stehen senkrecht, quer zu ihrer Achse a (axis, meist x): erreicht, wer zwischen zwei Schritten die Ebene a = g[a]
// innerhalb des Rings kreuzt.
// Ein Neustart (state.restarted) ist kein Flug: er zaehlt nicht und vergisst die letzte Lage.
export function createTracker(goals) {
  const reached = new Set();
  let prev = null;
  function check(s) {
    const fresh = [];
    if (s.restarted) { prev = null; return fresh; }
    goals.forEach((g, i) => {
      if (reached.has(i)) return;
      const a = g.axis ?? 'x', side = a === 'x' ? 'z' : 'x';
      const hit = g.through
        ? prev && Math.sign(prev[a] - g[a]) !== Math.sign(s[a] - g[a]) && Math.hypot(s.y - g.y, s[side] - g[side]) <= THROUGH_RADIUS
        : g.radius // Gebiet ohne Dach (Inselenden): es zaehlt nur die Lage von oben
          ? Math.hypot(s.x - g.x, s.z - g.z) <= g.radius
          : Math.hypot(s.x - g.x, s.z - g.z) <= GOAL_RADIUS && Math.abs(s.y - g.y) <= GOAL_HEIGHT;
      if (hit) { reached.add(i); fresh.push(i); }
    });
    prev = { x: s.x, y: s.y, z: s.z };
    return fresh;
  }
  // forget: letzte Lage vergessen (nach einer Pause im Pruefen, sonst zaehlte der Sprung dazwischen als Flug)
  return { reached, check, forget: () => { prev = null; }, reset: () => { reached.clear(); prev = null; } };
}

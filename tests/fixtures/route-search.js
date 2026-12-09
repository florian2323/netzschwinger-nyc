// Welt und Strahlsuche ueber Spielereingaben, genutzt von tests/race-route.test.js und tests/island-route.test.js.
import { buildings, startPoint, towerPoles } from '../../src/world/city.js';
import { createGrid } from '../../src/world/grid.js';
import { polePositions } from '../../src/world/poles.js';
import { createGoals, createTracker, raceGoals } from '../../src/game/goals.js';
import { findAnchor, MAX_WEB_DISTANCE } from '../../src/player/web.js';
import { play } from './route-play.js';

const WIDTH = Number(process.env.WIDTH ?? 90); // Suche: so viele Staende bleiben je Eingabe uebrig

export const near = createGrid(buildings);
export const start = startPoint();
export const goals = raceGoals(createGoals(buildings, start)); // Ziele und freie Ringe: Strecken duerfen beides nehmen (Task 191)
const stopsOf = (route) => route.stops.map((name) => goals.find((g) => g.name === name));

// Nur zum Beschleunigen: Quader und Masten in Schussweite je Zelle merken (eher zu viele als zu wenige)
function cached(make) {
  const map = new Map();
  return (x, z) => {
    const i = Math.round(x / 40), k = Math.round(z / 40), key = `${i},${k}`;
    if (!map.has(key)) map.set(key, make(i * 40, k * 40, MAX_WEB_DISTANCE + 30));
    return map.get(key);
  };
}
const allPoles = [...polePositions(buildings, near), ...towerPoles];
const boxesInRange = cached(near);
const polesInRange = cached((x, z, r) => allPoles.filter((p) => Math.abs(p.x - x) <= r && Math.abs(p.z - z) <= r));
export const world = { near, start, anchor: (eye, dir, p) => findAnchor(eye, dir, boxesInRange(p.x, p.z), MAX_WEB_DISTANCE, polesInRange(p.x, p.z), true) };

export const begin = () => ({ player: { ...start }, rope: null, reelLeft: 1 });

// Strahlsuche je Abschnitt: alle Eingaben ausprobieren, die aussichtsreichsten Staende behalten
// reached(g): liefert je Versuch eine Pruefung (Lage) => erreicht; Standard: wie im Spiel
const touches = (g) => {
  const tracker = createTracker([g]);
  return (p) => tracker.check(p).length > 0;
};

// prior: schon gefundene Abschnitte, sie werden nur abgespielt (unterbrochene lange Suche fortsetzen)
export function search(stops, save, reached = touches, prior = []) {
  const keys = ['', 'r', 'e', 's0,5', 's0,20', 's0,45', 's0,70', 's-30,35', 's30,35', 's-70,35', 's70,35', 's-30,70', 's30,70', 's180,45'];
  const actions = keys.flatMap((k) => [k, `${k}w`]);
  const legs = [];
  let from = begin();
  for (const [i, g] of stops.entries()) {
    if (i < prior.length) {
      for (const a of prior[i].split(' ')) from = play(world, from, a, g);
      legs.push(prior[i]);
      continue;
    }
    let beam = [{ state: from, path: [] }];
    let done = null;
    for (let depth = 0; depth < 600 && !done && beam.length; depth++) {
      const found = new Map();
      for (const n of beam) {
        for (const a of actions) {
          if (a[0] === 'r' && !n.state.rope) continue;
          const check = reached(g);
          check(n.state.player);
          let hit = false;
          const state = play(world, n.state, a, g, (p) => { hit ||= check(p); });
          const p = state.player;
          if (hit) { done = { state, path: [...n.path, a] }; break; }
          if (p.restarted) continue;
          const energy = (p.vx ** 2 + p.vy ** 2 + p.vz ** 2) / 19.62;
          const need = g.y + (g.through ? 0 : 5);
          const score = Math.hypot(g.x - p.x, g.z - p.z) + 2.5 * Math.max(0, need - p.y - 0.7 * energy) + Math.max(0, need - p.y);
          const r = state.rope;
          const key = [p.x / 5, p.y / 5, p.z / 5, p.vx / 6, p.vy / 6, p.vz / 6, ...(r ? [r.x / 4, r.y / 4, r.z / 4] : [])].map(Math.round).join();
          if (!(found.get(key)?.score <= score)) found.set(key, { state, path: [...n.path, a], score });
        }
        if (done) break;
      }
      // Vielfalt: je 20-m-Zelle nur wenige, sonst haengt die ganze Suche in einer Sackgasse
      const per = new Map();
      beam = [...found.values()].sort((a, b) => a.score - b.score).filter((n) => {
        const { x, y, z } = n.state.player;
        const cell = [x, y, z].map((v) => Math.round(v / 20)).join();
        per.set(cell, (per.get(cell) ?? 0) + 1);
        return per.get(cell) <= 6;
      }).slice(0, WIDTH);
      // Zwischenstand langer Suchen: wo steht der aussichtsreichste Versuch?
      if (depth % 25 === 24 && beam.length) { const p = beam[0].state.player; console.log(`Eingabe ${depth + 1}: noch ${Math.round(Math.hypot(g.x - p.x, g.z - p.z))} m, bei (${Math.round(p.x)}, ${Math.round(p.z)}), Hoehe ${Math.round(p.y)} m`); }
    }
    console.log(g.name, done ? `erreicht nach ${done.path.length} Eingaben` : 'NICHT erreicht');
    if (!done) return null;
    from = done.state;
    legs.push(done.path.join(' '));
    save(legs);
  }
  return legs;
}

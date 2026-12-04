// Task 58a und 59: jede Strecke ist machbar. Der Test spielt aufgezeichnete Spielereingaben (tests/fixtures/route-<id>.json)
// mit der Physik und in der Reihenfolge von src/main.js ab, vom ESB-Start an, mindestens bis zum zweiten Ziel.
// Eine Eingabe gilt MACRO Schritte lang: "s<dreh>,<hoch>" Linksklick (Grad gegen die Richtung zum naechsten Ziel), "r"
// Rechtsklick, "e" Leertaste (einholen oder springen), leer nichts; ein "w" am Ende: W gehalten, Blick zum Ziel.
// Nach Aenderungen an Physik, Masten oder Gebaeuden neu suchen (etwa 10 Minuten):
//   SUCHE=<id> npx vitest run tests/race-route.test.js --pool=vmThreads --disableConsoleIntercept
// Gespeichert werden die gefundenen Abschnitte, auch wenn spaetere fehlen.
// Findet die Suche keinen Weg, ist das kein Beweis, dass es keinen gibt: dann WIDTH erhoehen.
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildings, startPoint, towerPoles } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { polePositions } from '../src/world/poles.js';
import { createGoals, createTracker } from '../src/game/goals.js';
import { createRace, ROUTES } from '../src/game/race.js';
import { PHYSICS_DT } from '../src/player/movement.js';
import { findAnchor, MAX_WEB_DISTANCE } from '../src/player/web.js';
import { play } from './fixtures/route-play.js';

const fixture = (id) => new URL(`./fixtures/route-${id}.json`, import.meta.url);
const WIDTH = Number(process.env.WIDTH ?? 90); // Suche: so viele Staende bleiben je Eingabe uebrig

const near = createGrid(buildings);
const start = startPoint();
const goals = createGoals(buildings, start);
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
const world = { near, start, anchor: (eye, dir, p) => findAnchor(eye, dir, boxesInRange(p.x, p.z), MAX_WEB_DISTANCE, polesInRange(p.x, p.z), true) };

const begin = () => ({ player: { ...start }, rope: null, reelLeft: 1 });

// Strahlsuche je Abschnitt: alle Eingaben ausprobieren, die aussichtsreichsten Staende behalten
function search(stops, save) {
  const keys = ['', 'r', 'e', 's0,5', 's0,20', 's0,45', 's0,70', 's-30,35', 's30,35', 's-70,35', 's70,35', 's-30,70', 's30,70', 's180,45'];
  const actions = keys.flatMap((k) => [k, `${k}w`]);
  const legs = [];
  let from = begin();
  for (const g of stops) {
    let beam = [{ state: from, path: [] }];
    let done = null;
    for (let depth = 0; depth < 600 && !done && beam.length; depth++) {
      const found = new Map();
      for (const n of beam) {
        for (const a of actions) {
          if (a[0] === 'r' && !n.state.rope) continue;
          const tracker = createTracker([g]);
          tracker.check(n.state.player);
          let hit = false;
          const state = play(world, n.state, a, g, (p) => { hit ||= tracker.check(p).length > 0; });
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
    }
    console.log(g.name, done ? `erreicht nach ${done.path.length} Eingaben` : 'NICHT erreicht');
    if (!done) return null;
    from = done.state;
    legs.push(done.path.join(' '));
    save(legs);
  }
  return legs;
}

describe('Strecken', () => {
  it.runIf(process.env.SUCHE)('Suche nach einem Flug bis ins Ziel', { timeout: 3600000 }, () => {
    const route = ROUTES.find((r) => r.id === process.env.SUCHE);
    const save = (legs) => writeFileSync(fixture(route.id), `${JSON.stringify({ route: route.id, legs }, null, 1)}\n`);
    expect(search(stopsOf(route), save)).not.toBeNull();
  });

  it.each(ROUTES)('$id: feste Eingaben fliegen vom ESB-Start, ohne Neustart', { timeout: 60000 }, (route) => {
    const { legs } = JSON.parse(readFileSync(fixture(route.id)));
    const stops = stopsOf(route);
    expect(legs.length).toBeGreaterThanOrEqual(2);
    const race = createRace(route, goals, start, null);
    let state = begin();
    let restarts = 0;
    for (const [i, leg] of legs.entries()) {
      for (const action of leg.split(' ')) {
        state = play(world, state, action, stops[i], (p) => {
          if (p.restarted) restarts++;
          race.step(p, PHYSICS_DT);
        });
      }
      expect(race.passed, stops[i].name).toBe(i + 1);
    }
    expect(restarts).toBe(0);
    expect(race.done).toBe(legs.length === stops.length);
    console.log(`${route.id}: ${race.passed}/${stops.length} Ziele in ${race.time.toFixed(1)} s`);
  });
});

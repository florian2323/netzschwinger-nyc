// Task 58a: Strecke 1 ist machbar. Der Test spielt aufgezeichnete Spielereingaben (tests/fixtures/route-midtown.json) mit
// der Physik und in der Reihenfolge von src/main.js ab, vom ESB-Start bis ins Ziel.
// Eine Eingabe gilt MACRO Schritte lang: "s<dreh>,<hoch>" Linksklick (Grad gegen die Richtung zum naechsten Ziel), "r"
// Rechtsklick, "e" Leertaste (einholen oder springen), leer nichts; ein "w" am Ende: W gehalten, Blick zum Ziel.
// Nach Aenderungen an Physik, Masten oder Gebaeuden neu suchen (etwa 10 Minuten):
//   SUCHE=1 npx vitest run tests/race-route.test.js --pool=vmThreads --disableConsoleIntercept
// Findet die Suche keinen Weg, ist das kein Beweis, dass es keinen gibt: dann WIDTH erhoehen.
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildings, startPoint, towerPoles } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { polePositions } from '../src/world/poles.js';
import { createGoals, createTracker } from '../src/game/goals.js';
import { createRace, ROUTES } from '../src/game/race.js';
import { update, jump, PHYSICS_DT } from '../src/player/movement.js';
import { findAnchor, pivot, MAX_WEB_DISTANCE } from '../src/player/web.js';
import { reel, reelPress, takeUp, releaseBoost, REEL_STEP, SWING_PUSH, RELEASE_BOOST } from '../src/physics/rope.js';

const FIXTURE = new URL('./fixtures/route-midtown.json', import.meta.url);
const MACRO = 48; // Physikschritte je Eingabe (0,4 s)
const REEL_TIME = 0.2; // s, wie in main.js
const EYE = 1.8; // m
const WIDTH = Number(process.env.WIDTH ?? 90); // Suche: so viele Staende bleiben je Eingabe uebrig

const near = createGrid(buildings);
const start = startPoint();
const goals = createGoals(buildings, start);
const stops = ROUTES[0].stops.map((name) => goals.find((g) => g.name === name));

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

// Eine Eingabe abspielen; state: { player, rope, reelLeft }; onStep(player) nach jedem Physikschritt
function play(state, action, target, onStep) {
  let { player, rope, reelLeft } = state;
  const bearing = Math.atan2(target.z - player.z, target.x - player.x);
  const key = action.replace('w', '');
  let jumpWanted = false;
  if (key[0] === 's') {
    const [turn, up] = key.slice(1).split(',').map((v) => (Number(v) * Math.PI) / 180);
    const dir = { x: Math.cos(bearing + turn) * Math.cos(up), y: Math.sin(up), z: Math.sin(bearing + turn) * Math.cos(up) };
    const eye = { x: player.x, y: player.y + EYE, z: player.z };
    const hit = findAnchor(eye, dir, boxesInRange(player.x, player.z), MAX_WEB_DISTANCE, polesInRange(player.x, player.z), true);
    const p = hit && pivot(hit);
    rope = hit ? { ...p, length: Math.hypot(p.x - player.x, p.y - player.y, p.z - player.z) } : null;
    reelLeft = 1;
  } else if (key === 'r' && rope) {
    player = releaseBoost(player, RELEASE_BOOST, rope);
    rope = null;
    reelLeft = 1;
  } else if (key === 'e') {
    if (rope) reelLeft *= reelPress(rope.length * reelLeft);
    else jumpWanted = true;
  }
  const input = { forward: action.endsWith('w') ? 1 : 0, right: 0, yaw: Math.atan2(-Math.cos(bearing), -Math.sin(bearing)) };
  for (let i = 0; i < MACRO; i++) {
    if (rope && reelLeft < 1) {
      const f = Math.max(reelLeft, REEL_STEP ** (PHYSICS_DT / REEL_TIME));
      ({ state: player, rope } = reel(player, rope, f));
      reelLeft /= f;
    }
    if (jumpWanted) { player = jump(player, near(player.x, player.z, 10)); jumpWanted = false; }
    if (rope) rope = takeUp(player, rope);
    player = update(player, input, PHYSICS_DT, near(player.x, player.z, 10), start, rope, { swing: SWING_PUSH });
    if (player.restarted) { rope = null; reelLeft = 1; }
    onStep?.(player);
    if (player.restarted) break;
  }
  return { player, rope, reelLeft };
}

const begin = () => ({ player: { ...start }, rope: null, reelLeft: 1 });

// Strahlsuche je Abschnitt: alle Eingaben ausprobieren, die aussichtsreichsten Staende behalten
function search() {
  const keys = ['', 'r', 'e', 's0,5', 's0,20', 's0,45', 's0,70', 's-30,35', 's30,35', 's-70,35', 's70,35', 's-30,70', 's30,70', 's180,45'];
  const actions = keys.flatMap((k) => [k, `${k}w`]);
  const legs = [];
  let from = begin();
  for (const g of stops) {
    let beam = [{ state: from, path: [] }];
    let done = null;
    for (let depth = 0; depth < 220 && !done && beam.length; depth++) {
      const found = new Map();
      for (const n of beam) {
        for (const a of actions) {
          if (a[0] === 'r' && !n.state.rope) continue;
          const tracker = createTracker([g]);
          tracker.check(n.state.player);
          let hit = false;
          const state = play(n.state, a, g, (p) => { hit ||= tracker.check(p).length > 0; });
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
  }
  return legs;
}

describe('Strecke 1', () => {
  it.runIf(process.env.SUCHE)('Suche nach einem Flug bis ins Ziel', { timeout: 3600000 }, () => {
    const legs = search();
    expect(legs).not.toBeNull();
    writeFileSync(FIXTURE, `${JSON.stringify({ route: ROUTES[0].id, legs }, null, 1)}\n`);
  });

  it('feste Eingaben fliegen vom ESB-Start bis ins Ziel, ohne Neustart', { timeout: 60000 }, () => {
    const { legs } = JSON.parse(readFileSync(FIXTURE));
    const race = createRace(ROUTES[0], goals, start, null);
    let state = begin();
    let restarts = 0;
    for (const [i, leg] of legs.entries()) {
      for (const action of leg.split(' ')) {
        state = play(state, action, stops[i], (p) => {
          if (p.restarted) restarts++;
          race.step(p, PHYSICS_DT);
        });
      }
      expect(race.passed, stops[i].name).toBe(i + 1);
    }
    expect(restarts).toBe(0);
    expect(race.done).toBe(true);
    console.log(`Strecke 1 in ${race.time.toFixed(1)} s`);
  });
});

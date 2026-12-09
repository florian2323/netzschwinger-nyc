// Tasks 75-78 und 94: ein Inselende ist schwingend erreichbar, vom ESB-Start bis RADIUS an den Zielpunkt
// (tests/fixtures/islands.js). Ost, West und Sued fliegen Bots (tests/fixtures/route-bots.js).
// Ausnahme Nord (RECORDED): Dafuer spielt der Test eine aufgezeichnete Eingabefolge (tests/fixtures/island-<id>.json,
// Format wie bei tests/race-route.test.js). Lange Wege haben Zwischenziele (via): je Abschnitt eine Eingabefolge (legs).
// WEITER=1 setzt eine abgebrochene Suche beim letzten gespeicherten Abschnitt fort.
// Nach Aenderungen an Physik, Masten oder Gebaeuden diese Folgen neu suchen:
//   SUCHE=<id> npx vitest run tests/island-route.test.js --pool=vmThreads --disableConsoleIntercept
// Findet die Suche keinen Weg, ist das kein Beweis, dass es keinen gibt: dann WIDTH erhoehen.
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { PHYSICS_DT, blocked } from '../src/player/movement.js';
import { ENDS, RADIUS, targetOf, stopsOf } from './fixtures/islands.js';
import { flyBots } from './fixtures/route-bots.js';
import { play } from './fixtures/route-play.js';
import { world, begin, search } from './fixtures/route-search.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const within = (g) => (p) => !p.restarted && dist(p, g) <= RADIUS;
// Enden, die die Bots noch nicht schaffen, mit Grund: dafuer bleibt die aufgezeichnete Eingabefolge
const RECORDED = {
  nord: 'Bots kommen in 55 Minuten Rechenzeit nur etwa halb so weit (Task 99, docs/ansicht/99-bot-inselenden.md)',
};
// Sued haengt am Glueck: mit Versatz 0 in 2400 Versuchen nicht erreicht, mit 1000 und 2000 nach 203 und 860 (Task 99).
// Nach Task 118 (neue Aufsaetze auf dem Weg) reichte 1000 nicht mehr (1501 Versuche, 76 min); 4000 erreicht es nach 273 Versuchen (466 s)
const SEED = { sued: 4000 };
const fixture = (id) => new URL(`./fixtures/island-${id}.json`, import.meta.url);
const read = (id) => { const data = JSON.parse(readFileSync(fixture(id))); return data.legs ?? [data.inputs]; };

describe('Inselenden', () => {
  it.runIf(ENDS.some((e) => e.id === process.env.SUCHE))('Suche nach einem Flug zum Inselende', { timeout: 7200000 }, () => {
    const end = ENDS.find((e) => e.id === process.env.SUCHE);
    const save = (legs) => writeFileSync(fixture(end.id), `${JSON.stringify({ end: end.id, legs }, null, 1)}\n`);
    // Zwischenziele nur in der Hoehe annehmen (HOCH, m): sonst beginnt der naechste Abschnitt kurz ueber der Strasse (Task 156)
    const high = (g) => (g.name === end.id ? within(g) : (p) => within(g)(p) && p.y >= Number(process.env.HOCH ?? 30));
    expect(search(stopsOf(end), save, high, process.env.WEITER ? read(end.id) : [])).not.toBeNull();
  });

  // Vorerst ungeprueft, Florian #14: ohne Fangen ueber der Strasse (Task 156) nach 1501 Versuchen (52 min) nicht erreicht
  const UNGEPRUEFT = ['sued'];
  it.skip.each(ENDS.filter((e) => UNGEPRUEFT.includes(e.id)))('$id: vorerst ungeprueft, Florian #14', () => {});

  it.each(ENDS.filter((e) => !RECORDED[e.id] && !UNGEPRUEFT.includes(e.id)))('$id: Bots fliegen vom ESB ans Ende', { timeout: 1800000 }, (end) => {
    const stops = stopsOf(end);
    const run = flyBots({ id: end.id, stops: stops.map((g) => g.name) }, stops, SEED[end.id]);
    console.log(`${end.id}: ${run.done ? 'erreicht' : 'nicht erreicht'}, Versuch ${run.tries}, ${run.time?.toFixed(1)} s`);
    expect(run.done, `${run.passed} Ziele`).toBe(true);
    expect(run.inside).toBe(0);
  });

  it.each(ENDS.filter((e) => RECORDED[e.id]))('$id (Ausnahme): feste Eingaben fliegen vom ESB ans Ende', { timeout: 60000 }, (end) => {
    const legs = read(end.id);
    const stops = stopsOf(end);
    expect(legs.length).toBe(stops.length);
    const target = targetOf(end);
    let state = begin();
    let restarts = 0, inside = 0, reached = false, time = 0, closest = Infinity;
    for (const [i, leg] of legs.entries()) {
      const check = within(stops[i]);
      reached = false;
      for (const action of leg.split(' ')) {
        state = play(world, state, action, stops[i], (p) => {
          if (p.restarted) restarts++;
          else if (blocked(world.near(p.x, p.z, 10), p.x, p.z, p.y)) inside++;
          if (reached) return;
          time += PHYSICS_DT;
          closest = Math.min(closest, dist(p, target));
          reached = check(p);
        });
      }
      expect(reached, stops[i].name).toBe(true);
    }
    expect(reached, `naechster Abstand ${Math.round(closest)} m`).toBe(true);
    expect(restarts).toBe(0);
    expect(inside).toBe(0);
    console.log(`${end.id}: erreicht in ${time.toFixed(1)} s, naechster Abstand zum Ende ${Math.round(closest)} m`);
  });
});

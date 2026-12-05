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
import { createRace, ROUTES } from '../src/game/race.js';
import { PHYSICS_DT, blocked } from '../src/player/movement.js';
import { play } from './fixtures/route-play.js';
import { goals, start, world, begin, search } from './fixtures/route-search.js';

const fixture = (id) => new URL(`./fixtures/route-${id}.json`, import.meta.url);
const stopsOf = (route) => route.stops.map((name) => goals.find((g) => g.name === name));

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
    let inside = 0; // Schritte, in denen die Figur in einem Quader steckt (Task 88)
    for (const [i, leg] of legs.entries()) {
      for (const action of leg.split(' ')) {
        state = play(world, state, action, stops[i], (p) => {
          if (p.restarted) restarts++;
          else if (blocked(world.near(p.x, p.z, 10), p.x, p.z, p.y)) inside++;
          race.step(p, PHYSICS_DT);
        });
      }
      expect(race.passed, stops[i].name).toBe(i + 1);
    }
    expect(restarts).toBe(0);
    expect(inside).toBe(0);
    expect(race.done).toBe(legs.length === stops.length);
    console.log(`${route.id}: ${race.passed}/${stops.length} Ziele in ${race.time.toFixed(1)} s`);
  });
});

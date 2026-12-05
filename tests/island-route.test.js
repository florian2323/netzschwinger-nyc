// Tasks 75-78: ein Inselende ist schwingend erreichbar. Der Test spielt eine aufgezeichnete Eingabefolge
// (tests/fixtures/island-<id>.json, Format wie bei tests/race-route.test.js) vom ESB-Start bis RADIUS an den Zielpunkt.
// Nach Aenderungen an Physik, Masten oder Gebaeuden neu suchen:
//   SUCHE=<id> npx vitest run tests/island-route.test.js --pool=vmThreads --disableConsoleIntercept
// Findet die Suche keinen Weg, ist das kein Beweis, dass es keinen gibt: dann WIDTH erhoehen.
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { PHYSICS_DT } from '../src/player/movement.js';
import { toLocal } from '../scripts/osm-geo.mjs';
import { play } from './fixtures/route-play.js';
import { world, begin, search } from './fixtures/route-search.js';

const RADIUS = 150; // m waagerecht, wie scripts/island-ends.mjs
// Zielpunkte wie in scripts/island-ends.mjs; y nur fuer die Bewertung der Suche (Hoehe halten)
const ENDS = [{ id: 'ost', lat: 40.7487, lon: -73.9680 }, { id: 'west', lat: 40.7625, lon: -74.0020 },
  { id: 'sued', lat: 40.7033, lon: -74.0170 }];
const targetOf = (end) => ({ ...toLocal(end.lat, end.lon), y: 60, name: end.id });
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const within = (g) => (p) => !p.restarted && dist(p, g) <= RADIUS;
const fixture = (id) => new URL(`./fixtures/island-${id}.json`, import.meta.url);

describe('Inselenden', () => {
  it.runIf(ENDS.some((e) => e.id === process.env.SUCHE))('Suche nach einem Flug zum Inselende', { timeout: 3600000 }, () => {
    const end = ENDS.find((e) => e.id === process.env.SUCHE);
    const save = ([inputs]) => writeFileSync(fixture(end.id), `${JSON.stringify({ end: end.id, inputs }, null, 1)}\n`);
    expect(search([targetOf(end)], save, within)).not.toBeNull();
  });

  it.each(ENDS)('$id: feste Eingaben fliegen vom ESB bis ans Ende', { timeout: 60000 }, (end) => {
    const { inputs } = JSON.parse(readFileSync(fixture(end.id)));
    const target = targetOf(end);
    const check = within(target);
    let state = begin();
    let restarts = 0, reached = false, time = 0, closest = Infinity;
    for (const action of inputs.split(' ')) {
      state = play(world, state, action, target, (p) => {
        if (p.restarted) restarts++;
        if (reached) return;
        time += PHYSICS_DT;
        closest = Math.min(closest, dist(p, target));
        reached = check(p);
      });
    }
    expect(reached, `naechster Abstand ${Math.round(closest)} m`).toBe(true);
    expect(restarts).toBe(0);
    console.log(`${end.id}: erreicht in ${time.toFixed(1)} s`);
  });
});

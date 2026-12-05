// Tasks 75-78: ein Inselende ist schwingend erreichbar. Der Test spielt eine aufgezeichnete Eingabefolge
// (tests/fixtures/island-<id>.json, Format wie bei tests/race-route.test.js) vom ESB-Start bis RADIUS an den Zielpunkt.
// Lange Wege haben Zwischenziele (via): je Abschnitt eine Eingabefolge (legs), die Blickrichtung gilt dem Zwischenziel.
// WEITER=1 setzt eine abgebrochene Suche beim letzten gespeicherten Abschnitt fort.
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
  { id: 'sued', lat: 40.7033, lon: -74.0170 },
  // Nord: Zwischenziele (x, z) westlich um den Central Park, entlang eines Wegs mit Masten (einzige Luecke 200 m bei z = -14300)
  // open: das Ende selbst ist noch nicht erreicht (Task 79), geprueft wird bis zum letzten Zwischenziel
  { id: 'nord', lat: 40.8770, lon: -73.9262, open: true, via: [[-450, -550], [-700, -1150], [-700, -1750], [-750, -2350], [-750, -2950],
    [-750, -3550], [-750, -4150], [-750, -4750], [-800, -5350], [-800, -5950], [-800, -6550], [-800, -7150], [-700, -7750],
    [-300, -8250], [-150, -8850], [-600, -9200], [-1100, -9700], [-1600, -10200], [-1700, -10800], [-1800, -11400],
    [-1350, -12000], [-1400, -12700], [-1630, -12950], [-1630, -13250], [-1500, -13800], [-1500, -14400], [-1800, -14750]] }];
const targetOf = (end) => ({ ...toLocal(end.lat, end.lon), y: 60, name: end.id });
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const within = (g) => (p) => !p.restarted && dist(p, g) <= RADIUS;
const stopsOf = (end) => [...(end.via ?? []).map(([x, z]) => ({ x, z, y: 60, name: `${end.id} (${x}, ${z})` })), targetOf(end)];
const fixture = (id) => new URL(`./fixtures/island-${id}.json`, import.meta.url);
const read = (id) => { const data = JSON.parse(readFileSync(fixture(id))); return data.legs ?? [data.inputs]; };

describe('Inselenden', () => {
  it.runIf(ENDS.some((e) => e.id === process.env.SUCHE))('Suche nach einem Flug zum Inselende', { timeout: 7200000 }, () => {
    const end = ENDS.find((e) => e.id === process.env.SUCHE);
    const save = (legs) => writeFileSync(fixture(end.id), `${JSON.stringify({ end: end.id, legs }, null, 1)}\n`);
    expect(search(stopsOf(end), save, within, process.env.WEITER ? read(end.id) : [])).not.toBeNull();
  });

  it.each(ENDS)('$id: feste Eingaben fliegen vom ESB ans Ende (offen: bis zum letzten Zwischenziel)', { timeout: 60000 }, (end) => {
    const legs = read(end.id);
    const stops = stopsOf(end).slice(0, end.open ? -1 : undefined);
    expect(legs.length).toBe(stops.length);
    const target = targetOf(end);
    let state = begin();
    let restarts = 0, reached = false, time = 0, closest = Infinity;
    for (const [i, leg] of legs.entries()) {
      const check = within(stops[i]);
      reached = false;
      for (const action of leg.split(' ')) {
        state = play(world, state, action, stops[i], (p) => {
          if (p.restarted) restarts++;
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
    console.log(`${end.id}: ${end.open ? 'letztes Zwischenziel' : 'erreicht'} in ${time.toFixed(1)} s, naechster Abstand zum Ende ${Math.round(closest)} m`);
  });
});

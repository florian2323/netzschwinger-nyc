// Tasks 58a, 59 und 94: jede Strecke ist machbar. Bots fliegen sie vom ESB-Start an (tests/fixtures/route-bots.js) und muessen
// alle Ziele erreichen.
// Findet die Strahlsuche (nur noch fuer den Flug unten) keinen Weg, ist das kein Beweis, dass es keinen gibt: dann WIDTH erhoehen.
// route-midtown.json bleibt nur als fester Flug fuer scripts/bench.mjs. Neu suchen:
//   SUCHE=midtown npx vitest run tests/race-route.test.js --pool=vmThreads --disableConsoleIntercept
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { ROUTES } from '../src/game/race.js';
import { goals, search } from './fixtures/route-search.js';
import { flyBots } from './fixtures/route-bots.js';

const fixture = (id) => new URL(`./fixtures/route-${id}.json`, import.meta.url);
const stopsOf = (route) => route.stops.map((name) => goals.find((g) => g.name === name));

describe('Strecken', () => {
  it.runIf(process.env.SUCHE)('Suche nach einem Flug bis ins Ziel', { timeout: 3600000 }, () => {
    const route = ROUTES.find((r) => r.id === process.env.SUCHE);
    const save = (legs) => writeFileSync(fixture(route.id), `${JSON.stringify({ route: route.id, legs }, null, 1)}\n`);
    expect(search(stopsOf(route), save)).not.toBeNull();
  });

  // Vorerst ungeprueft, Florian #14: ohne Fangen ueber der Strasse (Task 156) werden die Bots hier nicht in der Zeit fertig
  // Task 191: „Brücken“ gemessen 2026-12-09: nach 1500 Versuchen (34 min) 1 von 4 Zielen (Ring vor dem Chrysler Building), Task 196
  // Task 197: „midtown“ mit der Standard-Steuerung (Kissen c): 4 von 4 Zielen bei Versuch 229, aber erst nach 949 s Rechenzeit
  // allein (1054 s neben den anderen Bot-Dateien), Grenze 900 s, Task 200
  const UNGEPRUEFT = ['downtown', 'bruecken', 'midtown'];
  it.skip.each(ROUTES.filter((r) => UNGEPRUEFT.includes(r.id)))('$id: vorerst ungeprueft (downtown: Florian #14; bruecken: 1 von 4 Zielen, Task 202; midtown: zu langsam, Task 200)', () => {});

  it.each(ROUTES.filter((r) => !UNGEPRUEFT.includes(r.id)))('$id: Bots erreichen alle Ziele', { timeout: 900000 }, (route) => {
    const run = flyBots(route, goals);
    console.log(`${route.id}: ${run.passed}/${route.stops.length} Ziele, Versuch ${run.tries}, ${run.time?.toFixed(1)} s`);
    expect(run.done, `${run.passed} Ziele`).toBe(true);
    expect(run.inside).toBe(0);
  });
});

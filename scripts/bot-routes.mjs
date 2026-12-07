// Task 71: Bots fliegen die Strecken des Zeitrennens (src/game/race.js) in fester Reihenfolge, mit fester Zahl Versuche
// und festen Zufallswerten. Danach eine zweite Sitzung mit dem gespeicherten Strecken-Wissen (Task 100), bis alle Ziele
// erreicht sind. Aufruf: node scripts/bot-routes.mjs [Versuche je Strecke] [Strecken-Id]
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
const load = (p) => server.ssrLoadModule(p);
const { buildings, startPoint, towerPoles } = await load('/src/world/city.js');
const { createGrid } = await load('/src/world/grid.js');
const { polePositions } = await load('/src/world/poles.js');
const { createGoals } = await load('/src/game/goals.js');
const { ROUTES } = await load('/src/game/race.js');
const { createBot, loadPool, savePool } = await load('/src/game/bot.js');
const { PHYSICS_DT } = await load('/src/player/movement.js');
const { SWING_PUSH, RELEASE_BOOST } = await load('/src/physics/rope.js');

const TRIES = Number(process.argv[2] ?? 600);
const IMPROVE = process.env.IMPROVE === undefined ? undefined : Number(process.env.IMPROVE); // Task 106: Anteil abwandelnder Versuche
// Task 137: TUNE=93 = alle neuen Schwung-Schalter zusammen (wie nach Task 93), ohne Ausrichten und Weiterdrehen
const TUNE = process.env.TUNE === '93' ? { swing: SWING_PUSH, flow: false, carry: false, bounce: 'd', wand: 'b', ecke: 'b', schweben: 'b', seil: 'b' } : { swing: SWING_PUSH };
const BOTS = 6; // teilen sich ihr Wissen (pool), wie im Spiel
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const near = createGrid(buildings);
const poles = [...polePositions(buildings, near), ...towerPoles];
const goals = createGoals(buildings, startPoint());

// Eine Sitzung; untilDone: aufhoeren, sobald alle Ziele erreicht sind. offset: andere Zufallswerte
function session(route, storage, offset, untilDone) {
  const pool = loadPool(storage, route.id);
  pool.changed = () => savePool(pool, storage);
  const bots = Array.from({ length: BOTS }, (_, i) =>
    createBot({ start: startPoint(), near, poles, tune: TUNE, jump: RELEASE_BOOST, goals, route, pool, rnd: seeded(i * 18 + 5 + offset), improve: IMPROVE }));
  const first = []; // Versuch (ueber alle Bots), in dem das k-te Ziel zum ersten Mal erreicht wurde
  let tries = BOTS;
  while (tries <= TRIES && !(untilDone && first.length === route.stops.length)) {
    for (const g of bots) {
      const before = g.bot.tries;
      g.step(PHYSICS_DT);
      while (first.length < g.bot.reachedAt.length) first.push(tries);
      tries += g.bot.tries - before;
    }
  }
  const passed = first.length;
  const times = bots.map((g) => g.bot.routeTime).filter((t) => t !== null);
  console.log(`${process.env.TUNE === '93' ? 'TUNE=93 ' : ''}${route.id}, Sitzung ${offset ? 2 : 1} (${pool.legs.length} Abschnitte): ${passed}/${route.stops.length} Ziele, zuerst in Versuch ${first.join(', ') || '-'} von ${TRIES}, angekommen ${bots.reduce((n, g) => n + g.bot.arrivals, 0)} von ${bots.reduce((n, g) => n + g.bot.tries, 0)} Versuchen, beste Zeit ${times.length ? `${Math.min(...times).toFixed(1)} s` : '-'}`);
}

for (const route of ROUTES.filter((r) => !process.argv[3] || r.id === process.argv[3])) {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  session(route, storage, 0, false);
  session(route, storage, 1000, true);
}
await server.close();

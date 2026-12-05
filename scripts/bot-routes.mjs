// Task 71: Bots fliegen die Strecken des Zeitrennens (src/game/race.js) in fester Reihenfolge, mit fester Zahl Versuche
// und festen Zufallswerten. Aufruf: node scripts/bot-routes.mjs [Versuche je Strecke] [Strecken-Id]
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
const load = (p) => server.ssrLoadModule(p);
const { buildings, startPoint, towerPoles } = await load('/src/world/city.js');
const { createGrid } = await load('/src/world/grid.js');
const { polePositions } = await load('/src/world/poles.js');
const { createGoals } = await load('/src/game/goals.js');
const { ROUTES } = await load('/src/game/race.js');
const { createBot } = await load('/src/game/bot.js');
const { PHYSICS_DT } = await load('/src/player/movement.js');
const { SWING_PUSH, RELEASE_BOOST } = await load('/src/physics/rope.js');

const TRIES = Number(process.argv[2] ?? 600);
const BOTS = 6; // teilen sich ihr Wissen (pool), wie im Spiel
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const near = createGrid(buildings);
const poles = [...polePositions(buildings, near), ...towerPoles];
const goals = createGoals(buildings, startPoint());

for (const route of ROUTES.filter((r) => !process.argv[3] || r.id === process.argv[3])) {
  const pool = { bests: [] };
  const bots = Array.from({ length: BOTS }, (_, i) =>
    createBot({ start: startPoint(), near, poles, tune: { swing: SWING_PUSH }, jump: RELEASE_BOOST, goals, route, pool, rnd: seeded(i * 18 + 5) }));
  const first = []; // Versuch (ueber alle Bots), in dem das k-te Ziel zum ersten Mal erreicht wurde
  let tries = BOTS;
  while (tries <= TRIES) {
    for (const g of bots) {
      const before = g.bot.tries;
      g.step(PHYSICS_DT);
      while (first.length < g.bot.reachedAt.length) first.push(tries);
      tries += g.bot.tries - before;
    }
  }
  const passed = first.length;
  const times = bots.map((g) => g.bot.routeTime).filter((t) => t !== null);
  console.log(`${route.id}: ${passed}/${route.stops.length} Ziele, zuerst in Versuch ${first.join(', ') || '-'} von ${TRIES}, beste Zeit ${times.length ? `${Math.min(...times).toFixed(1)} s` : '-'}`);
}
await server.close();

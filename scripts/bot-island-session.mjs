// Task 150: Macht eine neue Sitzung am Inselende dort weiter, wo die erste aufgehoert hat? Sitzung 1: sechs Bots mit gemeinsamem
// Wissen (wie flyBots, tests/fixtures/route-bots.js), bis das Ziel erreicht ist (hoechstens MAX_TRIES Versuche); das Wissen geht
// ueber loadPool/savePool in einen Attrappen-Speicher. Sitzung 2: frische Bots (andere Zufallswerte), Wissen aus dem Speicher.
// Aufruf: node scripts/bot-island-session.mjs <Ende> <Startwert>...   (je Startwert zwei Sitzungen nacheinander)
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
const { ENDS, stopsOf } = await server.ssrLoadModule('/tests/fixtures/islands.js');
const { MAX_TRIES } = await server.ssrLoadModule('/tests/fixtures/route-bots.js');
const { world, start } = await server.ssrLoadModule('/tests/fixtures/route-search.js');
const { createBot, loadPool, savePool } = await server.ssrLoadModule('/src/game/bot.js');
const { polePositions } = await server.ssrLoadModule('/src/world/poles.js');
const { buildings, towerPoles } = await server.ssrLoadModule('/src/world/city.js');
const { PHYSICS_DT } = await server.ssrLoadModule('/src/player/movement.js');
const { SWING_PUSH, RELEASE_BOOST } = await server.ssrLoadModule('/src/physics/rope.js');
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const BOTS = 6;

const [id, ...seeds] = process.argv.slice(2);
const stops = stopsOf(ENDS.find((e) => e.id === id));
const route = { id, stops: stops.map((g) => g.name) };
const poles = [...polePositions(buildings, world.near), ...towerPoles];

function session(storage, seed) {
  const pool = loadPool(storage, id);
  pool.changed = () => savePool(pool, storage);
  const saved = pool.legs.length;
  const bots = Array.from({ length: BOTS }, (_, i) => createBot({ start, near: world.near, poles, tune: { swing: SWING_PUSH },
    jump: RELEASE_BOOST, goals: stops, route, pool, rnd: seeded(i * 18 + 5 + seed) }));
  let tries = BOTS, time = null, firstFlight = null;
  while (time === null && tries <= MAX_TRIES) {
    for (const g of bots) {
      const before = g.bot.tries;
      g.step(PHYSICS_DT);
      tries += g.bot.tries - before;
      // erster Flug: das Ziel kommt, bevor dieser Bot mehr als einen Versuch gezaehlt hat (tries zaehlt beim Versuchsende, auch beim Ankommen)
      if (g.bot.reachedAt.length >= stops.length && firstFlight === null) firstFlight = g.bot.tries <= 1;
      time ??= g.bot.routeTime;
    }
  }
  return { done: time !== null, tries, saved, firstFlight, time };
}

for (const seed of seeds.map(Number)) {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  for (const [n, offset] of [[1, 0], [2, 1000]]) {
    const t = Date.now();
    const r = session(storage, seed + offset);
    const after = loadPool(storage, id).legs.length;
    console.log(`${id}\tStartwert ${seed}\tSitzung ${n}\t${r.done ? 'erreicht' : 'nicht erreicht'}\tVersuch ${r.tries}\tAbschnitte beim Start ${r.saved}, danach ${after}\tersten Flug ${r.firstFlight === null ? '-' : r.firstFlight ? 'ja' : 'nein'}\t${Math.round((Date.now() - t) / 1000)} s`);
  }
}
await server.close();

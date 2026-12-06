// Task 104: Wie oft kommt ein Bot mit gespeichertem Strecken-Wissen nach geaenderter Physik neu ans Ziel? Strecke 1.
// Erste Sitzung lernt (Startwert 41, wie im Test), danach je Startwert eine Sitzung mit eigener Kopie und anderem Schwung-Zug.
// Aufruf: node scripts/bot-relearn.mjs <Startwert> [Schwung-Zug]   (ein Prozess je Startwert, so laufen mehrere nebeneinander)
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

const SEED = Number(process.argv[2] ?? 5);
const SWING = Number(process.argv[3] ?? 3.8);
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const near = createGrid(buildings);
const poles = [...polePositions(buildings, near), ...towerPoles];
const goals = createGoals(buildings, startPoint());
const data = new Map();
const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };

function session(seed, swing, label) {
  const pool = loadPool(storage, ROUTES[0].id);
  pool.changed = () => savePool(pool, storage);
  const loaded = pool.legs.slice();
  const { bot, step } = createBot({ start: startPoint(), near, poles, tune: { swing }, jump: RELEASE_BOOST, goals, route: ROUTES[0], pool, rnd: seeded(seed) });
  for (let i = 0; i < 3600 / PHYSICS_DT && bot.routeTime === null; i++) step(PHYSICS_DT);
  const kept = loaded.filter((l) => pool.legs.includes(l)).length;
  console.log(`${label} Startwert ${seed}, Zug ${swing}: ${bot.routeTime === null ? 'nicht am Ziel' : `am Ziel nach ${bot.time.toFixed(0)} s`}, Versuche ${bot.tries}, Ziele ${bot.reachedAt.length}, geladen ${loaded.length}, davon behalten ${kept}`);
}

session(41, SWING_PUSH, 'Lernen');
session(SEED, SWING, 'Neu');
await server.close();

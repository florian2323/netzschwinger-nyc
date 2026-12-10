// Task 94: Bots fliegen eine Strecke. Sechs Bots mit gemeinsamem Wissen und festem Zufall (wie scripts/bot-routes.mjs), bis
// einer alle Ziele in einem Leben erreicht hat (ein Neustart setzt das Zeitrennen zurueck) oder MAX_TRIES Versuche um sind.
// Sie reagieren auf die Physik: Nach Aenderungen muss nichts neu gesucht werden.
import { createBot } from '../../src/game/bot.js';
import { polePositions } from '../../src/world/poles.js';
import { buildings, towerPoles } from '../../src/world/city.js';
import { PHYSICS_DT, blocked } from '../../src/player/movement.js';
import { RELEASE_BOOST } from '../../src/physics/rope.js';
import { world, start } from './route-search.js';
import { TUNE } from './tune.js';

export const MAX_TRIES = 1500;
const BOTS = 6;
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// seed: verschiebt die Zufallswerte, nur wo es mit 0 nicht reicht (Task 99)
export function flyBots(route, goals, seed = 0) {
  const poles = [...polePositions(buildings, world.near), ...towerPoles];
  const pool = { bests: [] };
  const bots = Array.from({ length: BOTS }, (_, i) => createBot({ start, near: world.near, poles, tune: TUNE,
    jump: RELEASE_BOOST, goals, route, pool, rnd: seeded(i * 18 + 5 + seed) }));
  let tries = BOTS, passed = 0, inside = 0, time = null;
  while (time === null && tries <= MAX_TRIES) {
    for (const g of bots) {
      const before = g.bot.tries;
      g.step(PHYSICS_DT);
      tries += g.bot.tries - before;
      const p = g.bot.state;
      if (blocked(world.near(p.x, p.z, 10), p.x, p.z, p.y)) inside++; // Task 88: nie in einem Quader
      passed = Math.max(passed, g.bot.reachedAt.length);
      time ??= g.bot.routeTime;
    }
  }
  return { done: time !== null, passed, tries, time, inside };
}

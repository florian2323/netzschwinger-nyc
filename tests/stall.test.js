// Task 88: Bots stecken in keinem Schritt in einem Gebaeude (die Strecken-Fluege pruefen das in ihren Tests).
import { it, expect } from 'vitest';
import { blocked, PHYSICS_DT as DT } from '../src/player/movement.js';
import { createBot } from '../src/game/bot.js';
import { SWING_PUSH, RELEASE_BOOST } from '../src/physics/rope.js';
import { world, goals, start } from './fixtures/route-search.js';
import { polePositions } from '../src/world/poles.js';
import { buildings, towerPoles } from '../src/world/city.js';

// Fester Zufall (mulberry32)
function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SECONDS = 120; // simuliert je Bot
const SEEDS = [1, 2, 3, 4, 5, 6];

it('Bots stecken nie in einem Gebaeude', { timeout: 120000 }, () => {
  const poles = [...polePositions(buildings, world.near), ...towerPoles];
  const inside = [];
  let tries = 0;
  for (const seed of SEEDS) {
    const { bot, step } = createBot({ start, near: world.near, poles, tune: { swing: SWING_PUSH }, jump: RELEASE_BOOST, goals, rnd: random(seed) });
    for (let t = 0; t < SECONDS; t += DT) {
      step(DT);
      const p = bot.state;
      if (blocked(world.near(p.x, p.z, 10), p.x, p.z, p.y)) inside.push({ seed, t: +t.toFixed(2), x: p.x, y: p.y, z: p.z });
    }
    tries += bot.tries;
  }
  console.log(`${tries} Versuche, ${inside.length} Schritte im Quader`);
  expect(inside.slice(0, 5)).toEqual([]);
});

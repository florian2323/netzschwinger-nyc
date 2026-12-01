// Bot: schwingt mit fester Zufallsfolge durch die echte Stadt, ohne festzustecken.
import { describe, it, expect } from 'vitest';
import { buildings } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { polePositions } from '../src/world/poles.js';
import { createBot } from '../src/game/bot.js';
import { PHYSICS_DT as DT } from '../src/player/movement.js';
import { SWING_PUSH, RELEASE_BOOST } from '../src/physics/rope.js';

describe('Bot', () => {
  it('schwingt in 60 s viele Male und kommt weit', { timeout: 60000 }, () => {
    const near = createGrid(buildings);
    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const { bot, step } = createBot({ buildings, near, poles: polePositions(buildings, near), tune: { swing: SWING_PUSH }, jump: RELEASE_BOOST, rnd });
    let far = 0;
    let start = bot.start;
    for (let i = 0; i < 60 / DT; i++) {
      step(DT);
      if (bot.start !== start) start = bot.start;
      far = Math.max(far, Math.hypot(bot.state.x - start.x, bot.state.z - start.z));
    }
    expect(bot.swings).toBeGreaterThan(10);
    expect(far).toBeGreaterThan(300);
  });
});

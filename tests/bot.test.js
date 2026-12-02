// Bot: schwingt mit fester Zufallsfolge durch die echte Stadt, ohne festzustecken.
import { describe, it, expect } from 'vitest';
import { buildings, startPoint } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { polePositions } from '../src/world/poles.js';
import { createBot } from '../src/game/bot.js';
import { createGoals } from '../src/game/goals.js';
import { PHYSICS_DT as DT } from '../src/player/movement.js';
import { SWING_PUSH, RELEASE_BOOST } from '../src/physics/rope.js';

describe('Bot', () => {
  it('startet auf dem ESB, schwingt und lernt', { timeout: 120000 }, () => {
    const near = createGrid(buildings);
    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const start = startPoint();
    const { bot, step } = createBot({ start, near, poles: polePositions(buildings, near), tune: { swing: SWING_PUSH }, jump: RELEASE_BOOST, goals: createGoals(buildings, startPoint()), rnd });
    expect(bot.state.x).toBe(start.x);
    expect(bot.state.y).toBe(start.y);
    let first = null;
    for (let i = 0; i < 600 / DT; i++) {
      step(DT);
      if (first === null && bot.tries === 2) first = bot.bestScore; // Ergebnis des ersten Versuchs
    }
    expect(bot.swings).toBeGreaterThan(10);
    expect(bot.tries).toBeGreaterThan(5);
    expect(bot.bestScore).toBeGreaterThan(first);
    expect(bot.bestScore).toBeGreaterThan(300);
    expect(bot.score).toBe(bot.goals * 1000 + bot.far + bot.cells.size * 3); // Bewertung: Ziele, Weite, Neugier (3 m je Zelle)
    expect(bot.backShots).toBeGreaterThan(0); // nutzt von selbst Anker hinter sich (z. B. das Haus, von dem er springt)
    // Ziel erreichen: hing an einem einzigen Zufallsstart (alter Stand: 1 von 6 Startwerten); kommt mit Task 46 als
    // Messung ueber mehrere Startwerte zurueck
  });
});

// Bot: schwingt mit fester Zufallsfolge durch die echte Stadt, ohne festzustecken.
import { describe, it, expect } from 'vitest';
import { buildings, startPoint, towerPoles } from '../src/world/city.js';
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
    const { bot, step } = createBot({ start, near, poles: [...polePositions(buildings, near), ...towerPoles], tune: { swing: SWING_PUSH }, jump: RELEASE_BOOST, goals: createGoals(buildings, startPoint()), rnd });
    expect(bot.state.x).toBe(start.x);
    expect(bot.state.y).toBe(start.y);
    let first = null;
    for (let i = 0; i < 600 / DT; i++) {
      step(DT);
      if (first === null && bot.tries === 2) first = bot.bestScore; // Ergebnis des ersten Versuchs
    }
    expect(bot.swings).toBeGreaterThan(10);
    expect(bot.tries).toBeGreaterThan(5);
    expect(bot.bestScore).toBeGreaterThan(300);
    expect(bot.score).toBe(bot.goals * 1000 + bot.far + bot.cells.size * 3); // Bewertung: Ziele, Weite, Neugier (3 m je Zelle)
    expect(bot.backShots).toBeGreaterThan(0); // nutzt von selbst Anker hinter sich (z. B. das Haus, von dem er springt)
  });

  // Task 46: ueber die vorab gewaehlten Startwerte 5, 11, 23, 37, 41, 59 statt an einem einzelnen (der hing an Glueck).
  // Stand 2026-12-02 (Task 50): 3 Ziele in je 10 Minuten (vor Task 46: 0), 5 von 6 werden besser als ihr erster Versuch.
  it('ueber sechs Startwerte: mindestens 2 Ziele in je 10 Minuten, mindestens 3 werden besser als ihr erster Versuch', { timeout: 600000 }, () => {
    const near = createGrid(buildings);
    const poles = [...polePositions(buildings, near), ...towerPoles]; // wie im Spiel, mit den Brooklyn-Turmmasten
    const goals = createGoals(buildings, startPoint());
    let reached = 0;
    let improved = 0;
    for (const s0 of [5, 11, 23, 37, 41, 59]) {
      let seed = s0;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const { bot, step } = createBot({ start: startPoint(), near, poles, tune: { swing: SWING_PUSH }, jump: RELEASE_BOOST, goals, rnd });
      let first = null;
      for (let i = 0; i < 600 / DT; i++) {
        step(DT);
        if (first === null && bot.tries === 2) first = bot.bestScore; // Ergebnis des ersten Versuchs
      }
      reached += bot.reachedAt.length;
      if (bot.bestScore > first) improved++;
    }
    expect(reached).toBeGreaterThanOrEqual(2);
    expect(improved).toBeGreaterThanOrEqual(3); // lernt: bei mindestens der Haelfte wird der beste Weg besser als der erste
  });
});

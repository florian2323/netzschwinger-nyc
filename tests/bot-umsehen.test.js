// Task 164: Messoption lookAround. Liegt der einzige Mast hinter dem Bot, findet er ihn nur, wenn er sich umsieht
import { describe, it, expect } from 'vitest';
import { createBot } from '../src/game/bot.js';
import { PHYSICS_DT as DT } from '../src/player/movement.js';

// Zufall fest auf 0.5: Flugrichtung +x (heading pi), erster Schuss in Flugrichtung
function fly(lookAround, seconds, route = null) {
  const start = { x: 0, y: 300, z: 0 };
  const poles = [{ x: 40, y: 300, z: 0 }]; // in +x, der Bot fliegt nach -x
  const { bot, step } = createBot({ start, near: () => [], poles, rnd: () => 0.5, lookAround, route, goals: route ? [{ name: 'Ziel', x: -500, y: 100, z: 0, through: true }] : [] });
  for (let t = 0; t < seconds; t += DT) {
    step(DT);
    if (bot.rope) return true;
  }
  return false;
}

describe('Bot sieht sich um', () => {
  it('ohne Option findet er den Mast hinter sich nicht', () => {
    expect(fly(false, 5)).toBe(false);
  });

  it('mit Option greift er ihn', () => {
    expect(fly(true, 5)).toBe(true);
  });

  it('eine Strecke kann das Umsehen verlangen (Task 196)', () => {
    const route = { id: 'test', stops: ['Ziel'] };
    expect(fly(undefined, 5, route)).toBe(false);
    expect(fly(undefined, 5, { ...route, lookAround: true })).toBe(true);
  });
});

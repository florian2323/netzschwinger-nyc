import { describe, it, expect } from 'vitest';
import { step, G } from '../src/physics/gravity.js';

const fall = (state, seconds, dt) => {
  let s = state;
  for (let t = 0; t < Math.round(seconds / dt); t++) s = step(s, dt);
  return s;
};

describe('Schwerkraft', () => {
  it('freier Fall: nach 1 s etwa 4,9 m gefallen, etwa 9,81 m/s schnell', () => {
    const s = fall({ y: 100, vy: 0 }, 1, 1 / 60);
    expect(100 - s.y).toBeCloseTo(4.905, 2);
    expect(-s.vy).toBeCloseTo(9.81, 2);
  });

  it('haengt nicht von der Bildrate ab', () => {
    const slow = fall({ y: 100, vy: 0 }, 1, 1 / 30);
    const fast = fall({ y: 100, vy: 0 }, 1, 1 / 144);
    expect(slow.y).toBeCloseTo(fast.y, 6);
  });

  it('Wurf nach oben: kehrt nach 2*v/g auf die Starthoehe zurueck', () => {
    const v = 9.81;
    const s = fall({ y: 0, vy: v }, (2 * v) / G, 1 / 100);
    expect(s.y).toBeCloseTo(0, 6);
  });

  it('veraendert den alten Zustand nicht und behaelt weitere Felder', () => {
    const before = { y: 10, vy: 0, x: 3 };
    const after = step(before, 0.1);
    expect(before).toEqual({ y: 10, vy: 0, x: 3 });
    expect(after.x).toBe(3);
  });
});

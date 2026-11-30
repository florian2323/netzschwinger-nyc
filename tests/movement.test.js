import { describe, it, expect } from 'vitest';
import buildings from '../data/buildings.json';
import { update, supportHeight, WALK_SPEED } from '../src/player/movement.js';

const START = { x: 0, y: 381, z: 0, vy: 0 };
const DT = 1 / 60;
const run = (state, input, seconds) => {
  let s = state;
  const seen = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    s = update(s, input, DT, buildings, START);
    seen.push(s);
  }
  return { s, seen };
};

describe('Stehen und Laufen', () => {
  it('bleibt auf dem Dach stehen', () => {
    const { s } = run(START, { forward: 0, right: 0, yaw: 0 }, 2);
    expect(s).toEqual(START);
  });

  it('W laeuft in Blickrichtung (yaw 0 = -z) mit Laufgeschwindigkeit', () => {
    const { s } = run(START, { forward: 1, right: 0, yaw: 0 }, 1);
    expect(s.z).toBeCloseTo(-WALK_SPEED, 6);
    expect(s.x).toBeCloseTo(0, 6);
    expect(s.y).toBe(381);
  });

  it('D laeuft nach rechts (yaw 0 = +x)', () => {
    const { s } = run(START, { forward: 0, right: 1, yaw: 0 }, 1);
    expect(s.x).toBeCloseTo(WALK_SPEED, 6);
  });
});

describe('Absturz und Neustart', () => {
  it('ueber die Dachkante: faellt und landet auf der naechsten Stufe', () => {
    // Dach esb-4 reicht bis x = 10, esb-3 (Dach 320 m) bis x = 30
    const over = run({ ...START, x: 9 }, { forward: 0, right: 1, yaw: 0 }, 0.5).s; // 3 m nach rechts
    expect(over.x).toBeGreaterThan(10);
    expect(over.y).toBeLessThan(381);
    const { s } = run(over, { forward: 0, right: 0, yaw: 0 }, 5);
    expect(s.y).toBe(320);
  });

  it('auf der Strasse: Neustart oben auf dem Empire State Building, jedes Mal', () => {
    // von x = 60 auf Hoehe 381 ins Leere: unter (70, 0) steht kein Gebaeude
    for (let i = 0; i < 3; i++) {
      const { seen } = run({ x: 70, y: 381, z: 0, vy: 0 }, { forward: 0, right: 0, yaw: 0 }, 12);
      expect(seen.some((s) => s.y === START.y && s.x === START.x && s.z === START.z)).toBe(true);
      expect(seen.every((s) => s.y > 0)).toBe(true);
    }
  });
});

describe('supportHeight', () => {
  it('liefert das hoechste Dach unter den Fuessen, sonst 0', () => {
    expect(supportHeight(buildings, 0, 0, 400)).toBe(381);
    expect(supportHeight(buildings, 0, 0, 350)).toBe(320);
    expect(supportHeight(buildings, 70, 0, 400)).toBe(0);
  });
});

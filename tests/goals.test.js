// Ziele: liegen auf den richtigen Daechern, Erreichen wird erkannt, das Startziel zaehlt erst nach dem Wegfliegen.
import { describe, it, expect } from 'vitest';
import { buildings, startPoint } from '../src/world/city.js';
import { createGoals, createTracker, GOAL_RADIUS } from '../src/game/goals.js';

const start = startPoint();
const goals = createGoals(buildings, start);
const byName = (n) => goals.find((g) => g.name === n);
const at = (g, dy = 0) => ({ x: g.x, y: g.y + dy, z: g.z });

describe('Ziele', () => {
  it('ESB-Spitze, drei Daecher nahe am Start und die bekannten Gebaeude', () => {
    expect(goals[0]).toMatchObject({ name: 'Empire State Building', y: start.y });
    expect(goals.filter((g) => g.name === 'Dach nahe am Start')).toHaveLength(3);
    expect(byName('One World Trade Center').y).toBeCloseTo(429, 0);
    expect(byName('Chrysler Building').y).toBeGreaterThan(250);
    expect(byName('Flatiron Building').y).toBeGreaterThan(80);
    expect(goals.length).toBeGreaterThanOrEqual(10);
  });

  it('Erreichen: im Kreis auf dem Dach ja, daneben oder hoch darueber nein', () => {
    const t = createTracker(goals);
    const g = byName('Chrysler Building');
    expect(t.check({ ...at(g), x: g.x + GOAL_RADIUS + 1 })).toEqual([]);
    expect(t.check(at(g, 10))).toEqual([]);
    expect(t.check(at(g, 1))).toEqual([goals.indexOf(g)]);
    expect(t.check(at(g))).toEqual([]); // zaehlt nur einmal
    expect(t.reached.size).toBe(1);
  });

  it('Startziel: Stehenbleiben zaehlt nicht, Wegfliegen und Zurueckkommen schon', () => {
    const t = createTracker(goals);
    expect(t.check(at(goals[0]))).toEqual([]);
    expect(t.check({ ...at(goals[0]), x: start.x + 60 })).toEqual([]);
    expect(t.check(at(goals[0]))).toEqual([0]);
    t.reset();
    expect(t.reached.size).toBe(0);
    expect(t.check(at(goals[0]))).toEqual([]);
  });
});

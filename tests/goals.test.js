// Ziele: liegen auf den richtigen Daechern, Erreichen wird erkannt, der ESB-Ring zaehlt nur beim Durchfliegen.
import { describe, it, expect } from 'vitest';
import { buildings, startPoint } from '../src/world/city.js';
import { createGoals, createTracker, GOAL_RADIUS, THROUGH_RADIUS } from '../src/game/goals.js';

const start = startPoint();
const goals = createGoals(buildings, start);
const byName = (n) => goals.find((g) => g.name === n);
const at = (g, dy = 0) => ({ x: g.x, y: g.y + dy, z: g.z });

describe('Ziele', () => {
  it('ESB-Spitze, drei Daecher nahe am Start und die bekannten Gebaeude', () => {
    expect(goals[0].name).toBe('Empire State Building');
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

  it('ESB: senkrechter Ring neben der Terrasse, ausser Sprungweite; zaehlt nur beim Durchfliegen', () => {
    const t = createTracker(goals);
    const g = goals[0];
    expect(g.through).toBe(true);
    expect(g.y).toBeLessThan(start.y); // unter der Antennenspitze, im Schwung erreichbar
    // auf der Spitze stehen und springen: nichts
    expect(t.check(start)).toEqual([]);
    expect(t.check({ ...start, y: start.y + 2.5 })).toEqual([]);
    // knapp am Ring vorbei (ausserhalb des Radius): nichts
    expect(t.check({ x: g.x - 1, y: g.y + THROUGH_RADIUS + 1, z: g.z })).toEqual([]);
    expect(t.check({ x: g.x + 1, y: g.y + THROUGH_RADIUS + 1, z: g.z })).toEqual([]);
    expect(t.reached.size).toBe(0);
    // hindurchfliegen (neuer Flug von Westen): ja
    const u = createTracker(goals);
    expect(u.check({ x: g.x - 1, y: g.y, z: g.z + 1 })).toEqual([]);
    expect(u.check({ x: g.x + 1, y: g.y, z: g.z + 1 })).toEqual([0]);
  });

  it('ESB: Neustart auf der Spitze ist kein Durchflug (war: nach dem Sterben sofort gruen)', () => {
    const t = createTracker(goals);
    const g = goals[0];
    t.check({ x: g.x - 30, y: g.y, z: g.z }); // irgendwo westlich in Ringhoehe
    expect(t.check({ ...start, restarted: true })).toEqual([]);
    expect(t.check(start)).toEqual([]);
    expect(t.reached.size).toBe(0);
  });

});

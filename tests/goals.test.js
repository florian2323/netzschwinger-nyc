// Ziele: liegen auf den richtigen Daechern, Erreichen wird erkannt, der ESB-Ring zaehlt nur beim Durchfliegen.
import { describe, it, expect } from 'vitest';
import { buildings, startPoint, towerPoles } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { top, update, PHYSICS_DT } from '../src/player/movement.js';
import { TUNE } from './fixtures/tune.js';
import { createGoals, createTracker, FREE_RINGS, freeRings, GOAL_RADIUS, THROUGH_RADIUS } from '../src/game/goals.js';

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

describe('Freie Ringe (Task 190)', () => {
  const near = createGrid(buildings);
  const R = THROUGH_RADIUS + 2;
  const inBox = (b, x, y, z) => Math.abs(b.x - x) <= b.width / 2 && Math.abs(b.z - z) <= b.depth / 2 && y >= (b.base ?? 0) && y <= top(b);
  const find = (n) => FREE_RINGS.find((g) => g.name.includes(n));

  it('mindestens drei, alle zum Durchfliegen, keiner in `goals`', () => {
    expect(FREE_RINGS.length).toBeGreaterThanOrEqual(3);
    for (const g of FREE_RINGS) { expect(g.through).toBe(true); expect(goals.some((h) => h.name === g.name)).toBe(false); }
  });

  it('kein Ring steckt in einem Gebaeude: Rand plus 2 m und je 3 m davor und dahinter frei', () => {
    for (const g of FREE_RINGS) {
      for (let a = 0; a < 360; a += 15) for (let k = 0; k <= R; k += 1.5) for (const dx of [-3, 0, 3]) {
        const x = g.x + dx, y = g.y + Math.sin((a * Math.PI) / 180) * k, z = g.z + Math.cos((a * Math.PI) / 180) * k;
        expect(near(x, z, 6).some((b) => inBox(b, x, y, z)), `${g.name} bei ${a} Grad, ${k} m`).toBe(false);
      }
    }
  });

  it('Gassen-Ring liegt unter den Daechern links und rechts', () => {
    const g = find('Gasse');
    for (const s of [-1, 1]) for (const k of [8, 12, 18]) {
      const roofs = near(g.x, g.z + s * k, 4).filter((b) => Math.abs(b.x - g.x) <= b.width / 2 && Math.abs(b.z - (g.z + s * k)) <= b.depth / 2);
      expect(Math.max(...roofs.map(top)), `Seite ${s}, ${k} m`).toBeGreaterThan(g.y + THROUGH_RADIUS + 20);
    }
  });

  it('Luft-Ring hoch und mit Aussicht, Bruecken-Ring unter der Fahrbahn', () => {
    expect(find('Chrysler').y).toBeGreaterThan(150);
    for (const g of FREE_RINGS.filter((h) => h.name.includes('Bridge'))) expect(g.y + THROUGH_RADIUS, g.name).toBeLessThan(37); // Fahrbahn dort 38 bis 41 m
  });

  it('jeder Ring hat in Seilreichweite einen Anker (Gebaeude oder Mast)', () => {
    for (const g of FREE_RINGS) {
      const wall = near(g.x, g.z, 150).some((b) => top(b) >= g.y + 10 && Math.abs(b.x - g.x) - b.width / 2 < 150 && Math.abs(b.z - g.z) - b.depth / 2 < 150 && Math.hypot(Math.max(0, Math.abs(b.x - g.x) - b.width / 2), Math.max(0, Math.abs(b.z - g.z) - b.depth / 2)) <= 150);
      const pole = towerPoles.some((p) => Math.hypot(p.x - g.x, p.z - g.z) <= 150 && p.y >= g.y);
      expect(wall || pole, g.name).toBe(true);
    }
  });

  it('Durchfliegen zaehlt, Danebenfliegen nicht', () => {
    for (const g of FREE_RINGS) {
      const a = g.axis ?? 'x';
      const near = (d, dy = 0) => ({ ...at(g, dy), [a]: g[a] + d });
      const t = createTracker(FREE_RINGS);
      const i = FREE_RINGS.indexOf(g);
      t.check(near(-2, THROUGH_RADIUS + 1));
      expect(t.check(near(2, THROUGH_RADIUS + 1))).toEqual([]);
      const u = createTracker(FREE_RINGS);
      u.check(near(-2));
      expect(u.check(near(2))).toEqual([i]);
    }
  });

  // Task 204: der Chrysler-Ring oeffnet sich in Schwingrichtung um den Turm
  const chrysler = (rings) => rings.find((g) => g.name === 'Vor dem Chrysler Building');
  const cross = (rings, axis) => {
    const g = chrysler(rings), t = createTracker([g]);
    t.check({ ...at(g), [axis]: g[axis] - 2 });
    return t.check({ ...at(g), [axis]: g[axis] + 2 }).length === 1;
  };

  it('Chrysler-Ring: in Richtung der Oeffnung zaehlt, quer dazu nicht; ?ring=a wie vorher', () => {
    expect([cross(freeRings(), 'z'), cross(freeRings(), 'x')]).toEqual([true, false]);
    expect([cross(freeRings('?ring=a'), 'z'), cross(freeRings('?ring=a'), 'x')]).toEqual([false, true]);
    const others = (list) => list.filter((g) => g !== chrysler(list));
    expect(others(freeRings())).toEqual(others(freeRings('?ring=a')));
  });

  it('Chrysler-Ring: ein Schwung am Seil westlich am Turm vorbei zaehlt, mit ?ring=a nicht', () => {
    // Seil an der Krone, 41 m Kreisradius, mit 21 m/s von Suedwesten nach Norden
    const anchor = { x: 583, y: 270, z: -731 };
    const r = 41 * Math.SQRT1_2, v = 21 * Math.SQRT1_2;
    let state = { x: anchor.x - r, y: 230, z: anchor.z + r, vx: -v, vy: 0, vz: -v };
    const rope = { ...anchor, length: Math.hypot(41, anchor.y - state.y) };
    const grid = createGrid(buildings);
    const now = createTracker([chrysler(freeRings())]), before = createTracker([chrysler(freeRings('?ring=a'))]);
    const input = { forward: 0, right: 0, yaw: 0 };
    for (let i = 0; i < 5 / PHYSICS_DT; i += 1) {
      state = update(state, input, PHYSICS_DT, grid(state.x, state.z, 100), start, rope, TUNE);
      now.check(state);
      before.check(state);
    }
    expect(state.z).toBeLessThan(anchor.z - 10); // ist am Turm vorbei
    expect([now.reached.size, before.reached.size]).toEqual([1, 0]);
  });
});

// Dachaufbauten (Task 184): nur Bild, fest verteilt, nie höher als 4 m, nie auf Wahrzeichen, nie auf der Dachmitte.
import { describe, it, expect } from 'vitest';
import buildings from './fixtures/simple-city.json';
import { rooftopItems, roofCandidates, tankGeometry, MAX_HEIGHT, TANK } from '../src/world/rooftops.js';
import { top } from '../src/player/movement.js';
import { GOAL_RADIUS } from '../src/game/goals.js';

const big = Array.from({ length: 300 }, (_, i) => ({ id: `nyc${1000 + i}`, x: i * 60, z: (i % 7) * 60, width: 34, depth: 30, height: 40 + i % 50, base: 0 }));

describe('rooftopItems', () => {
  const items = rooftopItems(big);
  it('verteilt Aufbauten auf einen Teil der Dächer, bei jedem Laden gleich', () => {
    expect(items.length).toBeGreaterThan(100);
    expect(rooftopItems(big)).toEqual(items);
    const roofs = new Set(items.map((i) => Math.round(i.x / 60)));
    expect(roofs.size).toBeLessThan(big.length); // nicht auf jedem
    expect(roofs.size).toBeGreaterThan(50);
  });
  it('alle Arten kommen vor', () => {
    expect(items.some((i) => i.kind === 'tank')).toBe(true);
    expect(items.some((i) => i.kind === 'box' && i.color === 0x5f8f4a)).toBe(true);
    expect(items.some((i) => i.kind === 'box' && i.sy > 2)).toBe(true);
  });
  it('höchstens 4 m über dem Dach, und innerhalb des Dachs', () => {
    for (const i of items) {
      const b = big.find((c) => Math.abs(c.x - i.x) <= c.width / 2 && Math.abs(c.z - i.z) <= c.depth / 2);
      expect(b).toBeDefined();
      const height = i.kind === 'tank' ? TANK.legs + TANK.body + TANK.cap : i.y + i.sy / 2 - top(b);
      expect(height).toBeLessThanOrEqual(MAX_HEIGHT + 1e-9);
      if (i.kind === 'box') {
        expect(i.y - i.sy / 2).toBeCloseTo(top(b));
        expect(Math.abs(i.x - b.x) + i.sx / 2).toBeLessThanOrEqual(b.width / 2 + 1e-9);
        expect(Math.abs(i.z - b.z) + i.sz / 2).toBeLessThanOrEqual(b.depth / 2 + 1e-9);
      }
    }
  });
  it('lässt den Zielring in der Dachmitte frei (Brüstung am Rand ausgenommen)', () => {
    for (const i of items) {
      const b = big.find((c) => Math.abs(c.x - i.x) <= c.width / 2 && Math.abs(c.z - i.z) <= c.depth / 2);
      const hx = i.kind === 'tank' ? TANK.radius : i.sx / 2, hz = i.kind === 'tank' ? TANK.radius : i.sz / 2;
      if (i.kind === 'box' && i.color === 0xb9b4aa) continue; // Brüstung
      const dx = Math.max(Math.abs(i.x - b.x) - hx, 0), dz = Math.max(Math.abs(i.z - b.z) - hz, 0);
      expect(Math.hypot(dx, dz)).toBeGreaterThanOrEqual(GOAL_RADIUS);
    }
  });
  it('keine Aufbauten auf Teilen, Wahrzeichen, Aufsätzen und kleinen Dächern', () => {
    const list = [
      { id: 'nyc1016741', x: 0, z: 0, width: 40, depth: 40, height: 100 }, { id: 'nyc1016741-100', x: 0, z: 0, width: 10, depth: 10, base: 100, height: 20 },
      { id: 'osm34633854', x: 200, z: 0, width: 40, depth: 40, height: 100 }, { id: 'nyc1088961-s3', x: 400, z: 0, width: 40, depth: 40, height: 100 },
      { id: 'nyc3', x: 600, z: 0, width: 8, depth: 40, height: 100 },
    ];
    expect(roofCandidates(list)).toEqual([]);
    expect(rooftopItems(list)).toEqual([]);
  });
  it('Teile normaler Gebäude (nycN-n) gehören dazu', () => {
    expect(roofCandidates([{ id: 'nyc5-2', x: 0, z: 0, width: 30, depth: 30, height: 50 }]).length).toBe(1);
  });
  it('läuft auf der Teststadt', () => {
    expect(() => rooftopItems(buildings)).not.toThrow();
  });
});

describe('tankGeometry', () => {
  it('ist 4 m hoch und hat Farben', () => {
    const g = tankGeometry();
    g.computeBoundingBox();
    expect(g.boundingBox.min.y).toBeCloseTo(0);
    expect(g.boundingBox.max.y).toBeCloseTo(MAX_HEIGHT);
    expect(g.attributes.color.count).toBe(g.attributes.position.count);
  });
});

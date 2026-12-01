// Strassenlampen: stehen auf freier Flaeche nahe an Fassaden, nie in einem Gebaeude.
import { describe, it, expect } from 'vitest';
import buildings from './fixtures/simple-city.json';
import { lampPositions } from '../src/world/lamps.js';

const GROUND = { minX: -700, maxX: 700, minZ: -700, maxZ: 700 };

const inside = (p, b) => Math.abs(p.x - b.x) < b.width / 2 && Math.abs(p.z - b.z) < b.depth / 2;

describe('lampPositions', () => {
  const lamps = lampPositions(buildings, GROUND);

  it('findet Lampen', () => {
    expect(lamps.length).toBeGreaterThan(10);
  });

  it('keine Lampe steht in einem Gebaeude', () => {
    for (const p of lamps) for (const b of buildings) expect(inside(p, b)).toBe(false);
  });

  it('jede Lampe hat eine Fassade in der Naehe', () => {
    for (const p of lamps) {
      const near = buildings.some((b) => Math.abs(p.x - b.x) < b.width / 2 + 8 && Math.abs(p.z - b.z) < b.depth / 2 + 8);
      expect(near).toBe(true);
    }
  });

  it('ohne Gebaeude keine Lampen', () => {
    expect(lampPositions([], GROUND)).toEqual([]);
  });
});

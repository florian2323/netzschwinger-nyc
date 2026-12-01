// Masten an den Nordfassaden: ragen ins Freie, nie in ein Gebaeude.
import { describe, it, expect } from 'vitest';
import buildings from './fixtures/simple-city.json';
import { polePositions, POLE_LENGTH } from '../src/world/poles.js';
import { createGrid } from '../src/world/grid.js';
import { top } from '../src/player/movement.js';

const inside = (b, x, y, z) => Math.abs(x - b.x) < b.width / 2 && Math.abs(z - b.z) < b.depth / 2 && y > (b.base ?? 0) && y < top(b);

describe('polePositions', () => {
  const poles = polePositions(buildings, createGrid(buildings));

  it('findet Masten', () => {
    expect(poles.length).toBeGreaterThan(10);
  });

  it('jeder Mast sitzt an einer Nordfassade und ragt nach -z', () => {
    for (const p of poles) {
      const wall = buildings.some((b) => Math.abs(b.z - b.depth / 2 - (p.z + POLE_LENGTH)) < 1e-6
        && Math.abs(p.x - b.x) < b.width / 2 && p.y > (b.base ?? 0) && p.y < top(b));
      expect(wall).toBe(true);
    }
  });

  it('kein Mast steckt in einem Gebaeude', () => {
    for (const p of poles) for (const b of buildings) {
      expect(inside(b, p.x, p.y, p.z)).toBe(false);
      expect(inside(b, p.x, p.y, p.z + POLE_LENGTH / 2)).toBe(false);
    }
  });

  it('ohne Gebaeude keine Masten', () => {
    expect(polePositions([], () => [])).toEqual([]);
  });
});

// Masten an allen Fassaden: sitzen an einer Wand, ragen ins Freie, nie in ein Gebaeude.
import { describe, it, expect } from 'vitest';
import buildings from './fixtures/simple-city.json';
import { polePositions, POLE_LENGTH } from '../src/world/poles.js';
import { createGrid } from '../src/world/grid.js';
import { top } from '../src/player/movement.js';

const inside = (b, x, y, z) => Math.abs(x - b.x) < b.width / 2 && Math.abs(z - b.z) < b.depth / 2 && y > (b.base ?? 0) && y < top(b);
const onFace = (b, x, y, z) => Math.abs(x - b.x) <= b.width / 2 + 1e-6 && Math.abs(z - b.z) <= b.depth / 2 + 1e-6
  && (Math.abs(Math.abs(x - b.x) - b.width / 2) < 1e-6 || Math.abs(Math.abs(z - b.z) - b.depth / 2) < 1e-6)
  && y > (b.base ?? 0) && y < top(b);

describe('polePositions', () => {
  const poles = polePositions(buildings, createGrid(buildings));

  it('findet Masten in alle vier Richtungen', () => {
    for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      expect(poles.filter((p) => p.dx === dx && p.dz === dz).length).toBeGreaterThan(3);
    }
  });

  it('jeder Mast beginnt an einer Fassade und zeigt von ihr weg', () => {
    for (const p of poles) {
      const fx = p.x - p.dx * POLE_LENGTH, fz = p.z - p.dz * POLE_LENGTH;
      expect(buildings.some((b) => onFace(b, fx, p.y, fz) && !inside(b, fx + p.dx, p.y, fz + p.dz))).toBe(true);
    }
  });

  it('kein Mast steckt in einem Gebaeude', () => {
    for (const p of poles) for (const b of buildings) {
      expect(inside(b, p.x, p.y, p.z)).toBe(false);
      expect(inside(b, p.x - (p.dx * POLE_LENGTH) / 2, p.y, p.z - (p.dz * POLE_LENGTH) / 2)).toBe(false);
    }
  });

  it('ohne Gebaeude keine Masten', () => {
    expect(polePositions([], () => [])).toEqual([]);
  });
});

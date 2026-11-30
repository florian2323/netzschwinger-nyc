import { describe, it, expect } from 'vitest';
import { createGrid } from '../src/world/grid.js';
import { buildings } from '../src/world/city.js';

describe('createGrid', () => {
  const near = createGrid(buildings);
  const reaches = (b, x, z, r) => Math.abs(b.x - x) <= b.width / 2 + r && Math.abs(b.z - z) <= b.depth / 2 + r;

  it('findet jeden Quader, der nahe genug ist (Vergleich mit allen)', () => {
    for (const [x, z] of [[0, 0], [123.4, -456.7], [-600, 600], [10, 310]]) {
      const found = new Set(near(x, z, 20));
      for (const b of buildings.filter((q) => reaches(q, x, z, 20))) expect(found.has(b)).toBe(true);
    }
  });

  it('liefert nur einen kleinen Teil der Stadt', () => {
    expect(near(0, 0, 20).length).toBeLessThan(buildings.length / 20);
  });
});

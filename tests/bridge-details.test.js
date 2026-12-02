// Brueckendetails: Brooklyn-Tuerme werden ersetzt (alte Quader unsichtbar), Lichter nur abends.
import { describe, it, expect } from 'vitest';
import { bridges, buildings } from '../src/world/city.js';
import { createBridgeDetails, towerBlocks } from '../src/world/bridge-details.js';

const supports = buildings.filter((b) => b.use === 'bridge');
const brooklyn = bridges.find((b) => b.name === 'Brooklyn Bridge');

describe('Brueckendetails', () => {
  it('beide Brooklyn-Tuerme: ihre Quader werden versteckt, die anderer Bruecken nicht', () => {
    const { hidden } = createBridgeDetails(bridges, supports, false);
    const own = brooklyn.towers.flatMap((t) => towerBlocks(supports, t).map((b) => b.id));
    expect(own.length).toBeGreaterThan(10);
    expect(new Set(hidden)).toEqual(new Set(own));
  });

  it('Lichter an den Seilen nur abends', () => {
    const count = (g) => g.children.filter((c) => c.isInstancedMesh).length;
    expect(count(createBridgeDetails(bridges, supports, false).group)).toBe(0);
    expect(count(createBridgeDetails(bridges, supports, true).group)).toBe(1);
  });
});

import { describe, it, expect } from 'vitest';
import buildings from './fixtures/simple-city.json';
import { findAnchor } from '../src/player/web.js';

const norm = (x, y, z) => { const l = Math.hypot(x, y, z); return { x: x / l, y: y / l, z: z / l }; };
const NORTH = norm(0, 0, -1);

describe('findAnchor', () => {
  it('trifft eine Fassade: m12 beginnt bei z = -55', () => {
    const hit = findAnchor({ x: 0, y: 150, z: -40 }, NORTH, buildings);
    expect(hit.z).toBeCloseTo(-55, 6);
    expect(hit.distance).toBeCloseTo(15, 6);
  });

  it('verdecktes Ziel: das naechste Gebaeude gewinnt (esb-3 vor m12)', () => {
    const hit = findAnchor({ x: 0, y: 150, z: 40 }, NORTH, buildings);
    expect(hit.z).toBeCloseTo(20, 6);
  });

  it('trifft ein Dach von oben', () => {
    const hit = findAnchor({ x: 0, y: 300, z: -80 }, norm(0, -1, 0), buildings);
    expect(hit.y).toBeCloseTo(200, 6);
  });

  it('Blick in den Himmel: kein Treffer', () => {
    expect(findAnchor({ x: 0, y: 382.8, z: 0 }, norm(1, 0.2, 1), buildings)).toBeNull();
  });

  it('Ziel zu weit: kein Treffer', () => {
    expect(findAnchor({ x: 0, y: 150, z: -40 }, NORTH, buildings, 10)).toBeNull();
  });

  it('Start im Gebaeude zaehlt dieses nicht als Treffer', () => {
    const hit = findAnchor({ x: 0, y: 150, z: 0 }, NORTH, buildings); // in esb-3
    expect(hit.z).toBeCloseTo(-55, 6);
  });
});

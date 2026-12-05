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

describe('Dachreihe', () => {
  it('jedes Haus ab 30 m hat Masten 2 m unter der Dachkante, niedrigere nicht', () => {
    const near = createGrid(buildings);
    const poles = polePositions(buildings, near);
    const high = buildings.find((b) => b.id === 'm07'); // 60 m hoch
    expect(poles.some((p) => Math.abs(p.y - 58) < 1e-9 && Math.abs(p.x - p.dx * POLE_LENGTH - high.x) <= high.width / 2 + 1e-6
      && Math.abs(p.z - p.dz * POLE_LENGTH - high.z) <= high.depth / 2 + 1e-6)).toBe(true);
    const low = [{ id: 'low', x: 0, z: 0, width: 20, depth: 20, height: 25 }];
    expect(polePositions(low, createGrid(low))).toEqual([]);
  });
});

describe('Mastverteilung (Task 56)', async () => {
  const { polePositions } = await import('../src/world/poles.js');
  const { createGrid } = await import('../src/world/grid.js');
  const tower = { id: 't', x: 0, z: 0, width: 40, depth: 40, height: 200 };
  const facing = (list, dz) => list.filter((p) => p.dz === dz && p.dx === 0);

  it('frei stehend: oben eine Reihe, darunter nur alle 60 m', () => {
    const poles = facing(polePositions([tower], createGrid([tower])), 1);
    const heights = [...new Set(poles.map((p) => p.y))].sort((a, b) => a - b);
    expect(heights).toEqual([45, 105, 165, 198]);
  });

  it('Strassenschlucht: zur engen Strasse hin nur die Dachreihe, zur freien Seite auch Zwischenreihen', () => {
    const neighbor = { id: 'n', x: 0, z: 55, width: 40, depth: 40, height: 200 }; // 15 m Strasse vor der +z-Fassade
    const all = polePositions([tower, neighbor], createGrid([tower, neighbor]));
    const ownSouth = facing(all, 1).filter((p) => p.z < 30);
    const ownNorth = facing(all, -1).filter((p) => p.z < 0);
    expect([...new Set(ownSouth.map((p) => p.y))]).toEqual([198]);
    expect(new Set(ownNorth.map((p) => p.y)).size).toBe(4);
  });
});

describe('parkPoles (Nordspitze, Task 79)', async () => {
  const { parkPoles } = await import('../src/world/poles.js');

  it('reicht westlich von x = -1850 ohne grosse Luecke bis an den Zielpunkt', () => {
    const poles = parkPoles('');
    expect(poles.every((p) => p.x < -1850 && p.post)).toBe(true);
    for (let i = 1; i < poles.length; i++) expect(Math.hypot(poles[i].x - poles[i - 1].x, poles[i].z - poles[i - 1].z)).toBeLessThan(80);
    const last = poles.at(-1);
    expect(Math.hypot(last.x + 2549, last.z + 14931)).toBeLessThan(60);
  });

  it('?inwood=a: alte Welt ohne die Masten', () => {
    expect(parkPoles('?inwood=a')).toEqual([]);
  });
});

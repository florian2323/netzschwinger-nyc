// Bruecken: Umrechnung gegen die Referenzdatei, Tuerme aus OSM, Tragseile haengen zwischen den Turmspitzen durch.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { convert } from '../scripts/bridges-convert.mjs';
import { cablePoints } from '../src/world/bridges.js';
import { buildings } from '../src/world/city.js';

const raw = JSON.parse(readFileSync('data/bridges/raw.json', 'utf8'));
const nyc = JSON.parse(readFileSync('data/nyc/buildings.json', 'utf8'));
const data = JSON.parse(readFileSync('data/bridges/bridges.json', 'utf8'));

describe('Bruecken', () => {
  it('Umrechnung ergibt genau data/bridges/bridges.json, ohne Probleme', () => {
    const { bridges, supports, problems } = convert(raw, nyc);
    expect({ bridges, supports }).toEqual(data);
    expect(problems).toEqual([]);
  });

  it('fuenf Bruecken; Haengebruecken mit zwei Tuermen in OSM-Hoehe', () => {
    const by = Object.fromEntries(data.bridges.map((b) => [b.name, b]));
    expect(Object.keys(by).sort()).toEqual(['Brooklyn Bridge', 'George Washington Bridge', 'Manhattan Bridge', 'Queensboro Bridge', 'Williamsburg Bridge']);
    expect(by['George Washington Bridge'].towers.map((t) => t.top)).toEqual([184, 184]);
    expect(by['George Washington Bridge'].deck[1].y).toBeCloseTo(64.4); // ohne OSM-Hoehe: 35 % der Turmhoehe
    expect(by['Brooklyn Bridge'].towers.map((t) => t.top)).toEqual([82.9, 82.9]);
    expect(by['Manhattan Bridge'].towers.map((t) => t.top)).toEqual([102, 102]);
    expect(by['Queensboro Bridge'].towers).toEqual([]); // Auslegerbruecke, keine Seile
    for (const b of data.bridges) expect(Math.max(...b.deck.map((p) => p.y))).toBeGreaterThanOrEqual(40);
  });

  it('Tuerme und Widerlager sind Teil der Stadt (Seil einhaengen, landen)', () => {
    const ids = new Set(buildings.map((b) => b.id));
    // Brooklyn-Tuerme sind durch Sockel, Pfeiler und Riegel mit freien Boegen ersetzt (tower-shape.js, Task 41)
    const brooklyn = data.bridges.find((x) => x.name === 'Brooklyn Bridge');
    const replaced = (s) => brooklyn.towers.some((t) => Math.hypot(s.x - t.x, s.z - t.z) < 30);
    for (const s of data.supports) expect(ids.has(s.id) || replaced(s)).toBe(true);
    expect(buildings.filter((b) => b.id.startsWith('brooklyn-tower')).length).toBeGreaterThan(100);
    expect(data.supports.every((s) => s.use === 'bridge')).toBe(true);
  });

  it('Tragseil: oben an den Tuermen, in der Mitte knapp ueber der Fahrbahn', () => {
    const b = data.bridges.find((x) => x.name === 'Brooklyn Bridge');
    const pts = cablePoints(b, 10);
    const top = Math.max(...pts.map((p) => p.y));
    expect(top).toBeCloseTo(82.9, 1);
    const mid = pts.reduce((m, p) => {
      const d = Math.hypot(p.x - (b.towers[0].x + b.towers[1].x) / 2, p.z - (b.towers[0].z + b.towers[1].z) / 2);
      return d < m.d ? { d, y: p.y } : m;
    }, { d: Infinity, y: 0 });
    expect(mid.y).toBeGreaterThan(b.deck[1].y);
    expect(mid.y).toBeLessThan(b.deck[1].y + 10);
  });
});

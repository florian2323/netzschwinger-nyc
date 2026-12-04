import { describe, it, expect } from 'vitest';
import { edgePointer, pointerText } from '../src/ui/wayfinder.js';

// Blick nach +x: rechts ist +z
const eye = { x: 0, y: 100, z: 0 };
const east = { x: 1, y: 0, z: 0 };
const at = (x, y, z, look = east) => edgePointer(eye, look, { x, y, z }, 60, 1.5);

describe('Wegweiser (Task 64)', () => {
  it('Ziel im Bild: kein Pfeil', () => {
    expect(at(100, 100, 0)).toBeNull();
    expect(at(100, 150, 80)).toBeNull();
  });

  it('links und rechts ausserhalb', () => {
    expect(at(10, 100, -100)).toMatchObject({ x: -1 });
    expect(Math.abs(at(10, 100, -100).angle)).toBeCloseTo(Math.PI);
    expect(at(10, 100, 100)).toMatchObject({ x: 1 });
    expect(at(10, 100, 100).angle).toBeCloseTo(0);
  });

  it('hinten: zur Seite, auch genau hinten und hinten oben', () => {
    expect(at(-100, 100, 0).x).toBe(1);
    expect(at(-100, 100, -5).x).toBe(-1);
    expect(Math.abs(at(-100, 300, 5).x)).toBeCloseTo(1);
  });

  it('oben und unten', () => {
    const above = at(10, 300, 0);
    expect(above.y).toBe(1);
    expect(above.angle).toBeCloseTo(Math.PI / 2);
    expect(at(10, -100, 0).y).toBe(-1);
  });

  it('geneigter Blick: ein Ziel in Blickrichtung ist im Bild, ein waagerechtes darunter', () => {
    const steep = { x: 0.5, y: Math.sqrt(0.75), z: 0 }; // 60 Grad nach oben
    expect(at(50, 100 + 100 * Math.sqrt(0.75), 0, steep)).toBeNull();
    expect(at(100, 100, 0, steep).y).toBe(-1);
  });

  it('Text: Entfernung und Hoehenunterschied', () => {
    expect(pointerText(eye, { x: 30, y: 135.4, z: 40 })).toBe('50 m · ↑ 35 m');
    expect(pointerText(eye, { x: 30, y: 80, z: 40 })).toBe('50 m · ↓ 20 m');
  });
});

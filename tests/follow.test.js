// Hinter-Sicht (Task 39): Kamera hinter und ueber der Figur, nie in einem Haus.
import { describe, it, expect } from 'vitest';
import { followCamera, FOLLOW_BACK, FOLLOW_UP } from '../src/player/follow.js';
import { blocked } from '../src/player/movement.js';

const feet = { x: 0, y: 100, z: 0 };
const forward = { x: 0, y: 0, z: -1 }; // Blick nach -z, Kamera also bei +z

describe('Hinter-Sicht', () => {
  it('frei: FOLLOW_BACK hinter und FOLLOW_UP ueber den Fuessen', () => {
    const c = followCamera(feet, forward, []);
    expect(c.z).toBeCloseTo(FOLLOW_BACK, 6);
    expect(c.y).toBeCloseTo(feet.y + FOLLOW_UP, 6);
  });

  it('Haus hinter der Figur: Kamera rueckt heran und steckt nicht darin', () => {
    const wall = [{ id: 'w', x: 0, z: 23, width: 50, depth: 40, height: 300 }]; // Fassade bei z = 3
    const c = followCamera(feet, forward, wall);
    expect(c.z).toBeLessThan(3);
    expect(blocked(wall, c.x, c.z, c.y - 0.5)).toBe(false);
  });

  // Task 96: Figur 0,31 m vor der Wand (so nah kommt sie heran). Haus a: Westwand bei x = 0,31, Haus b: Wand bei z = 0,31
  const east = { id: 'a', x: 20.31, z: 0, width: 40, depth: 40, height: 300 };
  const south = { id: 'b', x: 0, z: 20.31, width: 40, depth: 40, height: 300 };
  const look = (deg, y = 0) => {
    const r = (deg * Math.PI) / 180;
    const h = Math.sqrt(1 - y * y);
    return { x: Math.sin(r) * h, y, z: -Math.cos(r) * h };
  };
  it.each([
    ['mit dem Ruecken zur Wand', [south], [0]],
    ['schraeg zur Wand', [south], [-75, -45, -20, 20, 45, 75]],
    ['seitlich zur Wand', [south], [-90, 90]],
    ['in der Hausecke, in jede Richtung', [east, south], Array.from({ length: 72 }, (_, i) => i * 5)],
  ])('%s: Kamera in keinem Haus', (_, houses, angles) => {
    for (const deg of angles) {
      for (const y of [-0.9, -0.5, 0, 0.5, 0.9]) {
        const c = followCamera(feet, look(deg, y), houses);
        expect(blocked(houses, c.x, c.z, c.y - 0.5), `${deg} Grad, y ${y}`).toBe(false);
      }
    }
  });
});

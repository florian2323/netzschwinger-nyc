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
});

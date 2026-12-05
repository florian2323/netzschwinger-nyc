// Einholen darf nie in ein Haus ziehen (Task 95, Florian: „mit der Leertaste in ein Gebaeude hineingezogen und schwebt dann“).
// Feste Lagen an Kanten, Ecken und Treppenfassaden; fuenfmal Leertaste, in der Reihenfolge von src/main.js.
import { describe, it, expect } from 'vitest';
import { update, blocked, reelIn, PHYSICS_DT as DT } from '../src/player/movement.js';
import { reel, reelPress, takeUp, REEL_STEP, SWING_PUSH } from '../src/physics/rope.js';

const HOUSE = [{ id: 'h', x: 0, z: 0, width: 20, depth: 20, height: 50 }]; // Waende bei +-10, Dach auf 50
// Treppenfassade (schraege Westwand) nach Westen, je Stufe 2 m weiter
const STAIRS = Array.from({ length: 5 }, (_, i) => ({ id: `s-${i + 1}`, x: i, z: 0, width: 20 - 2 * i, depth: 20, base: i * 10, height: 10 }));
const STILL = { forward: 0, right: 0, yaw: 0 };
const START = { x: 0, y: 500, z: 100, vx: 0, vy: 0, vz: 0 };

// [Haeuser, Figur x, y, z, Anker x, y, z]
const CASES = [
  // Seil ueber die Dachkante
  [HOUSE, -14, 40, 0, 0, 65, 0], [HOUSE, -11, 45, 0, 5, 60, 0], [HOUSE, -12, 30, 0, 0, 70, 0], [HOUSE, -18, 46, 0, 8, 55, 0],
  [HOUSE, 0, 47, 14, 0, 62, -5], [HOUSE, 13, 44, 3, -6, 58, 3], [HOUSE, -10.5, 48, 0, -4, 56, 0],
  // um die Hausecke
  [HOUSE, -14, 30, 8, 8, 45, -14], [HOUSE, -11, 20, 11, 11, 35, -11], [HOUSE, 12, 25, 9, -9, 40, 12],
  [HOUSE, -8, 15, -13, -13, 30, 8], [HOUSE, -11, 40, 10, 10, 55, -11],
  // quer durchs Haus und von unten gegen die Wand
  [HOUSE, 14, 30, 0, -11, 45, 0], [HOUSE, 0, 20, -13, 0, 40, 11],
  // Treppenfassade
  [STAIRS, -16, 25, 0, 4, 60, 0], [STAIRS, -13, 5, 0, 2, 55, 0], [STAIRS, -10, 18, 0, 6, 52, 0],
  [STAIRS, -8, 35, 3, 5, 58, -3], [STAIRS, -14, 40, 9, 8, 55, -12], [STAIRS, -11.5, 12, 0, -2, 45, 0],
];

// Zahl der Schritte, in denen die Figur in einem Quader steckt, und das Seil am Ende
function run([buildings, x, y, z, ax, ay, az], pull) {
  let s = { x, y, z, vx: 0, vy: 0, vz: 0 };
  let rope = { x: ax, y: ay, z: az, length: Math.hypot(ax - x, ay - y, az - z) };
  let left = 1;
  let inside = 0;
  for (let i = 0; i < 4 / DT; i++) {
    if (i % Math.round(0.4 / DT) === 0 && i < 2 / DT) left *= reelPress(rope.length * left);
    if (left < 1) {
      const f = Math.max(left, REEL_STEP ** (DT / 0.2));
      ({ state: s, rope } = pull(buildings, s, rope, f));
      left /= f;
      if (blocked(buildings, s.x, s.z, s.y)) inside++;
    }
    rope = takeUp(s, rope);
    s = update(s, STILL, DT, buildings, START, rope, { swing: SWING_PUSH });
    if (s.restarted) break;
    if (blocked(buildings, s.x, s.z, s.y)) inside++;
  }
  return { inside, rope };
}

describe('Einholen an Haeusern (Task 95)', () => {
  it('die Lagen beginnen im Freien', () => {
    expect(CASES).toHaveLength(20);
    for (const [buildings, x, y, z] of CASES) expect(blocked(buildings, x, z, y)).toBe(false);
  });

  it('der Fehler: ohne Pruefung steckt die Figur ueber die Dachkante im Quader', () => {
    expect(run(CASES[0], (_, s, r, f) => reel(s, r, f)).inside).toBeGreaterThan(0);
  });

  it.each(CASES.map((c, i) => [i, c]))('Lage %i: in keinem Schritt in einem Quader', (_, c) => {
    expect(run(c, reelIn).inside).toBe(0);
  });

  it('im Freien holt es ein wie bisher', () => {
    const s = { x: 0, y: 50, z: 0, vx: 10, vy: 0, vz: 0 };
    const rope = { x: 0, y: 100, z: 0, length: 50 };
    expect(reelIn([], s, rope, 0.95)).toEqual(reel(s, rope, 0.95));
  });

  it('ein grosser Ruck springt nicht durch ein Haus hindurch', () => {
    const s = { x: -14, y: 30, z: 0, vx: 0, vy: 0, vz: 0 };
    const rope = { x: 16, y: 30, z: 0, length: 30 };
    expect(reelIn(HOUSE, s, rope, 0.1)).toEqual({ state: s, rope }); // Ziel x = 13 waere frei, dazwischen steht das Haus
  });
});

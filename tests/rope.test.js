import { describe, it, expect } from 'vitest';
import { constrain } from '../src/physics/rope.js';
import { update, PHYSICS_DT as DT } from '../src/player/movement.js';
import { G } from '../src/physics/gravity.js';

const STILL = { forward: 0, right: 0, yaw: 0 };
const START = { x: 0, y: 381, z: 0, vx: 0, vy: 0, vz: 0 };
// Pendel hoch in der Luft, ohne Gebaeude: Einhaengepunkt 1000 m hoch
const pendulum = (length, angle) => ({
  rope: { x: 0, y: 1000, z: 0, length },
  state: { x: length * Math.sin(angle), y: 1000 - length * Math.cos(angle), z: 0, vx: 0, vy: 0, vz: 0 },
});
const swing = (state, rope, seconds) => {
  const seen = [state];
  let s = state;
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    s = update(s, STILL, DT, [], START, rope);
    seen.push(s);
  }
  return seen;
};
const dist = (s, r) => Math.hypot(s.x - r.x, s.y - r.y, s.z - r.z);
const energy = (s) => G * s.y + (s.vx ** 2 + s.vy ** 2 + s.vz ** 2) / 2;

describe('constrain', () => {
  const rope = { x: 0, y: 10, z: 0, length: 5 };

  it('lockeres Seil: nichts passiert', () => {
    const s = { x: 0, y: 7, z: 0, vx: 1, vy: -2, vz: 0 };
    expect(constrain(s, rope)).toEqual(s);
  });

  it('gespannt: zurueck auf die Laenge, Geschwindigkeit nach aussen weg, quer bleibt', () => {
    const s = constrain({ x: 0, y: 4, z: 0, vx: 3, vy: -2, vz: 0 }, rope);
    expect(dist(s, rope)).toBeCloseTo(5, 9);
    expect(s.vy).toBeCloseTo(0, 9);
    expect(s.vx).toBe(3);
  });

  it('nur Zug, kein Druck: Bewegung zum Einhaengepunkt hin bleibt', () => {
    const s = constrain({ x: 0, y: 4, z: 0, vx: 0, vy: 2, vz: 0 }, rope);
    expect(s.vy).toBe(2);
  });
});

describe('Pendel', () => {
  it('haelt die Fadenlaenge', () => {
    const { rope, state } = pendulum(50, Math.PI / 4);
    for (const s of swing(state, rope, 20)) expect(dist(s, rope)).toBeLessThanOrEqual(50 + 1e-9);
  });

  it('verliert hoechstens wenige Prozent Energie in 20 s', () => {
    const { rope, state } = pendulum(50, Math.PI / 4);
    const seen = swing(state, rope, 20);
    const lowest = 1000 - 50;
    const e0 = energy(state) - G * lowest;
    const e1 = energy(seen.at(-1)) - G * lowest;
    expect(e1 / e0).toBeGreaterThan(0.97);
    expect(e1 / e0).toBeLessThanOrEqual(1 + 1e-6);
  });

  it('Schwingungsdauer etwa 2*pi*sqrt(L/g) bei kleinem Ausschlag', () => {
    const L = 20;
    const { rope, state } = pendulum(L, 0.1);
    const seen = swing(state, rope, 30);
    const crossings = [];
    for (let i = 1; i < seen.length; i++) {
      if (seen[i - 1].x > 0 && seen[i].x <= 0) crossings.push(i * DT); // Durchgang von + nach -
    }
    const period = (crossings.at(-1) - crossings[0]) / (crossings.length - 1);
    expect(period).toBeCloseTo(2 * Math.PI * Math.sqrt(L / G), 1);
  });

  it('nach dem Loesen fliegt man mit dem Schwung weiter', () => {
    const { rope, state } = pendulum(50, Math.PI / 4);
    const bottom = swing(state, rope, 2.4).reduce((a, b) => (b.y < a.y ? b : a)); // tiefster Punkt
    expect(bottom.vx).toBeLessThan(-10);
    const free = update(bottom, STILL, DT, [], START, null);
    expect(free.x).toBeCloseTo(bottom.x + bottom.vx * DT, 9);
  });
});

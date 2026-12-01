import { describe, it, expect } from 'vitest';
import buildings from './fixtures/simple-city.json';
import { update, supportHeight, blocked, WALK_SPEED, RADIUS, PUSH_OFF } from '../src/player/movement.js';

const START = { x: 0, y: 381, z: 0, vx: 0, vy: 0, vz: 0 };
const STILL = { forward: 0, right: 0, yaw: 0 };
const DT = 1 / 60;
const run = (state, input, seconds) => {
  let s = state;
  const seen = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    s = update(s, input, DT, buildings, START);
    seen.push(s);
  }
  return { s, seen };
};

describe('Stehen und Laufen', () => {
  it('bleibt auf dem Dach stehen', () => {
    const { s } = run(START, { forward: 0, right: 0, yaw: 0 }, 2);
    expect(s).toEqual(START);
  });

  it('W laeuft in Blickrichtung (yaw 0 = -z) mit Laufgeschwindigkeit', () => {
    const { s } = run(START, { forward: 1, right: 0, yaw: 0 }, 1);
    expect(s.z).toBeCloseTo(-WALK_SPEED, 6);
    expect(s.x).toBeCloseTo(0, 6);
    expect(s.y).toBe(381);
  });

  it('D laeuft nach rechts (yaw 0 = +x)', () => {
    const { s } = run(START, { forward: 0, right: 1, yaw: 0 }, 1);
    expect(s.x).toBeCloseTo(WALK_SPEED, 6);
  });
});

describe('Absturz und Neustart', () => {
  it('ueber die Kante geschoben: faellt senkrecht auf die naechste Stufe', () => {
    // Dach esb-4 reicht bis x = 10, esb-3 (Dach 320 m) bis x = 30
    const { s } = run({ ...START, x: 10 + RADIUS + 0.1 }, STILL, 5);
    expect(s.y).toBe(320);
    expect(s.x).toBeCloseTo(10 + RADIUS + 0.1, 6);
  });

  it('Schwung bleibt in der Luft erhalten, Landung stoppt ihn', () => {
    const off = run({ ...START, x: 9 }, { forward: 0, right: 1, yaw: 0 }, 0.5).s;
    expect(off.vx).toBeCloseTo(WALK_SPEED, 6);
    const { s, seen } = run(off, STILL, 10);
    expect(seen.some((p) => p.y < 381 && p.y > 0 && p.vx === WALK_SPEED)).toBe(true);
    expect(s.vx).toBe(0);
    expect(s.y).toBeGreaterThan(0);
  });

  it('auf der Strasse: Neustart oben auf dem Empire State Building, jedes Mal', () => {
    // von x = 60 auf Hoehe 381 ins Leere: unter (70, 0) steht kein Gebaeude
    for (let i = 0; i < 3; i++) {
      const { seen } = run({ ...START, x: 70 }, STILL, 12);
      expect(seen.some((s) => s.y === START.y && s.x === START.x && s.z === START.z)).toBe(true);
      expect(seen.every((s) => s.y > 0)).toBe(true);
    }
  });
});

describe('supportHeight', () => {
  it('liefert das hoechste Dach unter den Fuessen, sonst 0', () => {
    expect(supportHeight(buildings, 0, 0, 400)).toBe(381);
    expect(supportHeight(buildings, 0, 0, 350)).toBe(320);
    expect(supportHeight(buildings, 70, 0, 400)).toBe(0);
  });
});

describe('Kollision', () => {
  // Auf dem Dach von esb-3 (320 m) steht esb-4 als Wand: x und z jeweils -10..10, bis 381 m
  const ON_ESB3 = { x: 20, y: 320, z: 0, vx: 0, vy: 0, vz: 0 };

  it('Wand stoppt: man laeuft nicht in esb-4 hinein', () => {
    const { s } = run(ON_ESB3, { forward: 0, right: -1, yaw: 0 }, 3);
    expect(s.x).toBeGreaterThanOrEqual(10 + RADIUS - 0.2);
    expect(s.y).toBe(320);
  });

  it('schraeg gegen die Wand: gleitet entlang', () => {
    const { s } = run({ ...ON_ESB3, x: 12 }, { forward: 1, right: -1, yaw: 0 }, 1); // ohne Wand landete x bei etwa 7,8
    expect(s.x).toBeGreaterThanOrEqual(10 + RADIUS - 0.2);
    expect(s.z).toBeCloseTo(-WALK_SPEED / Math.SQRT2, 1);
  });

  it('Fallen dicht an einer Fassade bleibt unbehindert', () => {
    // m12 steht bei z -105..-55, 200 m hoch; die Figur faellt 0,5 m davor
    const { seen } = run({ ...START, x: 0, y: 300, z: -54.5 }, STILL, 10);
    const falling = seen.slice(0, seen.findIndex((p) => p.y === START.y));
    expect(falling.length).toBeGreaterThan(100);
    expect(falling.every((p) => p.z === -54.5 && p.x === 0)).toBe(true);
  });

  it('blocked: im Gebaeude ja, auf dem Dach nein', () => {
    expect(blocked(buildings, 0, 0, 350)).toBe(true);
    expect(blocked(buildings, 0, 0, 381)).toBe(false);
    expect(blocked(buildings, 70, 0, 100)).toBe(false);
  });
});

describe('Abstossen', () => {
  it('in der Luft gegen eine Wand: man stoesst sich ab, statt zu kleben', () => {
    // esb-4 reicht bis x = 10; die Figur fliegt in der Luft mit 8 m/s nach -x darauf zu
    const s = update({ x: 10 + RADIUS + 0.01, y: 350, z: 0, vx: -8, vy: 0, vz: 0 }, STILL, DT, buildings, START);
    expect(s.vx).toBe(PUSH_OFF);
    expect(s.x).toBeGreaterThanOrEqual(10 + RADIUS);
  });
});

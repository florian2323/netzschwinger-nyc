// Task 88: Nie in der Luft schweben. Mit ?schweben=b loest sich ein Seil durch ein Haus, wenn man an ihm fast steht.
// Ausserdem: Bots stecken in keinem Schritt in einem Gebaeude (die Strecken-Fluege pruefen das in ihren Tests).
import { describe, it, expect } from 'vitest';
import { update, blocked, PHYSICS_DT as DT, STALL_TIME } from '../src/player/movement.js';
import { createBot } from '../src/game/bot.js';
import { SWING_PUSH, RELEASE_BOOST } from '../src/physics/rope.js';
import { world, goals, start } from './fixtures/route-search.js';
import { polePositions } from '../src/world/poles.js';
import { buildings, towerPoles } from '../src/world/city.js';

const STILL = { forward: 0, right: 0, yaw: 0 };
const HOUSE = [{ id: 'h', x: 0, z: 0, width: 20, depth: 20, height: 100 }];

// Haengt in Ruhe am Seil; Schritt, in dem cut kommt, sonst null
function hang(house, from, anchor, seconds, tune) {
  const rope = { ...anchor, length: Math.hypot(anchor.x - from.x, anchor.y - from.y, anchor.z - from.z) };
  let s = { ...from, vx: 0, vy: 0, vz: 0 };
  for (let i = 1; i * DT <= seconds; i++) {
    s = update(s, STILL, DT, house, from, rope, { swing: SWING_PUSH, ...tune });
    if (s.cut) return i * DT;
  }
  return null;
}

describe('Seil loest sich beim Schweben', () => {
  const from = { x: 14, y: 60, z: 0 };
  const through = { x: -11, y: 90, z: 0 };

  it('Seil durchs Haus: geloest, aber erst nach STALL_TIME', () => {
    const t = hang(HOUSE, from, through, 6, { schweben: 'b' });
    expect(t).toBeGreaterThanOrEqual(STALL_TIME - DT);
    expect(t).toBeLessThan(3);
  });

  it('ohne Schalter bleibt das Seil', () => {
    expect(hang(HOUSE, from, through, 6, {})).toBeNull();
  });

  it('wer frei still haengt, behaelt sein Seil', () => {
    expect(hang(HOUSE, { x: 40, y: 60, z: 0 }, { x: 40, y: 90, z: 0 }, 3, { schweben: 'b' })).toBeNull();
  });
});

// Fester Zufall (mulberry32)
function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SECONDS = 120; // simuliert je Bot
const SEEDS = [1, 2, 3, 4, 5, 6];

it.each([['Standard', {}], ['schweben=b', { schweben: 'b' }]])('Bots stecken nie in einem Gebaeude (%s)', { timeout: 120000 }, (label, set) => {
  const poles = [...polePositions(buildings, world.near), ...towerPoles];
  const inside = [];
  let tries = 0;
  for (const seed of SEEDS) {
    const { bot, step } = createBot({ start, near: world.near, poles, tune: { swing: SWING_PUSH, ...set }, jump: RELEASE_BOOST, goals, rnd: random(seed) });
    for (let t = 0; t < SECONDS; t += DT) {
      step(DT);
      const p = bot.state;
      if (blocked(world.near(p.x, p.z, 10), p.x, p.z, p.y)) inside.push({ seed, t: +t.toFixed(2), x: p.x, y: p.y, z: p.z });
    }
    tries += bot.tries;
  }
  console.log(`${label}: ${tries} Versuche, ${inside.length} Schritte im Quader`);
  expect(inside.slice(0, 5)).toEqual([]);
});

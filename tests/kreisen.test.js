// Task 189: ?luft=b: am Seil im Schwung verschiebt WASD nur zu ROPE_SHIFT_SHARE, sonst wie immer.
import { it, expect } from 'vitest';
import { update, AIR_SHIFT, ROPE_SHIFT_SHARE, ROPE_SHIFT_SPEED, PHYSICS_DT as DT } from '../src/player/movement.js';

const rope = { x: 0, y: 500, z: 0, length: 1000 }; // lang genug: das Seil spannt sich im Test nicht
const side = (speed, tune, withRope = true) => {
  const state = { x: 0, y: 300, z: 0, vx: 0, vy: 0, vz: -speed };
  const next = update(state, { forward: 0, right: 1, yaw: 0 }, DT, [], state, withRope ? rope : null, tune);
  return next.x - state.x - state.vx * DT;
};

it('ohne Schalter verschiebt D mit AIR_SHIFT, auch am Seil im Schwung', () => {
  expect(side(20, {})).toBeCloseTo(AIR_SHIFT * DT, 6);
});

it('?luft=b: am Seil im Schwung nur ROPE_SHIFT_SHARE', () => {
  expect(side(20, { luft: 'b' })).toBeCloseTo(AIR_SHIFT * ROPE_SHIFT_SHARE * DT, 6);
  expect(ROPE_SHIFT_SHARE).toBeLessThanOrEqual(0.25);
});

it('?luft=b: langsam oder ohne Seil bleibt es bei vollem AIR_SHIFT', () => {
  expect(side(ROPE_SHIFT_SPEED - 1, { luft: 'b' })).toBeCloseTo(AIR_SHIFT * DT, 6);
  expect(side(20, { luft: 'b' }, false)).toBeCloseTo(AIR_SHIFT * DT, 6);
});

// In der Gasse bleiben (Florian, Task 43): Schwingt man eine Avenue entlang, lenkt die naechste Blockecke einen nicht quer
// ueber die Strasse. Avenue zwischen x = 0 und 16, Bloecke links und rechts, Querstrassen dazwischen; Anker an der Fassade.
import { describe, it, expect } from 'vitest';
import { update, PHYSICS_DT as DT } from '../src/player/movement.js';
import { SWING_PUSH } from '../src/physics/rope.js';

const STILL = { forward: 0, right: 0, yaw: 0 };
const blocks = [];
for (const z0 of [-56, 56, 152]) for (const [x, w] of [[-20, 40], [36, 40]]) blocks.push({ id: `b${x}_${z0}`, x, z: z0 + 40, width: w, depth: 80, height: 200 });

function swing(x0, y0, anchor, city = blocks) {
  let s = { x: x0, y: y0, z: 0, vx: 0, vy: 0, vz: 25 };
  const rope = { ...anchor, length: Math.hypot(anchor.x - x0, anchor.y - y0, anchor.z) };
  let worst = 0;
  for (let i = 0; i < 2.5 / DT; i++) {
    s = update(s, STILL, DT, city, s, rope, { swing: SWING_PUSH });
    worst = Math.max(worst, Math.abs(s.vx));
  }
  return worst;
}

describe('In der Gasse bleiben', () => {
  it('an Blockecken vorbei: die Haeuser fuegen hoechstens 2 m/s Querbewegung hinzu (Vergleich: derselbe Schwung ohne Haeuser)', () => {
    for (const ax of [-0.6, 16.6]) for (const az of [20, 40, 60]) for (const y0 of [60, 90]) for (const x0 of [3, 4, 8, 12, 13]) {
      const anchor = { x: ax, y: 160, z: az };
      expect(swing(x0, y0, anchor) - swing(x0, y0, anchor, []), `Anker x${ax} z${az}, Start x${x0} y${y0}`).toBeLessThan(2);
    }
  });
});

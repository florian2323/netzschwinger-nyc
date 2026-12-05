// Kein seitlicher Auftrieb an Waenden (Florian, Task 54): Wer mit Seil fast frontal gegen eine Wand fliegt, kommt danach
// nicht hoeher, als sein Tempo beim Eintritt ins Polster traegt. Vorher 18 von 54 Anfluegen mehr als 3 m, bis 19 m.
import { it, expect } from 'vitest';
import { update, PHYSICS_DT as DT } from '../src/player/movement.js';
import { SWING_PUSH } from '../src/physics/rope.js';
const STILL = { forward: 0, right: 0, yaw: 0 };
const wall = [{ id: 'w', x: 0, z: -50, width: 400, depth: 100, height: 300 }];
it.each([undefined, 'b'])('nach frontalem Wandkontakt hoechstens 3 m ueber die erreichbare Hoehe (wand=%s)', { timeout: 30000 }, (wand) => {
  // echter Stopp: fast frontal mit Seil auf die Wand zu, danach Hoehe ueber dem Stopp-Punkt
  let n = 0, over3 = 0, worst = 0;
  for (const deg of [65, 75, 85]) for (const v of [12, 20, 28]) for (const ay of [80, 140]) for (const back of [15, 25, 40]) {
    const a = (deg * Math.PI) / 180;
    const anchor = { x: 0, y: ay, z: 7 };
    const s0 = { x: -Math.cos(a) * back, y: ay - 25, z: 7 + Math.sin(a) * back, vx: Math.cos(a) * v, vy: 0, vz: -Math.sin(a) * v };
    const rope = { ...anchor, length: Math.hypot(s0.x - anchor.x, s0.y - anchor.y, s0.z - anchor.z) };
    const path = [];
    let s = { ...s0 };
    for (let i = 0; i < 6 / DT; i++) { s = update(s, STILL, DT, wall, s0, rope, { swing: SWING_PUSH, wand }); path.push(s); }
    const reach = (p) => p.y + (p.vx * p.vx + p.vy * p.vy + p.vz * p.vz) / (2 * 9.81);
    const k = path.findIndex((p) => p.z < 6.3); // Eintritt in die Polsterzone
    if (k < 0) continue;
    const stopY = reach(path[k]); // so hoch traegt das Tempo beim Eintritt
    const top = Math.max(...path.slice(k).map((p) => p.y));
    n++; const gain = top - stopY; if (gain > 3) over3++; worst = Math.max(worst, gain);
  }
  expect(n).toBeGreaterThan(40);
  expect({ over3, worst: Math.round(worst) }).toEqual({ over3: 0, worst: 0 });
});

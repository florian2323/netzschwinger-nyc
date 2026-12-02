// Kanten lenken statt bremsen (Florian, Task 55): Eine schraege Fassade aus vielen Quadern wirkt wie eine glatte Wand.
// Vorher an einer 45-Grad-Treppe bei 30 Grad Anflug 25 -> 17 m/s.
import { it, expect } from 'vitest';
import { update, PHYSICS_DT as DT } from '../src/player/movement.js';
const STILL = { forward: 0, right: 0, yaw: 0 };
// schraege Fassade als Treppe: Quader 4 x 4 m entlang der Linie z = x (45 Grad), wie ein schraeges Gebaeude aus NYC-Daten
const stairs = [];
for (let i = -15; i < 15; i++) stairs.push({ id: `nyc9-${i + 20}`, x: i * 4 + 2 - 20, z: i * 4 + 2 + 20, width: 40, depth: 4, height: 200 });
it('flach an einer Treppenfassade entlang: Tempo bleibt, Richtung folgt der Fassade', () => {
  for (const deg of [10, 20, 30]) {
    // Flug entlang der Treppenlinie (Richtung (1,1)/sqrt2), um deg zur Fassade hin gedreht
    const a = Math.PI / 4 + (deg * Math.PI) / 180; // um deg zur Fassade hin
    const v = 25;
    let s = { x: -40, y: 100, z: -40 + 14, vx: Math.cos(a) * v, vy: 0, vz: Math.sin(a) * v };
    let minSpeed = v;
    for (let i = 0; i < 3 / DT; i++) { s = update(s, STILL, DT, stairs, s, null, { gravity: 0 }); minSpeed = Math.min(minSpeed, Math.hypot(s.vx, s.vz)); }
    const dir = Math.atan2(s.vz, s.vx) * 180 / Math.PI;
    expect(minSpeed, `Winkel ${deg}`).toBeGreaterThan(0.95 * v);
    expect(Math.abs(dir - 45), `Winkel ${deg}`).toBeLessThan(5);
  }
});

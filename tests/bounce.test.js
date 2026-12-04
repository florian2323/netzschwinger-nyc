// Kein ueberraschendes Abprallen (Task 67): feste Reihe von Anfluegen gegen eine Wand, 0 bis 80 Grad zur Wand, drei Tempi,
// ohne und mit gehaltenem W (in Flugrichtung, also in die Wand), ohne und mit Seil. Ueberraschend: danach mehr als 30 Grad
// von der Wandrichtung des Anflugs weg, oder mehr als 3 m hoeher als derselbe Flug ohne Wand.
// Tabelle fuer docs/ansicht/67-abprallen.md: TABELLE=1 npx vitest run --pool=vmThreads --disableConsoleIntercept tests/bounce.test.js
import { it, expect } from 'vitest';
import { update, PHYSICS_DT as DT } from '../src/player/movement.js';
import { SWING_PUSH } from '../src/physics/rope.js';

const wall = [{ id: 'w', x: 0, z: -50, width: 2000, depth: 100, height: 400 }]; // Wandflaeche bei z = 0
const ANGLES = [0, 10, 20, 30, 40, 50, 60, 70, 80];
const SPEEDS = [12, 20, 28];
const MIN_SPEED = 1; // m/s: langsamer hat die Figur keine erkennbare Richtung

function approach(deg, v, forward, withRope, bounce) {
  const a = (deg * Math.PI) / 180;
  const input = { forward, right: 0, yaw: Math.atan2(-Math.cos(a), Math.sin(a)) };
  const start = { x: 0, y: 200, z: deg ? 8 : 2, vx: Math.cos(a) * v, vy: 0, vz: -Math.sin(a) * v };
  const anchor = { x: deg ? Math.min(start.z / Math.tan(a), 100) : 20, y: 240, z: 0.5 }; // an der Fassade voraus
  const rope = withRope ? { ...anchor, length: Math.hypot(anchor.x - start.x, anchor.y - start.y, anchor.z - start.z) } : null;
  const tune = { bounce, ...(withRope ? { swing: SWING_PUSH } : { gravity: 0 }) };
  let s = start;
  let free = start;
  let turn = 0;
  let top = -Infinity;
  let freeTop = -Infinity;
  for (let i = 0; i < 2 / DT; i++) {
    s = update(s, input, DT, wall, start, rope, tune);
    free = update(free, input, DT, [], start, rope, tune);
    top = Math.max(top, s.y);
    freeTop = Math.max(freeTop, free.y);
    // erst ab der Wandnaehe (Polster), vorher ist es der Anflug selbst
    if (s.z < 1 && Math.hypot(s.vx, s.vz) > MIN_SPEED) turn = Math.max(turn, (Math.atan2(s.vz, s.vx) * 180) / Math.PI);
  }
  return { turn, gain: top - freeTop };
}

function measure(bounce) {
  const rows = [];
  for (const forward of [0, 1]) for (const withRope of [false, true]) for (const v of SPEEDS) for (const deg of ANGLES) {
    rows.push({ forward, withRope, v, deg, ...approach(deg, v, forward, withRope, bounce) });
  }
  return rows;
}
const surprising = (rows) => rows.filter((r) => r.turn > 30 || r.gain > 3);

it('kein Anflug prallt ueberraschend ab', () => {
  const before = measure('a');
  const after = measure();
  if (process.env.TABELLE) {
    const cell = (r) => `${r.turn.toFixed(0)}° / ${(Math.round(r.gain * 10) / 10 || 0).toFixed(1)} m`;
    const lines = after.map((r, i) => `| ${r.forward ? 'W' : '-'} | ${r.withRope ? 'ja' : 'nein'} | ${r.v} | ${r.deg}° | ${cell(before[i])} | ${cell(r)} |`);
    console.log([`ueberraschend vorher ${surprising(before).length}, nachher ${surprising(after).length} von ${after.length}`, ...lines].join('\n'));
  }
  expect(after.length).toBe(108);
  expect(surprising(after)).toEqual([]);
  expect(surprising(before).length).toBeGreaterThan(0); // Gegenprobe: die alte Regel faellt durch
});

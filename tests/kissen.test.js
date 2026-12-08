// ?kissen=b (Task 153): frontal keine Hilfe, streifend kein Tempoverlust.
// Tabelle fuer docs/ansicht/153-kissen.md: TABELLE=1 npx vitest run --disableConsoleIntercept tests/kissen.test.js
import { it, expect } from 'vitest';
import { update, PHYSICS_DT as DT } from '../src/player/movement.js';

const wall = [{ id: 'w', x: 0, z: -50, width: 2000, depth: 100, height: 400 }]; // Wandflaeche bei z = 0, Normale +z
const SPEEDS = [12, 20, 28];

// deg: Winkel zwischen Anflug und Wandnormale (0 = senkrecht auf die Wand), 2 s ohne Schwerkraft und Seil
function approach(deg, v, forward, kissen) {
  const a = (deg * Math.PI) / 180;
  const h = { x: Math.sin(a), z: -Math.cos(a) };
  const input = { forward, right: 0, yaw: Math.atan2(-h.x, -h.z) };
  const start = { x: 0, y: 200, z: 8, vx: h.x * v, vy: 0, vz: h.z * v };
  let s = start;
  let turn = 0;
  for (let i = 0; i < 2 / DT; i++) {
    s = update(s, input, DT, wall, start, null, { gravity: 0, kissen });
    if (Math.hypot(s.vx, s.vz) <= 0.5) continue; // praktisch Stillstand: keine Richtung
    const cos = (s.vx * h.x + s.vz * h.z) / Math.hypot(s.vx, s.vz);
    turn = Math.max(turn, (Math.acos(Math.min(1, cos)) * 180) / Math.PI);
  }
  return { side: Math.abs(s.vx), along: s.vx / v, turn };
}

const cases = (angles) => angles.flatMap((deg) => SPEEDS.flatMap((v) => [0, 1].map((forward) => ({ deg, v, forward }))));

it('frontal: keine neue Richtung und kein Schwung zur Seite', () => {
  for (const { deg, v, forward } of cases([0, 5, 10, 15, 20])) {
    const r = approach(deg, v, forward, 'b');
    expect(r.side, `${deg} Grad, ${v} m/s`).toBeLessThanOrEqual(0.5);
    expect(r.turn, `${deg} Grad, ${v} m/s`).toBeLessThanOrEqual(5);
  }
});

it('streifend: mindestens 95 % des Tempos entlang der Wand', () => {
  for (const { deg, v, forward } of cases([70, 75, 80, 85])) {
    expect(approach(deg, v, forward, 'b').along, `${deg} Grad, ${v} m/s`).toBeGreaterThanOrEqual(0.95);
  }
});

it.runIf(process.env.TABELLE)('Tabelle vorher/nachher', () => {
  const cell = (r) => `${r.side.toFixed(1)} m/s / ${(r.along * 100).toFixed(0)} % / ${r.turn.toFixed(0)}°`;
  for (const deg of [0, 10, 20, 30, 45, 60, 70, 80]) console.log(`| ${deg}° | ${cell(approach(deg, 20, 0))} | ${cell(approach(deg, 20, 0, 'b'))} |`);
});

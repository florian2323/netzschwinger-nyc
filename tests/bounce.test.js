// Kein ueberraschendes Abprallen (Task 67): feste Reihe von Anfluegen gegen eine Wand, 0 bis 80 Grad zur Wand, drei Tempi,
// ohne und mit gehaltenem W (in Flugrichtung, also in die Wand), ohne und mit Seil. Ueberraschend: danach mehr als 30 Grad
// von der Wandrichtung des Anflugs weg, oder mehr als 3 m hoeher als derselbe Flug ohne Wand.
// Tabelle fuer docs/ansicht/67-abprallen.md: TABELLE=1 npx vitest run --pool=vmThreads --disableConsoleIntercept tests/bounce.test.js
import { it, expect } from 'vitest';
import { update, blocked, PHYSICS_DT as DT } from '../src/player/movement.js';
import { buildings } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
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
  const fixed = measure('d');
  if (process.env.TABELLE) {
    const cell = (r) => `${r.turn.toFixed(0)}° / ${(Math.round(r.gain * 10) / 10 || 0).toFixed(1)} m`;
    const lines = after.map((r, i) => `| ${r.forward ? 'W' : '-'} | ${r.withRope ? 'ja' : 'nein'} | ${r.v} | ${r.deg}° | ${cell(before[i])} | ${cell(r)} |`);
    console.log(`?abprall=d: ueberraschend ${surprising(fixed).length}, groesster Winkel ${Math.max(...fixed.map((r) => r.turn)).toFixed(0)}`);
    console.log([`ueberraschend vorher ${surprising(before).length}, nachher ${surprising(after).length} von ${after.length}`, ...lines].join('\n'));
  }
  expect(after.length).toBe(108);
  expect(surprising(after)).toEqual([]);
  expect(surprising(fixed)).toEqual([]); // ?abprall=d (Task 90)
  expect(surprising(before).length).toBeGreaterThan(0); // Gegenprobe: die alte Regel faellt durch
});

// Hausecke und echte Gebaeude (Task 80): gleiche Anfluege (16 m vor dem Zielpunkt p, bei 0 Grad 2 m neben der Wand) und
// gleiche Grenze. Wand: Zielpunkt p, Richtung d entlang der Wand, Normale n nach aussen.
const unit = (x, z) => ({ x: x / Math.hypot(x, z), z: z / Math.hypot(x, z) });
const Y = 25;

function hitWall(near, { p, d, n, half = Infinity }, deg, v, forward, withRope, bounce) {
  const a = (deg * Math.PI) / 180;
  const h = { x: d.x * Math.cos(a) - n.x * Math.sin(a), z: d.z * Math.cos(a) - n.z * Math.sin(a) };
  const back = deg ? 16 : 10;
  const side = deg ? 0 : 2;
  const start = { x: p.x - h.x * back + n.x * side, y: Y, z: p.z - h.z * back + n.z * side, vx: h.x * v, vy: 0, vz: h.z * v };
  expect(blocked(near(start.x, start.z, 5), start.x, start.z, start.y)).toBe(false);
  const input = { forward, right: 0, yaw: Math.atan2(-h.x, -h.z) };
  const anchor = { x: p.x + d.x * 20 + n.x * 0.5, y: Y + 40, z: p.z + d.z * 20 + n.z * 0.5 };
  const rope = withRope ? { ...anchor, length: Math.hypot(anchor.x - start.x, anchor.y - start.y, anchor.z - start.z) } : null;
  const tune = { bounce, ...(withRope ? { swing: SWING_PUSH } : { gravity: 0 }) };
  let s = start;
  let free = start;
  let turn = 0;
  let top = -Infinity;
  let freeTop = -Infinity;
  let touched = false;
  let stopped = false;
  for (let i = 0; i < 2 / DT; i++) {
    s = update(s, input, DT, near(s.x, s.z, 80), start, rope, tune);
    free = update(free, input, DT, [], start, rope, tune);
    if (Math.abs((s.x - p.x) * d.x + (s.z - p.z) * d.z) > half && i * DT * v > back) break; // hinter dem Fassadenende
    touched ||= s.cushionHit !== undefined;
    // Nach einem Halt an der Wand zieht das wieder gespannte Seil zurueck: das ist Pendeln, kein Abprallen
    stopped ||= touched && Math.hypot(s.vx, s.vz) < MIN_SPEED;
    if (rope && stopped && Math.hypot(s.x - rope.x, s.y - rope.y, s.z - rope.z) >= rope.length - 0.05) break;
    top = Math.max(top, s.y);
    freeTop = Math.max(freeTop, free.y);
    const out = s.vx * n.x + s.vz * n.z;
    const along = s.vx * d.x + s.vz * d.z;
    if ((s.x - p.x) * n.x + (s.z - p.z) * n.z < 1 && Math.hypot(s.vx, s.vz) > MIN_SPEED) turn = Math.max(turn, (Math.atan2(out, along) * 180) / Math.PI);
  }
  return { turn, gain: top - freeTop, touched };
}

function series(near, wallFor, bounce) {
  const rows = [];
  for (const forward of [0, 1]) for (const withRope of [false, true]) for (const v of SPEEDS) for (const deg of ANGLES) {
    rows.push({ forward, withRope, v, deg, ...hitWall(near, wallFor(deg), deg, v, forward, withRope, bounce) });
  }
  return rows;
}

// Haus von x = 0..100, z = -100..0: Ecke bei (0, 0). Bis 45 Grad ist die Front (z = 0) die naehere Wandrichtung, darueber die
// Seite (x = 0). shift: so weit zielt der Anflug quer neben die Ecke
const cornerHouse = createGrid([{ id: 'c', x: 50, z: -50, width: 100, depth: 100, height: 400 }]);
const corner = (shift) => (deg) => {
  const a = (deg * Math.PI) / 180;
  const p = { x: Math.sin(a) * shift, z: Math.cos(a) * shift };
  return deg <= 45 ? { p, d: { x: 1, z: 0 }, n: { x: 0, z: 1 } } : { p, d: { x: 0, z: -1 }, n: { x: -1, z: 0 } };
};

// Echte Fassaden, aus den Stadtdaten ausgemessen (Gerade durch die ersten Treffer, Abweichung unter 1 m). slope: Neigung
// gegen das Strassenraster; half: halbe gemessene Laenge, dahinter zaehlt nichts mehr (Nachbarhaeuser). Die ersten beiden sind schraeg (Treppen aus vielen Quadern)
const along = (axis, sign, x, z, half, slope = 0) => () => ({
  p: { x, z },
  half,
  d: axis === 'z' ? unit(1, slope) : unit(slope, 1),
  n: axis === 'z' ? unit(-slope * sign, sign) : unit(sign, -slope * sign),
});
const REAL = {
  'schraeg nyc1082273': along('z', 1, -177, 254.2, 29, -0.218),
  'schraeg nyc1087980': along('z', -1, -812.5, -1156, 15, 0.254),
  'gerade nyc1083631': along('z', -1, 5, 48, 24),
  'gerade nyc1017097': along('x', -1, 96, -91, 24),
  'gerade nyc1015859': along('z', -1, -182, -31, 23),
};

it('Hausecke und echte Gebaeude: kein Anflug prallt ueberraschend ab', { timeout: 420000 }, () => {
  const city = createGrid(buildings);
  const scenes = [
    ...[-1.5, 0, 1.5].map((shift) => [`Ecke ${shift} m`, cornerHouse, corner(shift)]),
    ...Object.entries(REAL).map(([name, wallFor]) => [name, city, wallFor]),
  ];
  const lines = [];
  const bad = [];
  let failedBefore = 0;
  for (const [name, near, wallFor] of scenes) {
    const first = series(near, wallFor, 'a');
    const before = series(near, wallFor, 'b'); // Stand vor Task 80
    const after = series(near, wallFor);
    const fixed = series(near, wallFor, 'd'); // ?abprall=d (Task 90)
    const worst = (rows, key) => (Math.max(...rows.map((r) => r[key])) || 0).toFixed(key === 'turn' ? 0 : 1);
    lines.push(`| ${name} | ${after.filter((r) => r.touched).length} | ${surprising(first).length} | ${surprising(before).length} | ${surprising(after).length} | ${worst(before, 'turn')}° / ${worst(before, 'gain')} m | ${worst(after, 'turn')}° / ${worst(after, 'gain')} m |`);
    failedBefore += surprising(before).length;
    bad.push(...surprising(after).map((r) => ({ name, ...r })));
    bad.push(...surprising(fixed).map((r) => ({ name, bounce: 'd', ...r })));
    if (process.env.TABELLE) console.log(`?abprall=d | ${name} | ${fixed.filter((r) => r.touched).length} | ${surprising(fixed).length} | ${worst(fixed, 'turn')}° / ${worst(fixed, 'gain')} m |`);
    expect(after.filter((r) => r.touched).length).toBeGreaterThan(after.length / 2); // Gegenprobe: die Wand wird wirklich getroffen
  }
  if (process.env.TABELLE) console.log(lines.join('\n'));
  expect(bad).toEqual([]);
  expect(failedBefore).toBeGreaterThan(0); // Gegenprobe: die Regel aus Task 67 faellt hier durch
});

// ?kissen=b (Task 154): versetzte Hauskanten mitten im Block halten nicht an. Echte Fassaden aus den NYC-Daten.
// Tabelle fuer docs/ansicht/154-versatz.md: TABELLE=1 npx vitest run --disableConsoleIntercept tests/versatz.test.js
import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
import { update, blocked, PHYSICS_DT as DT } from '../src/player/movement.js';
import { createGrid } from '../src/world/grid.js';

const near = createGrid(JSON.parse(readFileSync('data/nyc/buildings.json', 'utf8')));

// Fassade laeuft entlang x: face = z der zurueckgesetzten Wand, side = Richtung zur Strasse, edge = x der Stufe,
// dir = Flugrichtung, d = Versatz in m
const STEPS = [
  { name: 'nyc1009205', edge: 325, face: 1693, side: 1, dir: -1, d: 1 },
  { name: 'nyc1016020', edge: -170, face: -376, side: 1, dir: 1, d: 2 },
  { name: 'nyc1080148', edge: -154, face: 1633, side: -1, dir: 1, d: 3 },
  { name: 'nyc1088658', edge: -23, face: 1325, side: 1, dir: -1, d: 3 },
];
const RUN = 20; // m vor der Stufe beginnt der Flug

// deg: Winkel zur Wand hin; off: Abstand zur zurueckgesetzten Wand, auf den man an der Stufe zielt. Ohne Schwerkraft.
function fly(c, deg, off, v, kissen) {
  const a = (deg * Math.PI) / 180;
  const start = { x: c.edge - c.dir * RUN, y: 25, z: c.face + c.side * (off + RUN * Math.tan(a)), vx: c.dir * v * Math.cos(a), vy: 0, vz: -c.side * v * Math.sin(a) };
  if (blocked(near(start.x, start.z, 10), start.x, start.z, start.y)) return null;
  let s = start;
  let slow = 1;
  for (let t = 0; t < 40 / v; t += DT) {
    s = update(s, { forward: 0, right: 0, yaw: 0 }, DT, near(s.x, s.z, 10), start, null, { gravity: 0, kissen });
    slow = Math.min(slow, Math.hypot(s.vx, s.vz) / v);
  }
  return { slow, past: c.dir * (s.x - c.edge) };
}

const flights = (c) => [0, 5, 10, 20].flatMap((deg) => [0.4, 0.8, 1.3, 2, 2.8].filter((off) => off <= c.d)
  .flatMap((off) => [12, 20, 28].map((v) => ({ deg, off, v }))));

it.each(STEPS)('$name, Versatz $d m: streifend vorbei mit mindestens 90 % Tempo', (c) => {
  let flown = 0;
  for (const { deg, off, v } of flights(c)) {
    const r = fly(c, deg, off, v, 'b');
    if (!r) continue;
    flown++;
    const where = `${deg} Grad, ${off} m, ${v} m/s`;
    expect(r.slow, where).toBeGreaterThanOrEqual(0.9);
    expect(r.past, where).toBeGreaterThan(5);
  }
  expect(flown).toBeGreaterThanOrEqual(6);
});

it('ohne zurueckgesetzte Wand davor (Kreuzung) wird eine 2,5 m tiefe Ecke nicht umflogen', () => {
  const house = [{ id: 'h', x: 20, z: -10, width: 40, depth: 20, height: 100 }]; // Ecke bei x = 0, z = 0
  const start = { x: -20, y: 50, z: -2.5, vx: 20, vy: 0, vz: 0 };
  let s = start;
  for (let i = 0; i < 2 / DT; i++) s = update(s, { forward: 0, right: 0, yaw: 0 }, DT, house, start, null, { gravity: 0, kissen: 'b' });
  expect(s.x).toBeLessThan(0);
});

it.runIf(process.env.TABELLE)('Tabelle', () => {
  for (const c of STEPS) {
    const r = flights(c).map((f) => fly(c, f.deg, f.off, f.v, 'b')).filter(Boolean);
    const old = flights(c).map((f) => fly(c, f.deg, f.off, f.v, process.env.TABELLE === 'ohne' ? undefined : 'b')).filter(Boolean);
    const cell = (list) => `${list.filter((x) => x.slow < 0.05).length} von ${list.length} / ${(Math.min(...list.map((x) => x.slow)) * 100).toFixed(0)} %`;
    console.log(`| ${c.name} | ${c.edge}, ${c.face} | ${c.d} m | ${cell(old)} | ${cell(r)} |`);
  }
});

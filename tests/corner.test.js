// Achteck-Polster an Ecken (?ecke=b, Task 87): knapp gestreifte Ecken werden bei gleicher Richtung seitlich passiert.
import { it, expect } from 'vitest';
import { update, blocked, RADIUS, CORNER_CUT, PHYSICS_DT as DT } from '../src/player/movement.js';
import { createGrid } from '../src/world/grid.js';

const STILL = { forward: 0, right: 0, yaw: 0 };

// Flug ueber 50 m ohne Schwerkraft; near mit 10 m wie im Spiel. turn: groesste Richtungsaenderung (Grad), slow: kleinstes Tempo
function glide(houses, start, ecke = 'b') {
  const near = createGrid(houses);
  const v = Math.hypot(start.vx, start.vz);
  const heading = Math.atan2(start.vz, start.vx);
  let s = start;
  let turn = 0;
  let slow = v;
  let inside = false;
  for (let t = 0; t < 50 / v; t += DT) {
    s = update(s, STILL, DT, near(s.x, s.z, 10), start, null, { gravity: 0, ecke });
    const now = Math.hypot(s.vx, s.vz);
    slow = Math.min(slow, now);
    if (now > 1) turn = Math.max(turn, (Math.abs(Math.atan2(Math.sin(Math.atan2(s.vz, s.vx) - heading), Math.cos(Math.atan2(s.vz, s.vx) - heading))) * 180) / Math.PI);
    inside ||= blocked(near(s.x, s.z, 10), s.x, s.z, s.y);
  }
  return { s, turn, slow: slow / v, inside };
}

// Block mit Suedostecke bei (0, 0), Flug nach Norden (-z); offset: Mitte der Figur so weit westlich der Hausflucht
const block = [{ id: 'c', x: -50, z: -50, width: 100, depth: 100, height: 400 }];
const north = (offset, v) => ({ x: -offset, y: 300, z: 25, vx: 0, vy: 0, vz: -v });

it('Versatz 0 bis 1,5 m: an der Ecke vorbei, gleiche Richtung, kein Tempoverlust', () => {
  for (const v of [15, 25, 35]) for (let offset = 0; offset <= CORNER_CUT; offset += 0.25) {
    const r = glide(block, north(offset, v));
    const label = `${offset} m, ${v} m/s`;
    expect(r.turn, label).toBeLessThanOrEqual(2);
    expect(r.slow, label).toBeGreaterThanOrEqual(0.95);
    expect(r.inside, label).toBe(false);
    expect(r.s.z, label).toBeLessThan(-20); // wirklich vorbei
    expect(r.s.x, label).toBeGreaterThan(RADIUS); // neben der Hausflucht
    expect(r.s.x, label).toBeLessThan(RADIUS + 0.1); // nicht weiter als noetig
  }
});

it('Versatz 3 m: trifft die Wand; ohne Schalter bleibt auch der kleine Versatz haengen', () => {
  for (const r of [glide(block, north(3, 25)), glide(block, north(0.25, 25), null)]) {
    expect(r.slow).toBeLessThan(0.5);
    expect(r.s.z).toBeGreaterThan(0);
  }
});

it('schraeger Anflug streift die Ecke: Richtung und Tempo bleiben', () => {
  for (const deg of [20, 45, 70]) {
    const a = (deg * Math.PI) / 180;
    const ux = -Math.sin(a); // nach Nordwesten
    const uz = -Math.cos(a);
    // Bei Kurs Nordwest streift man die Nordostecke: Bahn 1 m quer in den vergroesserten Grundriss hinein (nach Suedwesten)
    const p = { x: RADIUS + uz * 1, z: -100 - RADIUS - ux * 1 };
    const r = glide(block, { x: p.x - ux * 20, y: 300, z: p.z - uz * 20, vx: ux * 25, vy: 0, vz: uz * 25 });
    expect(r.turn, `${deg} Grad`).toBeLessThanOrEqual(2);
    expect(r.slow, `${deg} Grad`).toBeGreaterThanOrEqual(0.95);
    expect(r.inside, `${deg} Grad`).toBe(false);
  }
});

it('Treppenfassade: es zaehlt die Ecke des ganzen Hauses, nicht jede Stufe', () => {
  // Stufen springen je 4 m Richtung Norden 1 m weiter nach Osten vor; die aeusserste Ecke liegt bei x = 3
  const stairs = Array.from({ length: 4 }, (_, i) => ({ id: `s-${i + 1}`, x: -20 + i / 2, z: -2 - i * 4, width: 40 + i, depth: 4, height: 400 }));
  const clip = glide(stairs, north(-2, 25)); // 1 m hinter der aeussersten Ecke, an den ersten Stufen frei
  expect(clip.turn).toBeLessThanOrEqual(2);
  expect(clip.slow).toBeGreaterThanOrEqual(0.95);
  expect(clip.inside).toBe(false);
  const deep = glide(stairs, north(0, 25)); // 3 m hinter der aeussersten Ecke: kein Vorbeischieben, obwohl die erste Stufe nur knapp ist
  expect(deep.s.x).toBeLessThan(3);
});

it('Nachbarhaus neben der Ecke: nicht hineinschieben', () => {
  const pair = [...block, { id: 'n', x: 10.5, z: -50, width: 20, depth: 100, height: 400 }]; // 0,5 m Gasse, zu schmal
  const r = glide(pair, north(0.25, 25));
  expect(r.inside).toBe(false);
  expect(r.s.x).toBeLessThan(0.5);
});

// Kreuzungen (Task 68): Testflug ueber die 5th Avenue in der echten Stadt (tests/fixtures/cross-flight.js). Geradeaus
// (nur W, Seil automatisch) ueber 5 Querstrassen hoechstens 10 Grad Abweichung; mit gehaltenem D 90 Grad innerhalb von
// zwei Bloecken (160 m Weg). Werte fuer docs/ansicht/68-kreuzungen.md: TABELLE=1 und --disableConsoleIntercept.
import { describe, it, expect } from 'vitest';
import { buildings, towerPoles } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { polePositions } from '../src/world/poles.js';
import { align, turn, ALIGN_MIN_SPEED, TURN_RATE } from '../src/physics/rope.js';
import { fly, AVENUE_X } from './fixtures/cross-flight.js';

const BLOCK = 80; // m von Querstrasse zu Querstrasse
const STARTS = [500, 300, 100, -100, -300].flatMap((z) => [60, 80].map((y) => ({ x: AVENUE_X, y, z })));
const heading = (p) => (Math.atan2(p.vx, -p.vz) * 180) / Math.PI; // 0 = Norden, positiv = Osten

describe('Seil an Kreuzungen', () => {
  const near = createGrid(buildings);
  const world = { near, poles: [...polePositions(buildings, near), ...towerPoles] };

  const straight = (start, kreuzung) => {
    const track = fly(world, { start, kreuzung, plan: () => ({ look: 0, side: 0 }), done: (s) => s.z < start.z - 5 * BLOCK - 20 });
    return { far: start.z - track.at(-1).z, dev: Math.max(...track.map((p) => Math.abs(heading(p)))) };
  };
  // Nach einem Block geradeaus D halten, bis die Flugrichtung 90 Grad gedreht ist; Blick folgt der Flugrichtung
  const corner = (start, kreuzung) => {
    let from = null; // Weg bis hierher, als D gedrueckt wurde
    let way = 0;
    let last = start;
    let result = null;
    fly(world, {
      start,
      kreuzung,
      seconds: 20,
      plan: (s) => ({ look: (heading(s) * Math.PI) / 180, side: start.z - s.z > BLOCK || from !== null ? 1 : 0 }),
      done: (s) => {
        way += Math.hypot(s.x - last.x, s.z - last.z);
        last = s;
        if (from === null && start.z - s.z > BLOCK) from = way;
        if (from !== null && heading(s) >= 90) result = way - from;
        return result !== null;
      },
    });
    return result; // m Weg fuer die 90 Grad, null = nicht geschafft
  };

  it('geradeaus ueber 5 Querstrassen hoechstens 10 Grad, mit D 90 Grad in zwei Bloecken', { timeout: 120000 }, () => {
    const rows = STARTS.map((start) => ({ start, before: straight(start, 'a'), after: straight(start), turnBefore: corner(start, 'a'), turnAfter: corner(start) }));
    if (process.env.TABELLE) {
      const s = (r) => `${r.far.toFixed(0)} m / ${r.dev.toFixed(0)}°`;
      const t = (m) => (m === null ? 'nicht' : `${m.toFixed(0)} m`);
      console.log(rows.map((r) => `| ${r.start.z} | ${r.start.y} | ${s(r.before)} | ${s(r.after)} | ${t(r.turnBefore)} | ${t(r.turnAfter)} |`).join('\n'));
    }
    for (const { start, before, after, turnAfter } of rows) {
      expect(after.far, `z ${start.z} y ${start.y}`).toBeGreaterThanOrEqual(5 * BLOCK);
      expect(after.dev, `z ${start.z} y ${start.y}`).toBeLessThanOrEqual(10);
      expect(turnAfter, `Kurve ab z ${start.z} y ${start.y}`).not.toBeNull();
      expect(turnAfter).toBeLessThanOrEqual(2 * BLOCK);
      expect(before.dev).toBeGreaterThan(10); // Gegenprobe: ohne Ausrichten faellt der Flug durch
    }
  });

  const state = { x: 0, y: 50, z: 0, vx: 0, vy: 0, vz: -20 };
  const pole = { x: 7, y: 90, z: -40 };

  it('wer daneben zielt, zur Seite haengt oder steht, behaelt seinen Drehpunkt', () => {
    expect(align(state, pole, { x: 0, z: -1 }).x).toBeCloseTo(0);
    expect(align(state, pole, { x: 1, z: -1 })).toBe(pole); // Blick 45 Grad daneben
    const side = { x: 50, y: 90, z: -20 };
    expect(align(state, side, { x: 0, z: -1 })).toBe(side);
    expect(align({ ...state, vz: -(ALIGN_MIN_SPEED - 1) }, pole, { x: 0, z: -1 })).toBe(pole);
  });

  it('Abbiegen aendert weder Tempo noch Seillaenge', () => {
    const rope = { ...pole, length: Math.hypot(7, 40, 40) };
    const r = turn(state, rope, 1, Math.PI / 2 / TURN_RATE);
    expect(r.state.vx).toBeCloseTo(20); // von Norden nach Osten
    expect(r.state.vz).toBeCloseTo(0);
    expect(Math.hypot(r.rope.x, r.rope.y - 50, r.rope.z)).toBeCloseTo(rope.length);
    expect(turn(state, rope, 0, 1).rope).toBe(rope);
    expect(turn(state, null, 1, 1).state).toBe(state);
  });
});

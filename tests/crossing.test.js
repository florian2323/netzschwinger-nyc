// Kreuzungen (Task 68): Testflug ueber die 5th Avenue in der echten Stadt (tests/fixtures/cross-flight.js). Geradeaus
// (nur W, Seil automatisch) ueber 5 Querstrassen hoechstens 10 Grad Abweichung; mit gehaltenem D 90 Grad innerhalb von
// zwei Bloecken (160 m Weg). Werte fuer docs/ansicht/68-kreuzungen.md: TABELLE=1 und --disableConsoleIntercept.
import { describe, it, expect } from 'vitest';
import { buildings, towerPoles } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { polePositions } from '../src/world/poles.js';
import { G } from '../src/physics/gravity.js';
import { align, turn, ALIGN_MIN_SPEED, TURN_RATE } from '../src/physics/rope.js';
import { update } from '../src/player/movement.js';
import { fly, AVENUE_X } from './fixtures/cross-flight.js';

const BLOCK = 80; // m von Querstrasse zu Querstrasse
const STARTS = [500, 300, 100, -100, -300].flatMap((z) => [60, 80].map((y) => ({ x: AVENUE_X, y, z })));
const heading = (p) => (Math.atan2(p.vx, -p.vz) * 180) / Math.PI; // 0 = Norden, positiv = Osten

// Weitere Strecken (Task 81). dir: Fahrtrichtung (rad von Norden), len: Weg ueber mindestens 5 Querstrassen (auf der
// 42nd Street liegen die Avenues weit auseinander), at(a): Punkt a Meter weiter auf der Strassenmitte, offs: Startstellen.
// wide: Starts "a/Hoehe", deren Kurve laenger als 160 m ist, weil sie auf ein Haus zeigt und das Polster bremst.
const BROADWAY = Math.atan(-0.32); // rad, leicht nach Westen
const ROUTES = [
  { name: 'Park Avenue', dir: 0, len: 400, at: (a) => ({ x: 392, z: 500 - a }), offs: [0, 100, 200, 300, 400],
    wide: ['300/60'] },
  { name: '42nd Street Ost', dir: Math.PI / 2, len: 920, at: (a) => ({ x: -540 + a, z: -686 }), offs: [0, 20, 40, 60, 80],
    wide: ['40/60'] },
  { name: '42nd Street West', dir: -Math.PI / 2, len: 920, at: (a) => ({ x: 420 - a, z: -686 }), offs: [0, 20, 40, 60, 80],
    wide: ['60/60'] },
  { name: 'Broadway', dir: BROADWAY, len: 400, at: (a) => ({ x: -236 + Math.sin(BROADWAY) * a, z: -Math.cos(BROADWAY) * a }),
    offs: [-100, -50, 0, 50, 100], wide: [] },
];

describe('Seil an Kreuzungen auf weiteren Strassen', () => {
  const near = createGrid(buildings);
  const world = { near, poles: [...polePositions(buildings, near), ...towerPoles] };
  // Steht auf den naechsten 80 m in Flugrichtung ein Haus in Flughoehe?
  const facade = (s) => {
    const h = Math.atan2(s.vx, -s.vz);
    for (let d = 0; d <= 80; d += 2) {
      const x = s.x + Math.sin(h) * d;
      const z = s.z - Math.cos(h) * d;
      if (near(x, z, 5).some((b) => Math.abs(b.x - x) < b.width / 2 && Math.abs(b.z - z) < b.depth / 2
        && (b.base ?? 0) < s.y && (b.base ?? 0) + b.height > s.y)) return d;
    }
    return null;
  };

  it.each(ROUTES)('$name: geradeaus und 90 Grad', { timeout: 120000 }, ({ name, dir, len, at, offs, wide }) => {
    for (const off of offs) {
      for (const y of [60, 80]) {
        const start = { ...at(off), y, dir };
        const id = `${off}/${y}`;
        const along = (p) => (p.x - start.x) * Math.sin(dir) - (p.z - start.z) * Math.cos(dir);
        const rel = (p) => {
          const d = Math.atan2(p.vx, -p.vz) - dir;
          return (Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI;
        };

        const track = fly(world, { start, seconds: 80, plan: () => ({ look: dir, side: 0 }), done: (s) => along(s) > len + 20 });
        const far = along(track.at(-1));
        const dev = Math.max(...track.map((p) => Math.abs(rel(p))));

        let from = null;
        let way = 0;
        let last = start;
        let turned = null;
        let end = null;
        fly(world, {
          start,
          seconds: 30,
          plan: (s) => ({ look: Math.atan2(s.vx, -s.vz), side: along(s) > BLOCK || from !== null ? 1 : 0 }),
          done: (s) => {
            way += Math.hypot(s.x - last.x, s.z - last.z);
            last = s;
            if (from === null && along(s) > BLOCK) from = way;
            if (from !== null && rel(s) >= 90) { turned = way - from; end = s; }
            return end !== null;
          },
        });

        if (process.env.TABELLE) {
          const wall = end && facade(end);
          console.log(`| ${name} | ${id} | ${far.toFixed(0)} m / ${dev.toFixed(0)}° | ${turned === null ? 'nicht' : `${turned.toFixed(0)} m`} | ${!end ? '-' : wall === null ? 'frei' : `Haus in ${wall} m`} |`);
        }
        expect(dev, `${name} ${id}`).toBeLessThanOrEqual(10);
        expect(far, `${name} ${id}`).toBeGreaterThanOrEqual(len);
        if (!wide.includes(id)) {
          expect(turned, `Kurve ${name} ${id}`).not.toBeNull();
          expect(turned, `Kurve ${name} ${id}`).toBeLessThanOrEqual(2 * BLOCK);
        }
      }
    }
  });
});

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

  it('eine am Seil angefangene Kurve dreht ohne Seil weiter, solange die Taste bleibt (Task 83)', () => {
    const rope = { ...pole, length: Math.hypot(7, 40, 40) };
    const dt = Math.PI / 4 / TURN_RATE; // 45 Grad
    const begun = turn(state, rope, 1, dt).state;
    expect(turn(begun, null, 1, dt).state.vx).toBeCloseTo(20); // weitere 45 Grad: nach Osten
    expect(turn(begun, null, 1, dt, false).state.vx).toBeCloseTo(begun.vx); // ?kurve=a
    const let_go = turn(begun, null, 0, dt).state;
    expect(turn(let_go, null, 1, dt).state.vx).toBeCloseTo(begun.vx); // losgelassen: Kurve vorbei
    expect(turn(begun, null, -1, dt).state.vx).toBeCloseTo(begun.vx); // andere Taste
    // update() reicht die angefangene Kurve in der Luft weiter
    expect(update(begun, { forward: 0, right: 1, yaw: 0 }, 1 / 120, [], state).turning).toBe(1);
  });

  it('ein zu langes Seil faengt ueber der Strasse ab, ohne Tempo zuzugeben (Task 84)', () => {
    const rope = { x: 0, y: 100, z: -200, length: Math.hypot(88, 200) };
    const start = { x: 0, y: 0, z: 0 };
    const lowest = (tune) => {
      let s = { x: 0, y: 12, z: 0, vx: 0, vy: -30, vz: -20 };
      let min = s.y;
      for (let i = 0; i < 120 && !s.restarted; i++) {
        s = update(s, { forward: 0, right: 0, yaw: 0 }, 1 / 120, [], start, rope, tune);
        min = Math.min(min, s.restarted ? 0 : s.y);
        if (!s.restarted) expect(s.y + (s.vx ** 2 + s.vy ** 2 + s.vz ** 2) / (2 * G)).toBeLessThanOrEqual(12 + (30 ** 2 + 20 ** 2) / (2 * G) + 0.5);
      }
      return min;
    };
    expect(lowest({})).toBeGreaterThan(4);
    expect(lowest({ catch: false })).toBe(0); // ?boden=a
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

// Seil um Hauskanten (Task 91)
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { wrap, crosses } from '../src/physics/wrap.js';
import { createGrid } from '../src/world/grid.js';
import { update, PHYSICS_DT as DT } from '../src/player/movement.js';

const house = { id: 'h', x: 10, z: 10, width: 20, depth: 20, height: 200 }; // x und z von 0 bis 20
const anchor = { x: -6, y: 100, z: 10 }; // 6 m vor der Westwand
const knots = (rope) => (rope.parent ? 1 + knots(rope.parent) : 0);
const total = (rope) => rope.length + (rope.parent ? rope.span + total(rope.parent) - rope.parent.length : 0);
const ropeTo = (p) => ({ ...anchor, length: Math.hypot(p.x - anchor.x, p.y - anchor.y, p.z - anchor.z) });

// Kein Seilstueck laeuft durch einen Quader
function expectFree(buildings, rope, figure) {
  for (let end = figure, r = rope; r; end = r, r = r.parent) {
    for (const b of buildings) expect(crosses(r, end, b)).toBe(false);
  }
}

// Figur auf geradem Weg von a nach b fuehren, in kleinen Schritten
function move(near, rope, a, b, check = () => {}) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 0.2);
  let prev = a;
  for (let i = 1; i <= n; i++) {
    const next = { x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n, z: a.z + ((b.z - a.z) * i) / n };
    rope = wrap(near, prev, next, rope);
    check(rope, next);
    prev = next;
  }
  return rope;
}

describe('Seil um Hauskanten', () => {
  const near = createGrid([house]);
  const a = { x: -10, y: 70, z: 35 };
  const b = { x: 25, y: 70, z: 35 };

  it('legt sich um die Ecke und verkuerzt den Radius; zurueck loest sich der Knick', () => {
    const start = ropeTo(b);
    const wrapped = move(near, start, a, b, (r, p) => expectFree([house], r, p));
    expect(knots(wrapped)).toBe(1);
    expect(wrapped.x).toBeCloseTo(-0.1);
    expect(wrapped.z).toBeCloseTo(20.1);
    expect(wrapped.length).toBeLessThan(start.length - 5);
    expect(total(wrapped)).toBeCloseTo(start.length);
    const back = move(near, wrapped, b, a, (r, p) => expectFree([house], r, p));
    expect(knots(back)).toBe(0);
    expect(back).toMatchObject({ ...anchor });
    expect(back.length).toBeCloseTo(start.length);
  });

  it('zwei Ecken nacheinander, rueckwaerts wieder beide los', () => {
    const c = { x: 35, y: 70, z: 8 };
    let rope = move(near, ropeTo(b), a, b);
    rope = move(near, rope, b, c, (r, p) => expectFree([house], r, p));
    expect(knots(rope)).toBe(2);
    rope = move(near, rope, c, b);
    rope = move(near, rope, b, a);
    expect(knots(rope)).toBe(0);
  });

  it('Treppenfassade: hoechstens ein Knick', () => {
    // schraege Suedwand aus 10 Stufen von je 2 m
    const stairs = Array.from({ length: 10 }, (_, i) => ({ id: `s-${i + 1}`, x: 1 + 2 * i, z: (20 - i) / 2, width: 2, depth: 20 - i, height: 200 }));
    let most = 0;
    const rope = move(createGrid(stairs), ropeTo(b), a, b, (r, p) => {
      most = Math.max(most, knots(r));
      expectFree(stairs, r, p);
    });
    expect(most).toBe(1);
    expect(knots(rope)).toBe(1);
  });

  it('Seil ueber das Dach: kein Knick (Dachkanten spaeter)', () => {
    const low = { ...house, height: 80 };
    const high = { x: 35, y: 95, z: 10 };
    const rope = move(createGrid([low]), ropeTo(high), high, { x: 35, y: 40, z: 10 });
    expect(knots(rope)).toBe(0);
  });

  it('Schwung mit der echten Physik um die Ecke: nie durch das Haus, kein Zugewinn an Energie', () => {
    let s = { x: -25, y: 75, z: 35, vx: 25, vy: 0, vz: 0 };
    let rope = ropeTo(s);
    const energy = (p) => 9.81 * p.y + (p.vx ** 2 + p.vy ** 2 + p.vz ** 2) / 2;
    const before = energy(s);
    const seen = new Set();
    for (let i = 0; i < 8 / DT; i++) {
      const next = update(s, { forward: 0, right: 0, yaw: 0 }, DT, [house], s, rope);
      rope = wrap(near, s, next, rope);
      s = next;
      seen.add(knots(rope));
      expectFree([house], rope, s);
      expect(energy(s)).toBeLessThan(before + 1);
    }
    expect(seen).toContain(1);
  });

  it('Rechenzeit je Schritt mit Knick unter 0,2 ms (mitten in der Stadt)', () => {
    const city = JSON.parse(readFileSync('data/nyc/buildings.json', 'utf8'));
    const all = createGrid([...(city.buildings ?? city), house]);
    const rope = move(near, ropeTo(b), a, b);
    // langes Seil quer durch Midtown: so viele Nachbarn, wie ein weiter Schuss hat
    const long = { x: 0, y: 600, z: 0, length: 200 };
    const p = { x: 150, y: 600, z: 100 };
    const time = (f) => {
      let best = Infinity; // schnellster von fuenf Durchgaengen: andere Testdateien laufen nebenher
      for (let n = 0; n < 5; n++) {
        const t = performance.now();
        for (let i = 0; i < 200; i++) f();
        best = Math.min(best, (performance.now() - t) / 200);
      }
      return best;
    };
    expect(knots(wrap(all, b, b, rope))).toBe(1);
    const withKnot = time(() => wrap(all, b, b, rope));
    const wide = time(() => wrap(all, p, p, long));
    console.log(`wrap: mit Knick ${withKnot.toFixed(4)} ms, 150-m-Seil ${wide.toFixed(4)} ms`);
    expect(withKnot).toBeLessThan(0.2);
    expect(wide).toBeLessThan(0.2);
  });
});

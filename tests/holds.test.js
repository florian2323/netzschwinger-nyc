import { describe, it, expect } from 'vitest';
import { buildings, towerPoles, startPoint } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { polePositions } from '../src/world/poles.js';
import { createGoals } from '../src/game/goals.js';
import { placeHolds, pathSamples, HOLD_PATHS, HOLD_REACH, HOLD_MIN_Y } from '../src/world/holds.js';
import { autoPole } from '../src/player/web.js';
import { top } from '../src/player/movement.js';

describe('Dinge zum Festhalten (?halt=b)', () => {
  const near = createGrid(buildings);
  const poles = [...polePositions(buildings, near), ...towerPoles];
  const { boxes, points } = placeHolds(near, poles);
  const all = [...poles, ...points].filter((p) => p.y >= HOLD_MIN_Y);
  const world = createGrid([...buildings, ...boxes]);

  it('ohne Schalter bleibt die Stadt unveraendert', () => {
    expect(buildings.some((b) => b.hold)).toBe(false);
  });

  it('auf beiden Strecken liegt hoechstens alle 150 m ein Halt', () => {
    for (const [id, path] of Object.entries(HOLD_PATHS)) {
      const bare = pathSamples(path, 10).filter((s) => !all.some((p) => Math.hypot(p.x - s.x, p.z - s.z) <= HOLD_REACH + 13));
      expect(bare, id).toEqual([]);
    }
  }, 30000);

  it('mischt Wassertuerme, Kraene und Ballons, ohne in Haeusern zu stecken', () => {
    expect(new Set(boxes.map((b) => b.kind))).toEqual(new Set(['water', 'crane', 'balloon']));
    for (const a of boxes) {
      for (const b of near(a.x, a.z, 13)) {
        const hit = Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
          && a.base < top(b) && top(a) > (b.base ?? 0);
        expect(hit, `${a.id} in ${b.id}`).toBe(false);
      }
    }
  });

  it('jeder Anker sitzt an einem festen Quader und laesst sich von unten anschiessen', () => {
    for (const p of points) {
      expect(boxes.some((b) => Math.abs(p.x - b.x) <= b.width / 2 + 0.3 && Math.abs(p.z - b.z) <= b.depth / 2 + 0.3
        && p.y >= b.base - 0.3 && p.y <= top(b) + 0.3)).toBe(true);
    }
    // je Ding mindestens ein Anker ist von schraeg unten frei
    for (const id of new Set(boxes.map((b) => b.id.split('-')[0]))) {
      const own = boxes.filter((b) => b.id.startsWith(`${id}-`));
      const mine = points.filter((p) => own.some((b) => Math.hypot(p.x - b.x, p.z - b.z) <= Math.max(b.width, b.depth) / 2 + 0.3));
      const seen = mine.some((p) => [[15, 0], [-15, 0], [0, 15], [0, -15]].some(([dx, dz]) => {
        const eye = { x: p.x + dx, y: p.y - 12, z: p.z + dz };
        const d = Math.hypot(dx, 12, dz);
        return autoPole(eye, { x: -dx / d, y: 12 / d, z: -dz / d }, world(p.x, p.z, 60), [p]) !== null;
      }));
      expect(seen, id).toBe(true);
    }
  }, 30000);

  it('die Ziele bleiben dieselben', () => {
    expect(createGoals([...buildings, ...boxes], startPoint())).toEqual(createGoals(buildings, startPoint()));
  });
});

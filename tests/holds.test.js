import { describe, it, expect } from 'vitest';
import { buildings as withHolds, holdBoxes, towerPoles as allTowerPoles, startPoint } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { polePositions } from '../src/world/poles.js';
import { createGoals, FREE_RINGS } from '../src/game/goals.js';
import { placeHolds, pathSamples, HOLD_PATHS, holdReach, HOLD_MIN_Y, HOLD_TIERS, HOLD_BALLOON_ONLY } from '../src/world/holds.js';
import { autoPole } from '../src/player/web.js';
import { top } from '../src/player/movement.js';
import { PARK } from '../src/world/park.js';

// Stadt ohne die Halte-Dinge: so, wie ?halt=a sie liefert
const buildings = withHolds.filter((b) => !b.hold);
const towerPoles = allTowerPoles.filter((p) => !p.hold);

describe('Dinge zum Festhalten (Standard, ?halt=a aus)', () => {
  const near = createGrid(buildings);
  const poles = [...polePositions(buildings, near), ...towerPoles];
  const { boxes, points } = placeHolds(near, poles);
  const all = [...poles, ...points].filter((p) => p.y >= HOLD_MIN_Y);
  const world = createGrid([...buildings, ...boxes]);

  it('ohne Schalter stehen die Halte-Dinge in der Stadt, genau die von placeHolds', () => {
    expect(holdBoxes.length).toBe(boxes.length);
    expect(withHolds.filter((b) => b.hold).map((b) => b.id)).toEqual(boxes.map((b) => b.id));
    expect(allTowerPoles.filter((p) => p.hold).length).toBe(points.length);
  });

  it('auf den Strecken liegt hoechstens alle 150 m ein Halt, von Downtown bis zur Suedspitze alle 100 m', () => {
    for (const [id, path] of Object.entries(HOLD_PATHS)) {
      const r = holdReach(id) + 13; // nur Anker nahe dem Weg pruefen (schneller unter Last)
      const xs = path.map((q) => q[0]), zs = path.map((q) => q[1]);
      const cand = all.filter((p) => p.x >= Math.min(...xs) - r && p.x <= Math.max(...xs) + r && p.z >= Math.min(...zs) - r && p.z <= Math.max(...zs) + r);
      const bare = pathSamples(path, 10).filter((s) => !cand.some((p) => Math.hypot(p.x - s.x, p.z - s.z) <= r));
      expect(bare, id).toEqual([]);
    }
  }, 30000);

  it('im Suedzipfel stehen Halte in drei Hoehenstufen, je mindestens 20 m auseinander', () => {
    const sued = points.filter((p) => p.z > HOLD_PATHS.sued[0][1]);
    expect(sued.length).toBeGreaterThanOrEqual(6);
    const tiers = HOLD_TIERS.map((h) => sued.filter((p) => Math.abs(p.y - (h - 2)) <= 3 || (Math.abs(p.y - h) <= 3)));
    for (const [i, t] of tiers.entries()) expect(t.length, `Stufe ${HOLD_TIERS[i]}`).toBeGreaterThan(0);
    for (let i = 1; i < HOLD_TIERS.length; i++) expect(HOLD_TIERS[i] - HOLD_TIERS[i - 1]).toBeGreaterThanOrEqual(20);
  });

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

  it('Central Park (Task 195): auf beiden Park-Wegen alle 150 m ein Ballon, nicht tiefer als 40 m, keiner in einem Haus', () => {
    const inPark = (p) => p.x >= PARK.minX && p.x <= PARK.maxX && p.z >= PARK.minZ && p.z <= PARK.maxZ;
    const parkPoints = points.filter(inPark);
    expect(parkPoints.length).toBeGreaterThan(0);
    const parkBoxes = boxes.filter(inPark);
    expect(parkBoxes.every((b) => b.kind === 'balloon')).toBe(true);
    const parkNear = all.filter((p) => p.x >= PARK.minX - 100 && p.x <= PARK.maxX + 100 && p.z >= PARK.minZ - 100 && p.z <= PARK.maxZ + 100); // nur nahe dem Park pruefen (schneller unter Last)
    for (const id of HOLD_BALLOON_ONLY) {
      const bare = pathSamples(HOLD_PATHS[id], 10).filter((s) => !parkNear.some((p) => p.y >= HOLD_MIN_Y && Math.hypot(p.x - s.x, p.z - s.z) <= holdReach(id) + 13));
      expect(bare, id).toEqual([]);
    }
    for (const b of parkBoxes) expect(b.base, b.id).toBeGreaterThanOrEqual(HOLD_MIN_Y - 2);
  }, 30000);

  it('Central Park: ohne die Park-Wege bricht der feste Testflug laengs des Parks frueh ab, mit ihnen reicht er bis zum Nordrand (Task 195)', () => {
    const reachNorth = (list) => {
      const line = pathSamples(HOLD_PATHS.park, 10);
      for (const s of line) if (!list.some((p) => p.y >= HOLD_MIN_Y && Math.hypot(p.x - s.x, p.z - s.z) <= 75 + 13)) return Math.abs(s.z - PARK.maxZ);
      return Math.abs(PARK.minZ - PARK.maxZ);
    };
    const inPark = (p) => p.x >= PARK.minX && p.x <= PARK.maxX && p.z >= PARK.minZ && p.z <= PARK.maxZ;
    const near100 = all.filter((p) => p.x >= PARK.minX - 100 && p.x <= PARK.maxX + 100 && p.z >= PARK.minZ - 100 && p.z <= PARK.maxZ + 100);
    const before = reachNorth(near100.filter((p) => !(points.includes(p) && inPark(p)))); // ohne die Park-Ballons
    const after = reachNorth(near100);
    console.log(`Central Park laengs: vorher ${Math.round(before)} m, nachher ${Math.round(after)} m von ${PARK.maxZ - PARK.minZ} m`);
    expect(after).toBeGreaterThan(before);
    expect(after).toBe(PARK.maxZ - PARK.minZ);
  }, 30000);

  it('Bruecken (Task 203): von Ring 1 bis Ring 2 alle 150 m ein Halt ab 60 m, kein Halt-Ding in einem anderen oder am Ring', () => {
    const path = HOLD_PATHS.brueckenhoch;
    const high = all.filter((p) => p.y >= 60 && p.x >= path[0][0] - 100 && p.x <= path[1][0] + 100 && p.z >= path[0][1] - 100 && p.z <= path[1][1] + 100);
    const bare = pathSamples(path, 10).filter((s) => !high.some((p) => Math.hypot(p.x - s.x, p.z - s.z) <= holdReach('brueckenhoch') + 13));
    expect(bare).toEqual([]);
    const added = boxes.slice(placeHolds(near, poles, Object.fromEntries(Object.entries(HOLD_PATHS).filter(([id]) => id !== 'brueckenhoch'))).boxes.length);
    expect(added.length).toBeGreaterThan(0);
    for (const a of added) {
      const own = a.id.split('-')[0];
      for (const b of boxes) {
        if (b.id.startsWith(`${own}-`)) continue;
        const hit = Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2 && a.base < top(b) && top(a) > b.base;
        expect(hit, `${a.id} in ${b.id}`).toBe(false);
      }
    }
    for (const ring of FREE_RINGS) for (const a of added) expect(Math.hypot(a.x - ring.x, a.z - ring.z), `${a.id} an ${ring.name}`).toBeGreaterThan(60);
  }, 30000);

  it('die Ziele bleiben dieselben', () => {
    expect(createGoals([...buildings, ...boxes], startPoint())).toEqual(createGoals(buildings, startPoint()));
  });
});

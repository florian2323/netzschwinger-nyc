// Riss in die Comic-Welt: liegt frei in der Luft, ist im Schwung erreichbar, zaehlt einmal je Durchflug, oeffnet nach einer Strecke.
import { describe, it, expect } from 'vitest';
import { buildings, startPoint } from '../src/world/city.js';
import { top } from '../src/player/movement.js';
import { riftSpot, createRiftGate, insideRift, loadRift, saveRift } from '../src/game/rift.js';
import { saveBest } from '../src/game/race.js';

const start = startPoint();
const spot = riftSpot(buildings, start);
const memory = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
};

describe('Riss', () => {
  it('liegt in der Luft: kein Haus reicht in den Fangbereich', () => {
    const hit = buildings.filter((b) => Math.abs(b.x - spot.x) <= b.width / 2 + 10 && Math.abs(b.z - spot.z) <= b.depth / 2 + 10 && top(b) > spot.y - 20);
    expect(hit).toHaveLength(0);
  });

  it('ist vom Start aus erreichbar: tiefer als der Start, nicht weiter als 400 m, hoehere Haeuser als Anker (das ESB selbst zaehlt)', () => {
    expect(spot.y).toBeLessThan(start.y - 100);
    expect(Math.hypot(spot.x - start.x, spot.z - start.z)).toBeLessThan(400);
    const anchors = buildings.filter((b) => top(b) > spot.y + 20 && Math.hypot(b.x - spot.x, b.z - spot.z) < 250);
    expect(anchors.length).toBeGreaterThan(0);
  });

  it('meldet einen Durchflug genau einmal', () => {
    const gate = createRiftGate(spot);
    const path = [-30, -10, -3, 0, 3, 10, 30].map((dx) => ({ x: spot.x + dx, y: spot.y, z: spot.z }));
    expect(path.filter((p) => gate.step(p))).toHaveLength(1);
    expect(insideRift(spot, { x: spot.x, y: spot.y + 60, z: spot.z })).toBe(false);
  });

  it('ist zu, bis eine Strecke geschafft ist, und merkt sich den Besuch', () => {
    const storage = memory();
    expect(loadRift(storage)).toEqual({ open: false, visited: false });
    saveBest('kurz', 42, storage);
    expect(loadRift(storage).open).toBe(true);
    saveRift({ open: true, visited: true }, storage);
    expect(loadRift(storage)).toEqual({ open: true, visited: true });
  });
});

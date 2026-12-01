// Luftbild: Bildkoordinaten aus der Lage im Spiel muessen zu Laenge/Breite passen, je Kachel in ihrem eigenen Bild.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { orthoUv, tileAt, TILES } from '../src/world/ortho.js';
import { toLatLon, ORIGIN, GROUND } from '../scripts/osm-geo.mjs';

const meta = (tile) => JSON.parse(readFileSync(`data/ortho/${tile.name}.json`, 'utf8'));
const fromLatLon = (m, { lat, lon }) => [(lon - m.west) / (m.east - m.west), (lat - m.south) / (m.north - m.south)];

describe('orthoUv', () => {
  it('Empire State Building (Ursprung) liegt an seiner Stelle im Bild', () => {
    const [u, v] = orthoUv(0, 0);
    const [eu, ev] = fromLatLon(meta(tileAt(0, 0)), ORIGIN);
    expect(u).toBeCloseTo(eu, 6);
    expect(v).toBeCloseTo(ev, 6);
  });

  it('stimmt auch weit weg mit Laenge/Breite ueberein', () => {
    for (const [x, z] of [[1000, -800], [-1150, 1150], [300, 40], [1600, -2600], [-3000, -2000], [-100, 4600], [3200, 5700], [2600, 3190]]) {
      const [u, v] = orthoUv(x, z);
      const [eu, ev] = fromLatLon(meta(tileAt(x, z)), toLatLon(x, z));
      expect(u).toBeCloseTo(eu, 6);
      expect(v).toBeCloseTo(ev, 6);
    }
  });

  it('Kacheln decken den ganzen Boden lueckenlos ab, tileAt findet die richtige', () => {
    const area = TILES.reduce((s, t) => s + (t.maxX - t.minX) * (t.maxZ - t.minZ), 0);
    expect(area).toBeCloseTo((GROUND.maxX - GROUND.minX) * (GROUND.maxZ - GROUND.minZ));
    for (let x = GROUND.minX + 10; x < GROUND.maxX; x += 400) {
      for (let z = GROUND.minZ + 10; z < GROUND.maxZ; z += 400) {
        const t = tileAt(x, z);
        expect(x >= t.minX && x < t.maxX && z >= t.minZ && z < t.maxZ).toBe(true);
      }
    }
  });

  it('jede Kachel liegt ganz in ihrem Bild', () => {
    for (const t of TILES) {
      for (const [x, z] of [[t.minX, t.minZ], [t.maxX, t.minZ], [t.maxX, t.maxZ], [t.minX, t.maxZ]]) {
        const [u, v] = orthoUv(x, z, t);
        expect(u).toBeGreaterThanOrEqual(-1e-6);
        expect(u).toBeLessThanOrEqual(1 + 1e-6); // Ecken liegen genau auf dem Bildrand
        expect(v).toBeGreaterThanOrEqual(-1e-6);
        expect(v).toBeLessThanOrEqual(1 + 1e-6);
      }
    }
  });
});

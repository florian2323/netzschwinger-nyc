// Luftbild: Bildkoordinaten aus der Lage im Spiel muessen zu Laenge/Breite passen, je Streifen in seinem eigenen Bild.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { orthoUv, tileAt, TILES } from '../src/world/ortho.js';
import { toLatLon, ORIGIN, GROUND } from '../scripts/osm-geo.mjs';

const meta = (tile) => JSON.parse(readFileSync(`data/ortho/${tile.name}.json`, 'utf8'));
const fromLatLon = (m, { lat, lon }) => [(lon - m.west) / (m.east - m.west), (lat - m.south) / (m.north - m.south)];

describe('orthoUv', () => {
  it('Empire State Building (Ursprung) liegt an seiner Stelle im Bild', () => {
    const [u, v] = orthoUv(0, 0);
    const [eu, ev] = fromLatLon(meta(tileAt(0)), ORIGIN);
    expect(u).toBeCloseTo(eu, 6);
    expect(v).toBeCloseTo(ev, 6);
  });

  it('stimmt auch weit weg mit Laenge/Breite ueberein', () => {
    for (const [x, z] of [[1000, -800], [-1150, 1150], [300, 40], [1600, -2600], [-3000, -2000], [-100, 4600]]) {
      const [u, v] = orthoUv(x, z);
      const [eu, ev] = fromLatLon(meta(tileAt(z)), toLatLon(x, z));
      expect(u).toBeCloseTo(eu, 6);
      expect(v).toBeCloseTo(ev, 6);
    }
  });

  it('Streifen decken den ganzen Boden lueckenlos ab', () => {
    expect(TILES[0].minZ).toBe(GROUND.minZ);
    expect(TILES.at(-1).maxZ).toBe(GROUND.maxZ);
    TILES.slice(1).forEach((t, i) => expect(t.minZ).toBe(TILES[i].maxZ));
    expect(tileAt(GROUND.minZ)).toBe(TILES[0]);
    expect(tileAt(GROUND.maxZ - 1)).toBe(TILES.at(-1));
  });

  it('jeder Streifen liegt ganz in seinem Bild', () => {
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

// Luftbild: Bildkoordinaten aus der Lage im Spiel muessen zu Laenge/Breite passen.
import { describe, it, expect } from 'vitest';
import { orthoUv } from '../src/world/ortho.js';
import { toLatLon, ORIGIN, GROUND } from '../scripts/osm-geo.mjs';
import meta from '../data/ortho/midtown.json';

const fromLatLon = ({ lat, lon }) => [(lon - meta.west) / (meta.east - meta.west), (lat - meta.south) / (meta.north - meta.south)];

describe('orthoUv', () => {
  it('Empire State Building (Ursprung) liegt an seiner Stelle im Bild', () => {
    const [u, v] = orthoUv(0, 0);
    const [eu, ev] = fromLatLon(ORIGIN);
    expect(u).toBeCloseTo(eu, 6);
    expect(v).toBeCloseTo(ev, 6);
  });

  it('stimmt auch weit weg mit Laenge/Breite ueberein', () => {
    for (const [x, z] of [[1000, -800], [-1150, 1150], [300, 40], [1600, -2600]]) {
      const [u, v] = orthoUv(x, z);
      const [eu, ev] = fromLatLon(toLatLon(x, z));
      expect(u).toBeCloseTo(eu, 6);
      expect(v).toBeCloseTo(ev, 6);
    }
  });

  it('der ganze Boden liegt im Bild', () => {
    for (const [x, z] of [[GROUND.minX, GROUND.minZ], [GROUND.maxX, GROUND.minZ], [GROUND.maxX, GROUND.maxZ], [GROUND.minX, GROUND.maxZ]]) {
      const [u, v] = orthoUv(x, z);
      expect(u).toBeGreaterThanOrEqual(-1e-6);
      expect(u).toBeLessThanOrEqual(1 + 1e-6); // Ecken liegen genau auf dem Bildrand
      expect(v).toBeGreaterThanOrEqual(-1e-6);
      expect(v).toBeLessThanOrEqual(1 + 1e-6); // Ecken liegen genau auf dem Bildrand
    }
  });
});

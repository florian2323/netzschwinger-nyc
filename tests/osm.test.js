// OSM-Pilot: Umrechnung gegen die Referenzdateien (Golden Files) und gegen absichtlich kaputte Rohdaten.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { convert, parseLength, rectangles, formatBuildings } from '../scripts/osm-convert.mjs';
import { toLocal, toLatLon, parseTile } from '../scripts/osm-geo.mjs';
import { buildingErrors, groupOf } from '../scripts/check-buildings.mjs';

const tiles = readdirSync('data/osm/raw').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
const raw = (t) => JSON.parse(readFileSync(`data/osm/raw/${t}.json`, 'utf8'));
const converted = (t) => readFileSync(`data/osm/${t}.json`, 'utf8').replace(/\r\n/g, '\n'); // Zeilenenden je nach Git-Einstellung
const top = (b) => (b.base ?? 0) + b.height;

describe('Referenzdateien', () => {
  it('es gibt mindestens die Pilot-Kachel 0_0', () => {
    expect(tiles).toContain('0_0');
  });

  for (const t of tiles) {
    it(`Kachel ${t}: Umrechnung ergibt genau data/osm/${t}.json`, () => {
      expect(formatBuildings(convert(raw(t), t).buildings)).toBe(converted(t));
    });

    it(`Kachel ${t}: besteht die Gebaeudepruefung`, () => {
      expect(buildingErrors(JSON.parse(converted(t)))).toEqual([]);
    });
  }
});

describe('Empire State Building aus OSM', () => {
  const esb = JSON.parse(converted('0_0')).filter((b) => groupOf(b.id) === 'osm34633854');

  it('steht im Ursprung und hat Sockel, Stufen und Antenne', () => {
    const base = esb.find((b) => (b.base ?? 0) === 0 && b.width > 120);
    expect(Math.abs(base.x)).toBeLessThan(2);
    expect(Math.abs(base.z)).toBeLessThan(2);
    expect(Math.max(...esb.map(top))).toBeCloseTo(443.2, 1); // Antennenspitze
    expect(esb.some((b) => top(b) === 390 && b.width > 10)).toBe(true); // Dach unter der Antenne
  });
});

describe('kaputte Rohdaten werden gemeldet und ausgelassen', () => {
  const at = (x, z) => toLatLon(x, z);
  const square = (cx, cz, s) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => at(cx + (a * s) / 2, cz + (b * s) / 2));
  const way = (id, tags, geometry) => ({ type: 'way', id, tags, geometry });

  it('ohne Hoehe', () => {
    const { buildings, problems } = convert({ elements: [way(1, { building: 'yes' }, square(0, 0, 10))] }, '0_0');
    expect(buildings).toEqual([]);
    expect(problems).toEqual(['way/1: ohne Hoehe']);
  });

  it('ohne Grundriss', () => {
    const { problems } = convert({ elements: [way(2, { building: 'yes', height: '10' }, undefined)] }, '0_0');
    expect(problems).toEqual(['way/2: kein Grundriss']);
  });

  it('Etagen statt Hoehe: 3,2 m je Etage', () => {
    const { buildings } = convert({ elements: [way(3, { building: 'yes', 'building:levels': '10' }, square(20, 20, 10))] }, '0_0');
    expect(buildings).toEqual([{ id: 'osm3', x: 20, z: 20, width: 10, depth: 10, height: 32, source: 'osm' }]);
  });

  it('nur Elemente, deren Mitte in der Kachel liegt', () => {
    const { buildings } = convert({ elements: [way(4, { building: 'yes', height: '10' }, square(200, 0, 10))] }, '0_0');
    expect(buildings).toEqual([]);
    expect(convert({ elements: [way(4, { building: 'yes', height: '10' }, square(200, 0, 10))] }, '1_0').buildings).toHaveLength(1);
  });
});

describe('Hilfsfunktionen', () => {
  it('parseLength: Meter und Fuss', () => {
    expect(parseLength('443.2')).toBe(443.2);
    expect(parseLength('12 m')).toBe(12);
    expect(parseLength('100 ft')).toBeCloseTo(30.48, 6);
    expect(parseLength("100'")).toBeCloseTo(30.48, 6);
    expect(parseLength('hoch')).toBeNull();
  });

  it('Umrechnung hin und zurueck', () => {
    const p = toLatLon(123, -456);
    const q = toLocal(p.lat, p.lon);
    expect(q.x).toBeCloseTo(123, 6);
    expect(q.z).toBeCloseTo(-456, 6);
  });

  it('L-Form wird in Rechtecke zerlegt, die die Flaeche abdecken', () => {
    const poly = [{ x: 0, z: 0 }, { x: 20, z: 0 }, { x: 20, z: 10 }, { x: 10, z: 10 }, { x: 10, z: 20 }, { x: 0, z: 20 }];
    const rects = rectangles(poly, { minX: 0, maxX: 20, minZ: 0, maxZ: 20 });
    expect(rects).toHaveLength(2);
    expect(rects.reduce((s, r) => s + (r.maxX - r.minX) * (r.maxZ - r.minZ), 0)).toBe(300);
  });

  it('Kachelnamen', () => {
    expect(parseTile('-1_2')).toMatchObject({ minX: -375, maxX: -125, minZ: 375, maxZ: 625 });
    expect(() => parseTile('3_0')).toThrow();
    expect(() => parseTile('a')).toThrow();
  });
});

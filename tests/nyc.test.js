// NYC-Daten: Umrechnung gegen die Referenzdatei und die ganze Stadt (mit dem Empire State Building aus OSM) gegen die Gebaeudepruefung.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { convert, ESB_BIN } from '../scripts/nyc-convert.mjs';
import { formatBuildings } from '../scripts/osm-convert.mjs';
import { buildingErrors } from '../scripts/check-buildings.mjs';
import { buildings, startPoint } from '../src/world/city.js';

const raw = JSON.parse(readFileSync('data/nyc/raw.json', 'utf8'));

describe('NYC Open Data', () => {
  it('Umrechnung ergibt genau data/nyc/buildings.json', () => {
    const converted = readFileSync('data/nyc/buildings.json', 'utf8').replace(/\r\n/g, '\n');
    expect(formatBuildings(convert(raw).buildings)).toBe(converted);
  }, 20000); // ganze Karte umrechnen dauert einige Sekunden, parallel zu anderen Tests mehr

  it('Empire State Building kommt nur aus OSM', () => {
    expect(raw.some((f) => f.bin === ESB_BIN)).toBe(true);
    expect(buildings.some((b) => b.id.startsWith(`nyc${ESB_BIN}`))).toBe(false);
    expect(startPoint().y).toBeCloseTo(443.2, 1); // Antennenspitze
  });

  it('Hoehe in Meter (Quelle in Fuss)', () => {
    const f = raw.find((x) => x.bin === '1015264');
    expect(buildings.find((b) => b.id.startsWith('nyc1015264')).height).toBeCloseTo(Number(f.height_roof) * 0.3048, 1);
  });

  it('ganze Stadt besteht die Gebaeudepruefung', () => {
    expect(buildingErrors(buildings)).toEqual([]);
  });

  it('kaputte Eintraege werden gemeldet, nicht uebernommen', () => {
    const broken = [{ bin: '1', height_roof: '50' }, { bin: '2', height_roof: '', the_geom: raw[0].the_geom }];
    const { buildings: out, problems } = convert(broken);
    expect(out).toEqual([]);
    expect(problems).toEqual(['bin 1: kein Grundriss', 'bin 2: ohne Hoehe']);
  });
});

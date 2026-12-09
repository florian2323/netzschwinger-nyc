// NYC-Daten: Umrechnung gegen die Referenzdatei und die ganze Stadt (mit dem Empire State Building aus OSM) gegen die Gebaeudepruefung.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { convert, ESB_BIN } from '../scripts/nyc-convert.mjs';
import { formatBuildings } from '../scripts/osm-convert.mjs';
import { buildingErrors, groupOf } from '../scripts/check-buildings.mjs';
import { buildings, startPoint } from '../src/world/city.js';

const raw = JSON.parse(readFileSync('data/nyc/raw.json', 'utf8'));
const pluto = JSON.parse(readFileSync('data/nyc/pluto.json', 'utf8'));

describe('NYC Open Data', () => {
  it('Umrechnung ergibt genau data/nyc/buildings.json', () => {
    const converted = readFileSync('data/nyc/buildings.json', 'utf8').replace(/\r\n/g, '\n');
    expect(formatBuildings(convert(raw, pluto).buildings)).toBe(converted);
  }, 60000); // ganze Karte umrechnen: allein ~13 s auf dem Mac mini (i5 2014), parallel zu anderen Tests ~26 s

  it('Empire State Building kommt nur aus OSM', () => {
    expect(raw.some((f) => f.bin === ESB_BIN)).toBe(true);
    expect(buildings.some((b) => b.id.startsWith(`nyc${ESB_BIN}`))).toBe(false);
    expect(startPoint().y).toBeCloseTo(443.2, 1); // Antennenspitze
  });

  it('Hoehe in Meter (Quelle in Fuss)', () => {
    const f = raw.find((x) => x.bin === '1015264');
    expect(buildings.find((b) => b.id.startsWith('nyc1015264')).height).toBeCloseTo(Number(f.height_roof) * 0.3048, 1);
  });

  it('Fassadendaten: Baujahr, Nutzung und Stockwerke aus Umriss und PLUTO', () => {
    const chrysler = JSON.parse(readFileSync('data/nyc/buildings.json', 'utf8')).find((b) => b.id.startsWith('nyc1036156')); // Chrysler Building (laut raw.json), 1930, Buero; im Spiel durch data/landmarks/chrysler.json ersetzt
    expect(chrysler.year).toBe(1930);
    expect(chrysler.use).toBe('office');
    expect(chrysler.floors).toBeGreaterThan(50);
    // Verknuepfung mit PLUTO: fast jedes Gebaeude hat Stockwerke von dort. Je Gebaeude, nicht je Quader (Krankenhaeuser zerfallen
    // in Hunderte Quader). Nicht ueber die Nutzung messen: Garagen, Lager, Schulen, Kirchen am Rand sind zu Recht 'other'.
    const byBuilding = new Map(buildings.filter((b) => b.source === 'nyc').map((b) => [groupOf(b.id), b]));
    expect([...byBuilding.values()].filter((b) => b.floors > 0).length / byBuilding.size).toBeGreaterThan(0.95);
  });

  it('ganz Manhattan: Nordspitze bis Suedspitze, beide Fluesse, ganzer Central Park', () => {
    const inBox = (x0, x1, z0, z1, minHeight = 0) => buildings.filter((b) => !b.hold && b.x > x0 && b.x < x1 && b.z > z0 && b.z < z1 && (b.base ?? 0) + b.height > minHeight).length;
    expect(inBox(-700, 500, -2050, -1900)).toBeGreaterThan(50); // Haeuser an der 57th bis 59th Street
    expect(inBox(-700, -50, -2600, -2150, 20)).toBe(0); // dahinter der Park zwischen 8th und 5th Avenue: nur flache Bauten (Zoo, Eisbahn)
    expect(inBox(1150, 1500, -900, -600)).toBeGreaterThan(5); // um das UN-Hauptquartier
    expect(inBox(-1600, -1350, 50, 300, 380)).toBeGreaterThan(0); // 30 Hudson Yards, etwa 386 m
    expect(inBox(-2000, -1700, -2000, 700)).toBeGreaterThan(50); // bis ans Hudson-Ufer
    expect(inBox(-200, -50, 4500, 4650, 400)).toBeGreaterThan(0); // One World Trade Center, Dach etwa 429 m
    expect(inBox(-3200, -2300, -2700, 0)).toBe(0); // Hudson und New Jersey: keine Gebaeude (NYC Open Data endet am Fluss)
    expect(inBox(-650, -150, -6000, -2200, 20)).toBe(0); // ganzer Central Park bis zur 110th Street: nichts ueber 20 m (Met liegt am Ostrand)
    expect(inBox(-600, 0, -7500, -7200)).toBeGreaterThan(50); // Harlem, 125th Street
    expect(inBox(-2800, -1800, -15200, -14200)).toBeGreaterThan(50); // Inwood an der Nordspitze
  });

  it('ganze Stadt besteht die Gebaeudepruefung', () => {
    expect(buildingErrors(buildings)).toEqual([]);
  }, 30000); // ganze Stadt, unter Last ueber 5 s

  it('kaputte Eintraege werden gemeldet, nicht uebernommen', () => {
    const broken = [{ bin: '1000001', height_roof: '50' }, { bin: '1000002', height_roof: '', the_geom: raw[0].the_geom }];
    const { buildings: out, problems } = convert(broken);
    expect(out).toEqual([]);
    expect(problems).toEqual(['bin 1000001: kein Grundriss', 'bin 1000002: ohne Hoehe']);
  });

  it('nur Manhattan: Gebaeude anderer Bezirke (BIN 2... bis 5...) bleiben draussen', () => {
    const brooklyn = { ...raw.find((f) => f.bin !== ESB_BIN), bin: '3000001' };
    expect(convert([brooklyn]).buildings).toEqual([]);
  });
});

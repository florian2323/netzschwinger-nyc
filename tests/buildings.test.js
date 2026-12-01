// Prueft die einfache Teststadt (tests/fixtures/simple-city.json) mit scripts/check-buildings.mjs und testet, dass die Pruefung Fehler erkennt.
import { describe, it, expect } from 'vitest';
import buildings from './fixtures/simple-city.json';
import { buildingErrors, groupOf } from '../scripts/check-buildings.mjs';

const broken = (change) => {
  const list = structuredClone(buildings);
  change(list);
  return buildingErrors(list);
};

describe('tests/fixtures/simple-city.json', () => {
  it('ist in Ordnung', () => {
    expect(buildingErrors(buildings)).toEqual([]);
  });

  it('hat etwa 20 Gebaeude', () => {
    expect(new Set(buildings.map((b) => groupOf(b.id))).size).toBeGreaterThanOrEqual(18);
  });
});

describe('Pruefung erkennt kaputte Daten', () => {
  it('Hoehe fehlt', () => {
    expect(broken((l) => delete l[0].height)).toContain(`Eintrag 0 (${buildings[0].id}): height fehlt oder ist keine Zahl`);
  });

  it('negative base', () => {
    expect(broken((l) => { l[1].base = -5; })).toContain(`Eintrag 1 (${buildings[1].id}): base muss eine Zahl >= 0 sein`);
  });

  it('source fehlt', () => {
    expect(broken((l) => delete l[0].source)).toContain(`Eintrag 0 (${buildings[0].id}): source muss einer von estimate, osm, nyc sein`);
  });

  it('Gebaeude ausserhalb des Bodens', () => {
    expect(broken((l) => { l[0].x = 1800; })).toContain(`Eintrag 0 (${buildings[0].id}): ragt in x ueber den Boden hinaus`);
  });

  it('Ueberschneidung am Boden', () => {
    const other = buildings.find((b) => groupOf(b.id) !== 'esb');
    expect(broken((l) => { const o = l.find((b) => b.id === other.id); o.x = 0; o.z = 0; }))
      .toContain(`esb-1 und ${other.id} ueberschneiden sich am Boden`);
  });
});

describe('Empire State Building', () => {
  const top = (b) => (b.base ?? 0) + b.height;
  const esb = buildings.filter((b) => groupOf(b.id) === 'esb');

  it('steht im Ursprung und ist 381 m hoch', () => {
    expect(esb.length).toBeGreaterThanOrEqual(3);
    for (const b of esb) expect([b.x, b.z]).toEqual([0, 0]);
    expect(Math.max(...esb.map(top))).toBe(381);
  });

  it('ist das hoechste Gebaeude der Szene', () => {
    const others = buildings.filter((b) => groupOf(b.id) !== 'esb');
    expect(Math.max(...others.map(top))).toBeLessThan(381);
  });
});

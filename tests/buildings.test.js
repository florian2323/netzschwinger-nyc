// Schema-Check fuer data/buildings.json: x und z sind die Mitte der Grundflaeche, alles in Metern.
import { describe, it, expect } from 'vitest';
import buildings from '../data/buildings.json';

const NUMBER_KEYS = ['x', 'z', 'width', 'depth', 'height'];
const POSITIVE_KEYS = ['width', 'depth', 'height'];

function schemaErrors(list) {
  const errors = [];
  if (!Array.isArray(list)) return ['keine Liste'];
  const ids = new Set();
  list.forEach((b, i) => {
    const where = `Eintrag ${i} (${b?.id ?? 'ohne id'})`;
    if (typeof b?.id !== 'string' || b.id === '') errors.push(`${where}: id fehlt`);
    else if (ids.has(b.id)) errors.push(`${where}: id doppelt`);
    else ids.add(b.id);
    for (const k of NUMBER_KEYS) {
      if (!Number.isFinite(b?.[k])) errors.push(`${where}: ${k} fehlt oder ist keine Zahl`);
    }
    for (const k of POSITIVE_KEYS) {
      if (Number.isFinite(b?.[k]) && b[k] <= 0) errors.push(`${where}: ${k} muss > 0 sein`);
    }
  });
  return errors;
}

describe('data/buildings.json', () => {
  it('erfuellt das Schema', () => {
    expect(schemaErrors(buildings)).toEqual([]);
  });

  it('erkennt einen kaputten Eintrag (Hoehe fehlt)', () => {
    const broken = structuredClone(buildings);
    delete broken[0].height;
    expect(schemaErrors(broken)).toContain('Eintrag 0 (test-a): height fehlt oder ist keine Zahl');
  });
});

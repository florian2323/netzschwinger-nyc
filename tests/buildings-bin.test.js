// Binaerformat der NYC-Gebaeude: verlustfrei und aktuell (public/buildings.bin passt zu data/nyc/buildings.json).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { encodeBuildings, decodeBuildings } from '../src/world/buildings-bin.js';

const json = JSON.parse(readFileSync('data/nyc/buildings.json', 'utf8'));
const asBuffer = (bytes) => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);

describe('buildings.bin', () => {
  it('hin und zurueck ergibt dieselben Gebaeude', () => {
    expect(decodeBuildings(asBuffer(encodeBuildings(json)))).toEqual(json);
  }, 30000); // ganze Stadt, unter Last ueber 5 s

  it('die Datei im Repo ist aktuell (sonst: node scripts/buildings-pack.mjs)', () => {
    expect(decodeBuildings(asBuffer(readFileSync('public/buildings.bin')))).toEqual(json);
  }, 30000);

  it('kaputte Datei wird gemeldet', () => {
    expect(() => decodeBuildings(new ArrayBuffer(16))).toThrow('unbekanntes Format');
  });
});

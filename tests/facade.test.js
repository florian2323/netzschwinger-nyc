import { describe, it, expect } from 'vitest';
import { pickFacade } from '../src/world/facade.js';

const samples = [
  { id: 'g', year: 2010, use: 'office', height: 200 },
  { id: 'm', year: 1950, use: 'residential', height: 40 },
  { id: 's', year: 1925, use: 'office', height: 120 },
  { id: 'b', year: 1910, use: 'residential', height: 20 },
];

describe('Fassaden', () => {
  it('Glasanteil nach Baujahr und Nutzung: Glas, Beton, Stein, Backstein', () => {
    expect(samples.map((b) => pickFacade(b, 0.3)[1])).toEqual([0.92, 0.4, 0.25, 0.18]);
  });
});

import { describe, it, expect } from 'vitest';
import { STYLES, styleFromUrl } from '../src/world/facade.js';

const samples = [
  { id: 'g', year: 2010, use: 'office', height: 200 },
  { id: 'm', year: 1950, use: 'residential', height: 40 },
  { id: 's', year: 1925, use: 'office', height: 120 },
  { id: 'b', year: 1910, use: 'residential', height: 20 },
];

describe('Fassaden', () => {
  it('Standard ist die gewählte Variante c, a bleibt wählbar', () => {
    expect(styleFromUrl()).toBe('c');
    expect(Object.keys(STYLES).sort()).toEqual(['a', 'c']);
  });

  it('c behält die Regeln von a (gleicher Glasanteil), nur andere Farben', () => {
    for (const b of samples) {
      for (const h of [0, 0.3, 0.7]) {
        const [colorA, glassA] = STYLES.a.pick(b, h);
        const [colorC, glassC] = STYLES.c.pick(b, h);
        expect(glassC).toBe(glassA);
        expect(colorC).not.toBe(colorA);
      }
    }
  });
});

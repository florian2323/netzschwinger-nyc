import { describe, it, expect } from 'vitest';
import { botSeed } from '../scripts/bot-seeds.mjs';

describe('Startwerte der Bot-Messung (Task 141)', () => {
  it('ohne Versatz dieselben Startwerte wie vorher, mit Versatz andere', () => {
    for (const offset of [0, 1000]) {
      for (let i = 0; i < 6; i++) {
        expect(botSeed(i, offset)).toBe(i * 18 + 5 + offset);
        expect(botSeed(i, offset, 100000)).not.toBe(botSeed(i, offset));
      }
    }
  });
});

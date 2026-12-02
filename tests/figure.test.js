// Bot-Designs: acht Designs, jedes mit eigener Grund- und Erkennungsfarbe.
import { describe, it, expect } from 'vitest';
import { BOT_STYLES, styleMark } from '../src/world/figure.js';

describe('Bot-Designs', () => {
  it('acht Designs, Erkennungsfarben alle verschieden, unbekanntes Design faellt auf a zurueck', () => {
    expect(BOT_STYLES).toHaveLength(8);
    expect(new Set(BOT_STYLES.map(styleMark)).size).toBe(8);
    expect(styleMark('zz')).toBe(styleMark('a'));
  });
});

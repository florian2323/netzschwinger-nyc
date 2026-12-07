// Bot-Designs: acht Designs, jedes mit eigener Grund- und Erkennungsfarbe.
import { describe, it, expect } from 'vitest';
import { BOT_STYLES, styleMark, backHeadGeometry } from '../src/world/figure.js';

describe('Bot-Designs', () => {
  it('acht Designs, Erkennungsfarben alle verschieden, unbekanntes Design faellt auf a zurueck', () => {
    expect(BOT_STYLES).toHaveLength(8);
    expect(new Set(BOT_STYLES.map(styleMark)).size).toBe(8);
    expect(styleMark('zz')).toBe(styleMark('a'));
  });
});

describe('Hinterkopfblatt (Task 161)', () => {
  // Punkt der Schale, an dem die Blattstelle (x von links, y von oben, 0..1) liegt
  const at = (x, y) => {
    const { uv, position } = backHeadGeometry().attributes;
    let best = 0;
    const dist = (i) => Math.hypot(uv.getX(i) - x, uv.getY(i) - (1 - y));
    for (let i = 1; i < uv.count; i++) if (dist(i) < dist(best)) best = i;
    return { x: position.getX(best), y: position.getY(best), z: position.getZ(best) };
  };
  it('Mitte liegt hinten, links ist von hinten gesehen links, oben ist oben', () => {
    const mid = at(0.5, 0.5);
    expect(mid.z).toBeLessThan(-0.12); // Blick der Figur ist +z
    expect(Math.abs(mid.x)).toBeLessThan(0.02);
    // wer hinter der Figur steht und nach +z schaut, hat +x links
    expect(at(0.2, 0.5).x).toBeGreaterThan(0.08);
    expect(at(0.8, 0.5).x).toBeLessThan(-0.08);
    expect(at(0.5, 0.1).y).toBeGreaterThan(at(0.5, 0.9).y);
  });
});

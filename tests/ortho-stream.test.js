// Luftbild nach Naehe: scharfe Bilder nur im Umkreis, mit Spielraum gegen Hin und Her an der Grenze.
import { describe, it, expect } from 'vitest';
import { TILES, wantSharp, tileDistance, SHARP_DISTANCE, SHARP_KEEP } from '../src/world/ortho.js';

const none = TILES.map(() => false);

describe('wantSharp', () => {
  it('Kachel unter der Kamera und Nachbarn scharf, ferne nicht', () => {
    const want = wantSharp(TILES, 0, 0, none);
    TILES.forEach((t, i) => expect(want[i]).toBe(tileDistance(t, 0, 0) < SHARP_DISTANCE));
    expect(want.filter(Boolean).length).toBeGreaterThan(0);
    expect(want.filter(Boolean).length).toBeLessThanOrEqual(12); // statt aller 36
  });

  it('Spielraum: was schon scharf ist, bleibt es bis SHARP_DISTANCE + SHARP_KEEP', () => {
    const t = TILES[0];
    const x = t.maxX + SHARP_DISTANCE + SHARP_KEEP / 2; // zwischen den Grenzen, rechts neben der Kachel
    const z = (t.minZ + t.maxZ) / 2;
    const i = 0;
    expect(wantSharp([t], x, z, [false])[i]).toBe(false); // nicht neu laden
    expect(wantSharp([t], x, z, [true])[i]).toBe(true); // nicht freigeben
    expect(wantSharp([t], x + SHARP_KEEP, z, [true])[i]).toBe(false); // weiter weg: freigeben
  });

  it('jede Kachel hat Vorschau und scharfes Bild', () => {
    for (const t of TILES) {
      expect(t.small.url).toBeTruthy();
      expect(t.sharp.url).toBeTruthy();
    }
  });
});

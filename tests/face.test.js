// Gesicht (Task 37): jede Form jedes Teils hat einen Namen und laesst sich zeichnen; Maske zeigt den Anzug-Kopf.
import { describe, it, expect } from 'vitest';
import { FACE_PARTS, normalizeAvatar } from '../src/game/avatar.js';
import { PART_NAMES, drawFace, masked } from '../src/world/face.js';

// Zeichenflaeche, die nur mitzaehlt (keine echte Canvas in Node)
function recorder() {
  const calls = { count: 0 };
  return new Proxy(calls, { get: (t, k) => (k in t ? t[k] : () => { t.count++; }), set: (t, k, v) => { t[k] = v; return true; } });
}

describe('Gesicht', () => {
  it('Namen fuer alle Formen', () => {
    for (const [k, n] of Object.entries(FACE_PARTS)) expect(PART_NAMES[k], k).toHaveLength(n);
  });

  it('jede Form laesst sich zeichnen', () => {
    for (const [k, n] of Object.entries(FACE_PARTS)) {
      for (let i = 0; i < n; i++) {
        const g = recorder();
        drawFace(g, normalizeAvatar({ face: { [k]: i } }));
        expect(g.count, `${k} ${i}`).toBeGreaterThan(5);
      }
    }
  });

  it('Standard und Bots tragen Maske, sonst Gesicht', () => {
    expect(masked(normalizeAvatar(null))).toBe(true);
    expect(masked(normalizeAvatar({ face: { extra: 1 } }))).toBe(false);
  });
});

describe('Gesichtszeichnung (Task 124)', () => {
  it('liegt auf der vorderen Kopfhaelfte, Haut ringsum, nicht gespiegelt', async () => {
    const { placeFaceDrawing, VISIBLE, FACE_GUIDE } = await import('../src/world/face.js');
    const calls = [];
    const g = { fillRect: (...a) => calls.push(['fill', ...a]), drawImage: (...a) => calls.push(['img', ...a.slice(1)]), set fillStyle(v) { calls.push(['style', v]); } };
    placeFaceDrawing(g, {}, '#e2b48c');
    expect(calls).toContainEqual(['fill', 0, 0, 512, 256]);
    // linke Haelfte (u 0 bis 0,5), Breite nicht negativ; Hoehe nur der sichtbare Kopfteil (Task 134)
    expect(calls).toContainEqual(['img', 0, 0, 256, 256 * VISIBLE]);
    // Blattpunkt -> Kopfpunkt: Augen und Mund der Hilfslinien landen dort, wo drawFace sie malt
    expect(FACE_GUIDE.eyeY * VISIBLE * 256).toBeCloseTo(256 * 0.47, 5);
    expect(FACE_GUIDE.mouthY * VISIBLE * 256).toBeLessThan(0.68 * 256); // Mund liegt im sichtbaren Teil
    expect(VISIBLE).toBeLessThanOrEqual(0.7); // Blattende liegt hoechstens knapp unter dem Rumpfrand (Messung Task 134)
  });
});

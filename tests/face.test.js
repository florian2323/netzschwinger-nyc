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

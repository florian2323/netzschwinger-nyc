// Zeichenblatt (Task 74): Striche, Rueckgaengig, Leeren, Radierer und die Groessengrenze der Zeichnung.
import { describe, it, expect } from 'vitest';
import { createSheetModel, paintStrokes, exportPng, SHEET_SIZE, COLORS, WIDTHS } from '../src/ui/zeichenblatt.js';
import { MAX_DRAWING_CHARS, normalizeAvatar, DEFAULT_AVATAR } from '../src/game/avatar.js';

// Attrappe eines 2D-Kontexts: merkt sich die Aufrufe
const fakeCanvas = (pngLength = 100) => {
  const calls = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => calls.push([k, ...a])), set: (t, k, v) => { t[k] = v; calls.push(['set', k, v]); return true; } });
  return { width: 0, height: 0, calls, getContext: () => ctx, toDataURL() { return 'data:image/png;base64,' + 'A'.repeat(pngLength * this.width / 256); } };
};

describe('Zeichenblatt', () => {
  it('Striche, Rueckgaengig und Leeren', () => {
    const m = createSheetModel();
    expect(m.isEmpty()).toBe(true);
    m.begin(COLORS[2], WIDTHS[1], 0.1, 0.2);
    m.add(0.3, 0.4);
    m.begin(COLORS[6], WIDTHS[0], 0.5, 0.5);
    expect(m.strokes.length).toBe(2);
    expect(m.strokes[0].pts).toEqual([[0.1, 0.2], [0.3, 0.4]]);
    m.undo();
    expect(m.strokes.length).toBe(1);
    m.undo(); m.undo(); // zu oft rueckgaengig: bleibt leer
    expect(m.isEmpty()).toBe(true);
    m.begin('#111111', 4, 0, 0); m.clear();
    expect(m.isEmpty()).toBe(true);
  });

  it('Punkte ausserhalb des Blatts werden an den Rand gelegt', () => {
    const m = createSheetModel();
    m.begin('#111111', 4, -0.5, 1.7);
    expect(m.strokes[0].pts[0]).toEqual([0, 1]);
  });

  it('Radierer loescht (destination-out), Farbe malt; ein einzelner Punkt wird ein Kreis', () => {
    const c = fakeCanvas();
    const m = createSheetModel();
    m.begin('#e53935', 9, 0.5, 0.5); // nur Punkt
    m.begin(null, 18, 0.1, 0.1); m.add(0.9, 0.9);
    paintStrokes(c.getContext('2d'), m.strokes);
    const ops = c.calls.filter((x) => x[0] === 'set' && x[1] === 'globalCompositeOperation').map((x) => x[2]);
    expect(ops).toEqual(['source-over', 'destination-out', 'source-over']);
    expect(c.calls.some((x) => x[0] === 'arc')).toBe(true);
    expect(c.calls.some((x) => x[0] === 'lineTo')).toBe(true);
  });

  it('leeres Blatt ergibt keine Zeichnung; zu grosses Bild wird kleiner neu gerechnet; hoffnungslos gross: keine', () => {
    expect(exportPng([], null, () => fakeCanvas())).toBeNull();
    const m = createSheetModel();
    m.begin('#111111', 4, 0.5, 0.5);
    const sizes = [];
    const url = exportPng(m.strokes, null, () => { const c = fakeCanvas(MAX_DRAWING_CHARS * 1.5); sizes.push(c); return c; });
    expect(url.length).toBeLessThanOrEqual(MAX_DRAWING_CHARS);
    expect(sizes.length).toBeGreaterThan(1);
    expect(sizes[0].width).toBe(SHEET_SIZE);
    expect(exportPng(m.strokes, null, () => fakeCanvas(MAX_DRAWING_CHARS * 100))).toBeNull();
  });

  it('die Zeichnung aus dem Blatt wird vom Avatar angenommen', () => {
    const m = createSheetModel();
    m.begin('#111111', 4, 0.5, 0.5);
    const url = exportPng(m.strokes, null, () => fakeCanvas());
    const a = normalizeAvatar({ ...DEFAULT_AVATAR, drawing: { face: url, suit: null } });
    expect(a.drawing.face).toBe(url);
  });
});

// Avatar-Daten (Task 36): Speichern und Laden ergeben denselben Avatar, Kaputtes faellt auf den Standard zurueck,
// die Bot-Designs sind fertige Avatare mit ihrem bisherigen Anzug.
import { describe, it, expect } from 'vitest';
import { DEFAULT_AVATAR, STORAGE_KEY, loadAvatar, saveAvatar, normalizeAvatar, MAX_DRAWING_CHARS } from '../src/game/avatar.js';
import { botAvatar, BOT_STYLES } from '../src/world/figure.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };

describe('Avatar', () => {
  it('Speichern und Laden ergeben denselben Avatar', () => {
    const store = memory();
    const mine = normalizeAvatar({
      face: { eyes: 3, brows: 1, nose: 2, mouth: 5, hair: 4, extra: 2 },
      colors: { skin: '#8d5524', hair: '#ffcc00', eyes: '#00aa55' },
      body: { height: 1.1, build: 1.25 },
      suit: { base: '#112233', mark: '#ffffff', pattern: 'plain', ends: '#000000', visor: '#ff00ff' },
    });
    saveAvatar(mine, store);
    expect(loadAvatar(store)).toEqual(mine);
  });

  it('nichts gespeichert, kaputtes JSON oder fremde Werte: Standard, Feld fuer Feld', () => {
    expect(loadAvatar(memory())).toEqual(DEFAULT_AVATAR);
    const store = memory();
    store.setItem(STORAGE_KEY, '{kaputt');
    expect(loadAvatar(store)).toEqual(DEFAULT_AVATAR);
    store.setItem(STORAGE_KEY, JSON.stringify({ face: { eyes: 99, mouth: 2 }, colors: { skin: 'rot' }, body: { height: 5 }, suit: { pattern: 'logo' }, evil: '<script>' }));
    const a = loadAvatar(store);
    expect(a.face.eyes).toBe(0); // ausserhalb der Formen
    expect(a.face.mouth).toBe(2); // gueltiges bleibt
    expect(a.colors.skin).toBe(DEFAULT_AVATAR.colors.skin);
    expect(a.body.height).toBe(1.15); // auf die Grenze
    expect(a.suit.pattern).toBe(DEFAULT_AVATAR.suit.pattern);
    expect(a.evil).toBeUndefined();
  });

  it('Bot-Designs sind fertige Avatare mit ihrem Anzug', () => {
    expect(botAvatar('b').suit).toMatchObject({ base: '#c8202a', mark: '#f4f4f4', pattern: 'stripes', ends: '#1d3fa8', visor: '#bfe6ff' });
    for (const k of BOT_STYLES) expect(normalizeAvatar(botAvatar(k))).toEqual(botAvatar(k));
  });

  it('Zeichnungen: gueltige bleibt, zu grosse oder kaputte ergibt keine', () => {
    const ok = 'data:image/png;base64,iVBORw0KGgo=';
    const a = normalizeAvatar({ drawing: { face: ok, suit: 'data:image/png;base64,' + 'A'.repeat(MAX_DRAWING_CHARS) } });
    expect(a.drawing.face).toBe(ok);
    expect(a.drawing.suit).toBeNull(); // zu gross
    const b = normalizeAvatar({ drawing: { face: 'javascript:alert(1)', suit: 'data:image/svg+xml;base64,AAAA' } });
    expect(b.drawing).toEqual({ face: null, suit: null, back: null });
    expect(normalizeAvatar({ drawing: { face: 5 } }).drawing.face).toBeNull();
    const store = memory();
    saveAvatar(a, store);
    expect(loadAvatar(store).drawing.face).toBe(ok);
  });
});

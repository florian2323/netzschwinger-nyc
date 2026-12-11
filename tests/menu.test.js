// Streckenwahl im Menue (Task 59): freies Schwingen ist Standard, „Weiter“ ohne neue Wahl startet nichts neu.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { createChoice, createMenu, createShotHint, FREE, KEYS, TOUCH_NOTE } from '../src/ui/menu.js';

describe('Streckenwahl', () => {
  it('Standard ist freies Schwingen: Spielen ohne Wahl startet kein Rennen', () => {
    const choice = createChoice();
    expect(choice.picked).toBe(FREE);
    expect(choice.take()).toBeNull();
  });

  it('meldet eine neue Wahl genau einmal', () => {
    const choice = createChoice();
    choice.pick('kurz');
    expect(choice.take()).toBe('kurz');
    expect(choice.take()).toBeNull(); // Maus nicht gefangen, nochmal „Weiter“
  });

  it('Pause zeigt, was laeuft; dieselbe Strecke laeuft weiter, eine andere oder frei wird gemeldet', () => {
    const choice = createChoice();
    choice.sync('midtown'); // mit T gestartet
    expect(choice.picked).toBe('midtown');
    choice.pick('kurz');
    choice.pick('midtown');
    expect(choice.take()).toBeNull();
    choice.pick(FREE);
    expect(choice.take()).toBe(FREE);
  });
});

describe('Erster Hinweis (Task 230)', () => {
  afterEach(() => vi.unstubAllGlobals());
  const page = () => vi.stubGlobal('document', { createElement: () => ({ style: {} }), body: { appendChild() {} } });
  const memory = () => {
    const data = new Map();
    return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  };

  it('erscheint ohne Eintrag im Spiel, nach dem ersten Schuss nie wieder', () => {
    page();
    const storage = memory();
    const first = createShotHint(storage);
    expect(first.visible).toBe(false); // noch nicht im Spiel
    first.show(true);
    expect(first.visible).toBe(true);
    first.shot();
    expect(first.visible).toBe(false);
    first.show(true); // nach Pause weiter
    expect(first.visible).toBe(false);
    const later = createShotHint(storage); // neuer Seitenaufruf
    later.show(true);
    expect(later.visible).toBe(false);
  });
});

describe('Tastentafel (Task 230)', () => {
  const code = ['../src/player/controls.js', '../src/main.js']
    .map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  const used = (c) => (c.startsWith('button ') ? code.includes(`e.button === ${c.slice(7)}`)
    : c === 'ctrlKey' ? code.includes('e.button === 0 && e.ctrlKey') : code.includes(`'${c}'`));

  it('jede Taste der Tafel ist im Code belegt', () => {
    for (const row of KEYS) for (const c of row.codes) expect(used(c), `${row.keys}: ${c}`).toBe(true);
  });
});

describe('Ohne Maus (Task 237)', () => {
  afterEach(() => vi.unstubAllGlobals());
  // Menue mit nachgestellter Seite aufbauen und alle Texte einsammeln
  const texts = (fine) => {
    const made = [];
    const element = () => {
      const el = { style: {}, append() {}, replaceChildren() {}, setAttribute() {}, addEventListener() {} };
      made.push(el);
      return el;
    };
    vi.stubGlobal('document', { createElement: element, body: { appendChild() {} } });
    vi.stubGlobal('matchMedia', (query) => ({ matches: query === '(pointer: fine)' && fine }));
    createMenu({ onPlay() {} });
    return made.map((el) => el.textContent);
  };

  it('Hinweis nur ohne feinen Zeiger', () => {
    expect(texts(false)).toContain(TOUCH_NOTE);
    expect(texts(true)).not.toContain(TOUCH_NOTE);
  });
});

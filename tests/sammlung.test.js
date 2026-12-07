// Sammlung gemalter Zeichnungen (Task 159): bleibt nach Neuladen, Auswahl setzt genau die gewaehlte auf die Figur,
// neue Zeichnungen ueberschreiben nichts, voller Speicher wird gemeldet.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { addDrawing, loadCollection, COLLECTION_KEY } from '../src/game/avatar.js';
import { createSheetUI } from '../src/ui/zeichenblatt.js';

const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const png = (name) => `data:image/png;base64,${name}`;

// Gerade so viel DOM, wie das Zeichenblatt braucht; texts() sammelt alle sichtbaren Texte
function element() {
  const ctx = new Proxy({}, { get: (t, k) => t[k] ?? (() => {}), set: (t, k, v) => { t[k] = v; return true; } });
  return {
    style: {}, children: [], textContent: '',
    append(...c) { this.children.push(...c); },
    replaceChildren(...c) { this.children = c; },
    handlers: {},
    addEventListener(type, fn) { this.handlers[type] = fn; },
    getContext: () => ctx,
    toDataURL: () => png('NEU'),
  };
}
const texts = (el) => [el.textContent, ...el.children.flatMap(texts)];

describe('Sammlung der Zeichnungen', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memory());
    vi.stubGlobal('document', { createElement: element });
    vi.stubGlobal('Image', class {});
  });
  afterEach(() => vi.unstubAllGlobals());

  const sheet = () => {
    const onChange = vi.fn();
    const ui = createSheetUI({ onChange, onTarget() {} });
    return { ui, onChange };
  };

  it('drei gespeicherte Gesichter bleiben nach Neuladen alle erhalten, Anzug getrennt', () => {
    for (const n of ['AAAA', 'BBBB', 'CCCC']) expect(addDrawing('face', png(n))).toBe(true);
    addDrawing('face', png('AAAA')); // doppelt speichern legt nichts Zweites an
    expect(loadCollection()).toEqual({ face: [png('AAAA'), png('BBBB'), png('CCCC')], suit: [], back: [] });
  });

  it('Auswahl des zweiten setzt genau dieses auf die Figur und laesst die Sammlung stehen', () => {
    for (const n of ['AAAA', 'BBBB', 'CCCC']) addDrawing('face', png(n));
    const { ui, onChange } = sheet();
    ui.reset({ face: null, suit: null });
    ui.pick(1);
    expect(onChange).toHaveBeenLastCalledWith('face', png('BBBB'));
    expect(loadCollection().face).toHaveLength(3);
  });

  it('eine neue Zeichnung ueberschreibt keine gespeicherte', () => {
    addDrawing('face', png('AAAA'));
    const { ui } = sheet();
    ui.reset({ face: png('DDDD'), suit: null });
    ui.save();
    expect(loadCollection().face).toEqual([png('AAAA'), png('DDDD')]);
  });

  it('eine ungespeicherte Zeichnung wird erst beim zweiten Klick ersetzt', () => {
    addDrawing('face', png('AAAA'));
    const { ui, onChange } = sheet();
    ui.reset({ face: png('DDDD'), suit: null });
    ui.pick(0);
    expect(onChange).not.toHaveBeenCalled();
    ui.pick(0);
    expect(onChange).toHaveBeenLastCalledWith('face', png('AAAA'));
  });

  it('voller Speicher ergibt eine Meldung, Gespeichertes bleibt', () => {
    addDrawing('face', png('AAAA'));
    const stored = localStorage.getItem(COLLECTION_KEY);
    vi.stubGlobal('localStorage', { getItem: () => stored, setItem() { throw new Error('QuotaExceededError'); } });
    const { ui } = sheet();
    ui.reset({ face: png('DDDD'), suit: null });
    ui.save();
    expect(texts(ui.element)).toContain('Speicher voll: nicht gespeichert!');
    expect(loadCollection().face).toEqual([png('AAAA')]);
  });

  it('Hinterkopf (Task 161) kommt als eigenes Blatt in die Sammlung', () => {
    const { ui, onChange } = sheet();
    ui.reset({ face: null, suit: null, back: png('HHHH') });
    ui.setTarget('back');
    ui.save();
    expect(loadCollection()).toEqual({ face: [], suit: [], back: [png('HHHH')] });
    ui.pick(0);
    expect(onChange).toHaveBeenLastCalledWith('back', png('HHHH'));
  });

  it('grosses Blatt (Task 160): derselbe Punkt auf dem Blatt ergibt denselben Strich wie im kleinen', () => {
    const onBig = vi.fn();
    const ui = createSheetUI({ onChange() {}, onTarget() {}, onBig });
    const strichBei = (left, top, side) => {
      ui.canvas.getBoundingClientRect = () => ({ left, top, width: side, height: side });
      ui.canvas.handlers.pointerdown({ preventDefault() {}, clientX: left + side * 0.25, clientY: top + side * 0.75 });
      ui.canvas.handlers.pointerup();
      return ui.model('face').strokes.at(-1);
    };
    const klein = strichBei(900, 500, 300);
    ui.setBig(true);
    expect(onBig).toHaveBeenLastCalledWith(true);
    expect(strichBei(336, 16, 680)).toEqual(klein);
    ui.reset({ face: null, suit: null }); // neu geoeffnet: wieder klein
    expect(onBig).toHaveBeenLastCalledWith(false);
  });
});

// Zeichenblatt (Task 74): freie Striche auf einem quadratischen Blatt, fuer Gesicht oder Anzug (Zeichnung -> avatar.drawing).
// Das Modell (Striche, Rueckgaengig, Leeren, Radierer) braucht kein DOM und ist getestet; Zeichnen und Maus/Finger sind duenn darueber.
import { MAX_DRAWING_CHARS } from '../game/avatar.js';

export const SHEET_SIZE = 256;
export const COLORS = ['#111111', '#ffffff', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#f48fb1', '#6d4c41'];
export const WIDTHS = [4, 9, 18]; // Pixel auf dem 256er Blatt
const MAX_STROKES = 400; // Grenze gegen endloses Wachsen; der aelteste Strich faellt dann weg

// Striche: { color: '#rrggbb' | null (Radierer), width, pts: [[x, y], ...] } mit x, y in 0..1
export function createSheetModel() {
  let strokes = [];
  return {
    get strokes() { return strokes; },
    begin(color, width, x, y) {
      if (strokes.length >= MAX_STROKES) strokes = strokes.slice(1);
      strokes = [...strokes, { color, width, pts: [[clamp(x), clamp(y)]] }];
    },
    add(x, y) { if (strokes.length) strokes[strokes.length - 1].pts.push([clamp(x), clamp(y)]); },
    undo() { strokes = strokes.slice(0, -1); },
    clear() { strokes = []; },
    isEmpty() { return strokes.length === 0; },
  };
}
const clamp = (v) => Math.min(1, Math.max(0, v));

// Striche auf einen 2D-Kontext der Seitenlaenge `size` zeichnen (Radierer loescht bis auf durchsichtig)
export function paintStrokes(ctx, strokes, size = SHEET_SIZE, base = null) {
  ctx.clearRect(0, 0, size, size);
  if (base) ctx.drawImage(base, 0, 0, size, size); // schon gespeicherte Zeichnung als Untergrund
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of strokes) {
    ctx.globalCompositeOperation = s.color ? 'source-over' : 'destination-out';
    ctx.strokeStyle = s.color || '#000';
    ctx.fillStyle = s.color || '#000';
    ctx.lineWidth = (s.width * size) / SHEET_SIZE;
    const [first, ...rest] = s.pts;
    if (!rest.length) { ctx.beginPath(); ctx.arc(first[0] * size, first[1] * size, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); continue; }
    ctx.beginPath();
    ctx.moveTo(first[0] * size, first[1] * size);
    for (const [x, y] of rest) ctx.lineTo(x * size, y * size);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}

// PNG-Data-URL fuer den Avatar; null = leer. Wird das Bild zu gross fuer den Avatar, kleiner neu rechnen.
export function exportPng(strokes, base = null, makeCanvas = () => document.createElement('canvas')) {
  if (!strokes.length && !base) return null;
  for (const size of [SHEET_SIZE, 192, 128, 96]) {
    const c = makeCanvas();
    c.width = c.height = size;
    paintStrokes(c.getContext('2d'), strokes, size, base);
    const url = c.toDataURL('image/png');
    if (url.length <= MAX_DRAWING_CHARS) return url;
  }
  return null;
}

// Das Blatt als Bedienelement: Leinwand, Farben, Dicken, Radierer, Rueckgaengig, Leeren.
// onChange(dataUrlOderNull) bei jedem fertigen Strich. Rueckgabe: { element, setTarget(name, hintergrund), model(name) }.
export function createSheetUI({ onChange, onTarget }) {
  const models = { face: createSheetModel(), suit: createSheetModel() };
  const bases = { face: null, suit: null }; // gespeicherte Zeichnungen als Untergrund (Image)
  let target = 'face';
  let color = COLORS[2];
  let width = WIDTHS[1];
  let eraser = false;
  const root = document.createElement('div');
  root.style.cssText = 'display:flex;flex-direction:column;gap:8px;';
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHEET_SIZE;
  canvas.style.cssText = 'width:100%;max-width:300px;aspect-ratio:1;border-radius:10px;touch-action:none;cursor:crosshair;align-self:center;'
    + 'box-shadow:0 0 0 2px #3a3f55;';
  const ctx = canvas.getContext('2d');
  const btn = (text, fn, css = '') => {
    const b = document.createElement('button');
    b.textContent = text;
    b.style.cssText = 'padding:6px 10px;border:0;border-radius:8px;background:#3a3f55;color:#fff;font:bold 14px sans-serif;cursor:pointer;' + css;
    b.addEventListener('click', (e) => { e.preventDefault(); fn(); });
    return b;
  };
  const row = () => { const r = document.createElement('div'); r.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;align-items:center;'; return r; };

  const redraw = () => paintStrokes(ctx, models[target].strokes, SHEET_SIZE, bases[target]);
  // Ohne Striche bleibt ein Untergrund unveraendert stehen, ohne beides gibt es keine Zeichnung
  const emit = () => {
    redraw();
    const m = models[target];
    onChange(target, m.isEmpty() && bases[target] ? bases[target].src : exportPng(m.strokes, bases[target]));
  };

  const targets = row();
  const tBtns = {};
  for (const [key, text] of [['face', 'Gesicht'], ['suit', 'Anzug']]) tBtns[key] = btn(text, () => api.setTarget(key));
  targets.append(tBtns.face, tBtns.suit);

  const colorRow = row();
  const swatches = [];
  for (const c of COLORS) {
    const s = btn('', () => { color = c; eraser = false; mark(); }, `width:28px;height:28px;padding:0;background:${c};`);
    swatches.push([s, c]);
    colorRow.append(s);
  }
  const toolRow = row();
  const wBtns = WIDTHS.map((w) => btn('', () => { width = w; mark(); },
    `width:36px;height:28px;display:flex;align-items:center;justify-content:center;`));
  wBtns.forEach((b, i) => { const dot = document.createElement('i'); const d = 4 + i * 5; dot.style.cssText = `width:${d}px;height:${d}px;border-radius:50%;background:#fff;`; b.append(dot); });
  const eraserBtn = btn('Radierer', () => { eraser = !eraser; mark(); });
  const undoBtn = btn('Rückgängig', () => { models[target].undo(); emit(); });
  const clearBtn = btn('Leeren', () => { models[target].clear(); bases[target] = null; emit(); }); // auch die gespeicherte Zeichnung
  toolRow.append(...wBtns, eraserBtn, undoBtn, clearBtn);

  function mark() {
    for (const [s, c] of swatches) s.style.outline = !eraser && c === color ? '3px solid #fff' : 'none';
    wBtns.forEach((b, i) => { b.style.outline = WIDTHS[i] === width ? '3px solid #fff' : 'none'; });
    eraserBtn.style.outline = eraser ? '3px solid #fff' : 'none';
    for (const k of Object.keys(tBtns)) tBtns[k].style.background = k === target ? '#d7262e' : '#3a3f55';
  }

  let drawing = false;
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    drawing = true;
    models[target].begin(eraser ? null : color, width, ...pos(e));
    redraw();
  });
  canvas.addEventListener('pointermove', (e) => { if (drawing) { models[target].add(...pos(e)); redraw(); } });
  const end = () => { if (drawing) { drawing = false; emit(); } };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  root.append(targets, canvas, colorRow, toolRow);
  const api = {
    element: root,
    model: (name) => models[name],
    get target() { return target; },
    setTarget(name) { target = name; mark(); redraw(); onTarget(name); },
    // background: CSS-Farbe hinter dem Blatt (Haut bzw. Anzug), nur zur Ansicht und nicht gespeichert
    background(css) { canvas.style.background = css; },
    // Beim Oeffnen: Striche leeren, gespeicherte Zeichnungen (Data-URL oder null) als Untergrund laden
    reset(saved) {
      for (const k of ['face', 'suit']) {
        models[k].clear();
        bases[k] = null;
        if (saved[k]) { const img = new Image(); img.onload = () => { bases[k] = img; redraw(); }; img.src = saved[k]; }
      }
      redraw();
    },
  };
  mark();
  return api;
}

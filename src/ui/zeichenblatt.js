// Zeichenblatt (Task 74): freie Striche auf einem quadratischen Blatt, fuer Gesicht, Anzug oder Hinterkopf (Zeichnung -> avatar.drawing).
// Das Modell (Striche, Rueckgaengig, Leeren, Radierer) braucht kein DOM und ist getestet; Zeichnen und Maus/Finger sind duenn darueber.
import { MAX_DRAWING_CHARS, addDrawing, loadCollection } from '../game/avatar.js';
import { FACE_GUIDE } from '../world/face.js';

export const SHEET_SIZE = 512; // Pixel des Blatts; 512 statt 256, damit Striche im grossen Feld (Task 160) scharf bleiben
const UNIT = 256; // Strichdicken und Hilfslinien sind auf ein 256er Blatt bezogen
export const COLORS = ['#111111', '#ffffff', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#f48fb1', '#6d4c41'];
export const WIDTHS = [4, 9, 18]; // Pixel auf einem 256er Blatt (UNIT)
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
    ctx.lineWidth = (s.width * size) / UNIT;
    const [first, ...rest] = s.pts;
    if (!rest.length) { ctx.beginPath(); ctx.arc(first[0] * size, first[1] * size, ctx.lineWidth / 2, 0, Math.PI * 2); ctx.fill(); continue; }
    ctx.beginPath();
    ctx.moveTo(first[0] * size, first[1] * size);
    for (const [x, y] of rest) ctx.lineTo(x * size, y * size);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}

// Hilfslinien (Task 107): blasse Linien und Namen, nur zur Ansicht auf einer eigenen Leinwand ueber dem Blatt; sie fliessen
// nie in paintStrokes/exportPng ein und werden darum nicht gespeichert. Koordinaten 0..1 wie die Striche.
export function guides(target) {
  if (target === 'face') {
    const g = FACE_GUIDE;
    return {
      lines: [[g.centerX, 0, g.centerX, 1]],
      ovals: [[g.centerX - g.eyeDx, g.eyeY, 0.06, 0.04], [g.centerX + g.eyeDx, g.eyeY, 0.06, 0.04], [g.centerX, g.mouthY, 0.12, 0.04]],
      labels: [['Augen', 0.02, g.eyeY - 0.07], ['Nase', 0.02, g.noseY + 0.02], ['Mund', 0.02, g.mouthY + 0.07], ['oben', 0.5, 0.05]],
    };
  }
  if (target === 'back') return { lines: [[0.5, 0, 0.5, 1]], ovals: [], labels: [['oben', 0.5, 0.05], ['links', 0.02, 0.5], ['rechts', 0.98, 0.5]] };
  // Anzug: linke Haelfte Vorderseite, rechte Rueckseite; Arme und Beine tragen denselben Streifen, einmal rundherum
  return { lines: [[0.5, 0, 0.5, 1], [0.25, 0, 0.25, 1], [0.75, 0, 0.75, 1]], ovals: [], labels: [['Vorne', 0.25, 0.05], ['Hinten', 0.75, 0.05], ['Mitte', 0.25, 0.97], ['Mitte', 0.75, 0.97]] };
}
export function paintGuides(ctx, target, size = SHEET_SIZE) {
  const gd = guides(target);
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = (1.5 * size) / UNIT;
  ctx.setLineDash([(5 * size) / UNIT, (5 * size) / UNIT]);
  for (const [x1, y1, x2, y2] of gd.lines) { ctx.beginPath(); ctx.moveTo(x1 * size, y1 * size); ctx.lineTo(x2 * size, y2 * size); ctx.stroke(); }
  for (const [x, y, rx, ry] of gd.ovals) { ctx.beginPath(); ctx.ellipse(x * size, y * size, rx * size, ry * size, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.font = `${Math.round(size / 20)}px sans-serif`;
  ctx.textBaseline = 'middle';
  for (const [t, x, y] of gd.labels) { ctx.textAlign = x === 0.02 ? 'left' : x === 0.98 ? 'right' : 'center'; ctx.fillText(t, x * size, y * size); }
}

// PNG-Data-URL fuer den Avatar; null = leer. Wird das Bild zu gross fuer den Avatar, kleiner neu rechnen.
export function exportPng(strokes, base = null, makeCanvas = () => document.createElement('canvas')) {
  if (!strokes.length && !base) return null;
  for (const size of [SHEET_SIZE, 384, 256, 192, 128, 96]) {
    const c = makeCanvas();
    c.width = c.height = size;
    paintStrokes(c.getContext('2d'), strokes, size, base);
    const url = c.toDataURL('image/png');
    if (url.length <= MAX_DRAWING_CHARS) return url;
  }
  return null;
}

// Was nach einem Strich gespeichert wird (Task 136): das neue Bild; wird es auch klein nicht angenommen, bleibt die
// bisher gespeicherte Zeichnung stehen, statt still zu "keine Zeichnung" zu werden. Leeres Blatt ohne Untergrund = null.
export function drawingToSave(strokes, base, previous, makeCanvas) {
  const url = exportPng(strokes, base, makeCanvas);
  return url === null && (strokes.length || base) ? previous ?? null : url;
}

// Das Blatt als Bedienelement: Leinwand, Farben, Dicken, Radierer, Rueckgaengig, Leeren.
// Darunter die Sammlung (Task 159): Speichern, Vorschaubilder, Klick legt eine gespeicherte Zeichnung auf die Figur.
// onChange(blatt, dataUrlOderNull) bei jedem fertigen Strich und jeder Auswahl. Rueckgabe: { element, setTarget(name), model(name), save(), pick(i), setBig(an) }.
// Gross malen (Task 160): dasselbe Blatt fast bildschirmfuellend, links bleibt FIGURE_SHARE der Breite fuer die Figur (onBig).
export const FIGURE_SHARE = 25; // Prozent
export function createSheetUI({ onChange, onTarget, onBig = () => {} }) {
  const models = { face: createSheetModel(), suit: createSheetModel(), back: createSheetModel() };
  const lastSaved = { face: null, suit: null, back: null }; // zuletzt gespeicherte Data-URL je Blatt
  const bases = { face: null, suit: null, back: null }; // gespeicherte Zeichnungen als Untergrund (Image)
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
  // Hilfslinien liegen auf einer zweiten Leinwand darueber (nicht im Export, lassen Mausereignisse durch)
  const hint = document.createElement('canvas');
  hint.width = hint.height = SHEET_SIZE;
  hint.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:10px;';
  const hintCtx = hint.getContext('2d');
  const stage = document.createElement('div');
  stage.style.cssText = 'position:relative;width:100%;max-width:300px;align-self:center;';
  canvas.style.maxWidth = 'none';
  canvas.style.display = 'block';
  stage.append(canvas, hint);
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
    lastSaved[target] = m.isEmpty() && bases[target] ? bases[target].src : drawingToSave(m.strokes, bases[target], lastSaved[target]);
    onChange(target, lastSaved[target]);
    warned = null;
    say('');
    listThumbs();
  };

  const targets = row();
  const tBtns = {};
  for (const [key, text] of [['face', 'Gesicht'], ['suit', 'Anzug'], ['back', 'Hinterkopf']]) tBtns[key] = btn(text, () => api.setTarget(key));
  let big = false;
  const bigBtn = btn('Groß malen', () => api.setBig(!big), 'margin-left:auto;background:#1e88e5;');
  targets.append(tBtns.face, tBtns.suit, tBtns.back, bigBtn);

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
  const clearBtn = btn('Leeren', () => { models[target].clear(); bases[target] = null; emit(); }); // auch die Zeichnung auf der Figur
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

  const saveRow = row();
  const message = document.createElement('span');
  message.style.cssText = 'font-size:13px;';
  saveRow.append(btn('Zeichnung speichern', () => api.save()), message);
  const thumbs = row();
  let backdrop = '';
  let warned = null; // Auswahl, die erst beim zweiten Klick eine ungespeicherte Zeichnung ersetzt
  const say = (text) => { message.textContent = text; };
  const listThumbs = () => {
    thumbs.replaceChildren(...loadCollection()[target].map((url, i) => {
      const b = btn('', () => api.pick(i), 'width:56px;height:56px;padding:0;overflow:hidden;');
      b.style.background = backdrop;
      b.style.outline = url === lastSaved[target] ? '3px solid #fff' : 'none';
      const img = document.createElement('img');
      img.src = url;
      img.alt = `Zeichnung ${i + 1}`;
      img.style.cssText = 'width:100%;height:100%;display:block;';
      b.append(img);
      return b;
    }));
  };
  const loadBase = (k, url) => {
    lastSaved[k] = url;
    bases[k] = null;
    if (!url) return;
    const img = new Image();
    img.onload = () => { if (lastSaved[k] !== url) return; bases[k] = img; redraw(); };
    img.src = url;
  };

  root.append(targets, stage, colorRow, toolRow, saveRow, thumbs);
  const SMALL = root.style.cssText;
  const side = `min(calc(100vh - 6px), calc(${100 - FIGURE_SHARE}vw - 280px))`; // Seitenlaenge des grossen Blatts
  const layout = () => {
    root.style.cssText = big
      ? `position:fixed;left:${FIGURE_SHARE}%;right:0;top:0;bottom:0;z-index:1;padding:3px;box-sizing:border-box;overflow:auto;background:#141a3a;`
        + `display:grid;grid-template-columns:${side} minmax(0,1fr);grid-template-rows:repeat(5,auto) 1fr;gap:8px 16px;align-content:start;`
      : SMALL;
    stage.style.cssText = big
      ? `position:relative;width:${side};height:${side};grid-column:1;grid-row:1 / span 6;`
      : 'position:relative;width:100%;max-width:300px;align-self:center;';
    for (const el of [targets, colorRow, toolRow, saveRow, thumbs]) el.style.gridColumn = big ? '2' : '';
    bigBtn.textContent = big ? 'Klein' : 'Groß malen';
  };
  const api = {
    element: root,
    canvas,
    setBig(on) { big = on; layout(); onBig(on); },
    model: (name) => models[name],
    get target() { return target; },
    setTarget(name) { target = name; warned = null; say(''); mark(); redraw(); paintGuides(hintCtx, name); onTarget(name); listThumbs(); },
    save() {
      const url = lastSaved[target];
      if (!url) say('Erst etwas malen.');
      else say(addDrawing(target, url) ? 'Gespeichert.' : 'Speicher voll: nicht gespeichert!');
      listThumbs();
    },
    pick(i) {
      const saved = loadCollection()[target];
      const url = saved[i];
      if (!url) return;
      const current = lastSaved[target];
      if (current && !saved.includes(current) && warned !== url) {
        warned = url;
        say('Deine Zeichnung ist nicht gespeichert. Nochmal klicken ersetzt sie.');
        return;
      }
      warned = null;
      say('');
      models[target].clear();
      loadBase(target, url);
      redraw();
      onChange(target, url);
      listThumbs();
    },
    // background: CSS-Farbe hinter dem Blatt (Haut bzw. Anzug), nur zur Ansicht und nicht gespeichert
    background(css) { canvas.style.background = css; backdrop = css; listThumbs(); },
    // Beim Oeffnen: Striche leeren, gespeicherte Zeichnungen (Data-URL oder null) als Untergrund laden
    reset(saved) {
      api.setBig(false);
      for (const k of Object.keys(models)) {
        models[k].clear();
        loadBase(k, saved[k] ?? null);
      }
      warned = null;
      say('');
      listThumbs();
      redraw();
      paintGuides(hintCtx, target);
    },
  };
  mark();
  paintGuides(hintCtx, target);
  return api;
}

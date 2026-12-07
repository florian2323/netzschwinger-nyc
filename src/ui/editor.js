// Avatar-Editor (Florian, Tasks 37a/37/38): Figur gross und langsam drehend in einer eigenen kleinen 3D-Ansicht, daneben eine
// Leiste fuer Teile und Farben. „Fertig“ speichert und geht zurueck ins Menue, „Abbrechen“ verwirft.
// Die Leiste fuellen Task 37 (Gesicht) und 38 (Koerper) ueber addSection.
import * as THREE from 'three';
import { createFigure } from '../world/figure.js';
import { loadAvatar, saveAvatar, FACE_PARTS, PATTERNS } from '../game/avatar.js';
import { PART_NAMES, masked } from '../world/face.js';
import { createSheetUI, FIGURE_SHARE } from './zeichenblatt.js';

const BUTTON = 'flex:1;padding:12px 0;border:0;border-radius:10px;font:bold 18px sans-serif;color:#fff;cursor:pointer;';
const SWAY = 0.6; // rad: schwenkt so weit um die Vorderseite (ganz herum sah man das Gesicht nur ein Viertel der Zeit)
const SWAY_SPEED = 0.7; // 1/s
const PART_LABELS = { extra: 'Kopf', hair: 'Haare', eyes: 'Augen', brows: 'Brauen', nose: 'Nase', mouth: 'Mund' };
const COLOR_LABELS = { skin: 'Haut', hair: 'Haarfarbe', eyes: 'Augenfarbe' };
const ROW = 'display:flex;align-items:center;gap:10px;';
const ARROW = 'width:36px;height:36px;border:0;border-radius:8px;background:#3a3f55;color:#fff;font:bold 18px sans-serif;cursor:pointer;';

// onClose(saved): nach Fertig (true) oder Abbrechen (false)
export function createEditor({ onClose }) {
  const root = document.createElement('div');
  root.style.cssText = 'position:fixed;inset:0;display:none;z-index:11;background:linear-gradient(160deg,#141a3a,#2a1830);'
    + 'font-family:sans-serif;color:#fff;';
  const view = document.createElement('canvas');
  view.style.cssText = 'position:absolute;left:0;top:0;width:60%;height:100%;';
  const side = document.createElement('div');
  side.style.cssText = 'position:absolute;right:0;top:0;width:40%;height:100%;box-sizing:border-box;padding:28px;'
    + 'display:flex;flex-direction:column;gap:14px;background:rgba(10,12,28,0.7);';
  const title = document.createElement('h2');
  title.textContent = 'Avatar gestalten';
  title.style.cssText = 'margin:0;font:900 28px sans-serif;';
  const sections = document.createElement('div');
  sections.style.cssText = 'flex:1;overflow:auto;display:flex;flex-direction:column;gap:12px;';
  const empty = document.createElement('p');
  empty.textContent = 'Gesicht und Körper folgen.';
  empty.style.cssText = 'opacity:0.6;margin:0;';
  sections.append(empty);
  const buttons = document.createElement('div');
  buttons.style.cssText = 'display:flex;gap:12px;';
  const done = document.createElement('button');
  done.textContent = 'Fertig';
  done.style.cssText = BUTTON + 'background:#d7262e;';
  const cancel = document.createElement('button');
  cancel.textContent = 'Abbrechen';
  cancel.style.cssText = BUTTON + 'background:#3a3f55;';
  buttons.append(cancel, done);
  side.append(title, sections, buttons);
  root.append(view, side);
  document.body.appendChild(root);

  // Eigene kleine Szene fuer die Vorschau; der zweite WebGL-Kontext entsteht erst beim ersten Oeffnen (Kontrolle 2026-12-02)
  let renderer = null;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334466, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  // Kopf gross beim Gesicht (Task 37), ganze Figur beim Koerper (Task 38)
  const VIEWS = { face: [[0, 1.66, 1.15], [0, 1.6, 0]], body: [[0, 1.2, 5.2], [0, 0.95, 0]] };
  let turn = 0; // Hinterkopf malen (Task 161): Figur zeigt den Ruecken
  const view3d = (name) => { turn = name === 'back' ? Math.PI : 0; const [p, l] = VIEWS[name === 'back' ? 'face' : name]; camera.position.set(...p); camera.lookAt(...l); };
  view3d('face');
  let avatar = null;
  let figure = null;
  let running = false;
  let last = 0;

  function rebuild() {
    if (figure) scene.remove(figure);
    figure = createFigure(avatar);
    scene.add(figure);
  }
  function frame(now) {
    if (!running) return;
    if (!last) last = now; // Beginn des Schwenks: vorn
    figure.rotation.y = turn + SWAY * Math.sin(((now - last) / 1000) * SWAY_SPEED);
    const w = view.clientWidth;
    const h = view.clientHeight;
    if (view.width !== w || view.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.zoom = Math.min(1, camera.aspect / 0.8); // schmale Spalte beim grossen Malen (Task 160): Figur ganz im Bild
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function close(saved) {
    if (saved) saveAvatar(avatar);
    running = false;
    root.style.display = 'none';
    onClose(saved);
  }
  done.addEventListener('click', () => close(true));
  cancel.addEventListener('click', () => close(false));

  // Gesicht (Task 37): je Teil Formen durchklicken, dazu Farben
  const faceBox = document.createElement('div');
  faceBox.style.cssText = 'display:flex;flex-direction:column;gap:8px;';
  const faceHead = document.createElement('h3');
  faceHead.textContent = 'Gesicht';
  faceHead.style.cssText = 'margin:0 0 4px;font:bold 18px sans-serif;';
  faceBox.append(faceHead);
  const refresh = [];
  for (const key of Object.keys(PART_LABELS)) {
    const row = document.createElement('div');
    row.style.cssText = ROW;
    const label = document.createElement('span');
    label.textContent = PART_LABELS[key];
    label.style.cssText = 'width:80px;opacity:0.8;';
    const prev = document.createElement('button');
    prev.textContent = '‹';
    prev.style.cssText = ARROW;
    const name = document.createElement('span');
    name.style.cssText = 'flex:1;text-align:center;font-weight:bold;';
    const next = document.createElement('button');
    next.textContent = '›';
    next.style.cssText = ARROW;
    const step = (d) => {
      const n = FACE_PARTS[key];
      avatar = { ...avatar, face: { ...avatar.face, [key]: (avatar.face[key] + d + n) % n } };
      view3d('face');
      rebuild();
      update();
    };
    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    refresh.push(() => { name.textContent = PART_NAMES[key][avatar.face[key]]; });
    row.append(label, prev, name, next);
    faceBox.append(row);
  }
  for (const key of Object.keys(COLOR_LABELS)) {
    const row = document.createElement('label');
    row.style.cssText = ROW;
    const label = document.createElement('span');
    label.textContent = COLOR_LABELS[key];
    label.style.cssText = 'width:80px;opacity:0.8;';
    const input = document.createElement('input');
    input.type = 'color';
    input.style.cssText = 'flex:1;height:32px;border:0;background:none;cursor:pointer;';
    input.addEventListener('input', () => { avatar = { ...avatar, colors: { ...avatar.colors, [key]: input.value } }; view3d('face'); rebuild(); });
    refresh.push(() => { input.value = avatar.colors[key]; });
    row.append(label, input);
    faceBox.append(row);
  }
  // Koerper (Task 38): Groesse, Statur, Muster, Farben des Anzugs
  const bodyBox = document.createElement('div');
  bodyBox.style.cssText = 'display:flex;flex-direction:column;gap:8px;margin-top:10px;';
  const bodyHead = document.createElement('h3');
  bodyHead.textContent = 'Körper';
  bodyHead.style.cssText = faceHead.style.cssText;
  bodyBox.append(bodyHead);
  const labelled = (text, el) => {
    const row = document.createElement('label');
    row.style.cssText = ROW;
    const label = document.createElement('span');
    label.textContent = text;
    label.style.cssText = 'width:80px;opacity:0.8;';
    row.append(label, el);
    bodyBox.append(row);
  };
  const setBody = (change) => { avatar = { ...avatar, ...change(avatar) }; view3d('body'); rebuild(); };
  for (const [key, text, lo, hi] of [['height', 'Größe', 0.85, 1.15], ['build', 'Statur', 0.8, 1.3]]) {
    const range = document.createElement('input');
    range.type = 'range';
    range.min = lo; range.max = hi; range.step = 0.01;
    range.style.cssText = 'flex:1;';
    range.addEventListener('input', () => setBody((a) => ({ body: { ...a.body, [key]: Number(range.value) } })));
    refresh.push(() => { range.value = avatar.body[key]; });
    labelled(text, range);
  }
  const patternNames = { zigzag: 'Zickzack', stripes: 'Streifen', hex: 'Waben', plain: 'Uni' };
  const patternRow = document.createElement('div');
  patternRow.style.cssText = ROW + 'flex:1;';
  const pPrev = document.createElement('button'); pPrev.textContent = '‹'; pPrev.style.cssText = ARROW;
  const pName = document.createElement('span'); pName.style.cssText = 'flex:1;text-align:center;font-weight:bold;';
  const pNext = document.createElement('button'); pNext.textContent = '›'; pNext.style.cssText = ARROW;
  const pStep = (d) => setBody((a) => {
    const i = (PATTERNS.indexOf(a.suit.pattern) + d + PATTERNS.length) % PATTERNS.length;
    return { suit: { ...a.suit, pattern: PATTERNS[i] } };
  });
  pPrev.addEventListener('click', (e) => { e.preventDefault(); pStep(-1); update(); });
  pNext.addEventListener('click', (e) => { e.preventDefault(); pStep(1); update(); });
  refresh.push(() => { pName.textContent = patternNames[avatar.suit.pattern]; });
  patternRow.append(pPrev, pName, pNext);
  labelled('Muster', patternRow);
  for (const [key, text] of [['base', 'Anzug'], ['mark', 'Muster­farbe'], ['ends', 'Hände, Füße'], ['visor', 'Visier']]) {
    const input = document.createElement('input');
    input.type = 'color';
    input.style.cssText = 'flex:1;height:32px;border:0;background:none;cursor:pointer;';
    input.addEventListener('input', () => setBody((a) => ({ suit: { ...a.suit, [key]: input.value } })));
    refresh.push(() => { input.value = avatar.suit[key]; });
    labelled(text, input);
  }
  // Zeichenblatt (Task 74): freie Zeichnung fuer Gesicht oder Anzug, die Figur zeigt sie sofort
  const drawBox = document.createElement('div');
  drawBox.style.cssText = 'display:flex;flex-direction:column;gap:8px;margin-top:10px;';
  const drawHead = document.createElement('h3');
  drawHead.textContent = 'Selbst zeichnen';
  drawHead.style.cssText = faceHead.style.cssText;
  const sheetBackground = (name) => {
    if (name === 'face') return avatar.colors.skin;
    if (name === 'suit' || (masked(avatar) && !avatar.drawing.face)) return avatar.suit.base;
    return avatar.face.hair === 1 || avatar.drawing.face ? avatar.colors.skin : avatar.colors.hair; // was hinten am Kopf zu sehen ist
  };
  const viewFor = (name) => (name === 'suit' ? 'body' : name);
  const sheet = createSheetUI({
    onChange(name, url) {
      avatar = { ...avatar, drawing: { ...avatar.drawing, [name]: url } };
      view3d(viewFor(name));
      rebuild();
    },
    onTarget(name) { view3d(viewFor(name)); sheet.background(sheetBackground(name)); },
    onBig(on) { view.style.width = on ? `${FIGURE_SHARE}%` : '60%'; },
  });
  drawBox.append(drawHead, sheet.element);
  const update = () => { refresh.forEach((f) => f()); sheet.background(sheetBackground(sheet.target)); };
  empty.remove();
  sections.append(faceBox, bodyBox, drawBox);

  return {
    open() {
      view3d('face');
      if (!renderer) { renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, alpha: true }); renderer.setPixelRatio(1); }
      avatar = loadAvatar();
      sheet.reset(avatar.drawing);
      rebuild();
      update();
      root.style.display = 'block';
      running = true;
      last = 0;
      requestAnimationFrame(frame);
    },
    get open_() { return running; },
    get avatar() { return avatar; },
    // Fuer Task 37/38: Abschnitt in der Leiste; change(neuerAvatar) zeichnet die Vorschau neu
    addSection(element) { empty.remove(); sections.append(element); },
    change(next) { avatar = next; rebuild(); },
    sheet, // Testzugang: sheet.model(name).begin/add, sheet.setTarget
  };
}

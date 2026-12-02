// Avatar-Editor (Florian, Tasks 37a/37/38): Figur gross und langsam drehend in einer eigenen kleinen 3D-Ansicht, daneben eine
// Leiste fuer Teile und Farben. „Fertig“ speichert und geht zurueck ins Menue, „Abbrechen“ verwirft.
// Die Leiste fuellen Task 37 (Gesicht) und 38 (Koerper) ueber addSection.
import * as THREE from 'three';
import { createFigure } from '../world/figure.js';
import { loadAvatar, saveAvatar } from '../game/avatar.js';

const BUTTON = 'flex:1;padding:12px 0;border:0;border-radius:10px;font:bold 18px sans-serif;color:#fff;cursor:pointer;';
const SPIN = 0.5; // rad/s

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

  // Eigene kleine Szene fuer die Vorschau
  const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, alpha: true });
  renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334466, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 1.2, 5.2);
  camera.lookAt(0, 0.95, 0);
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
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    figure.rotation.y += SPIN * dt;
    const w = view.clientWidth;
    const h = view.clientHeight;
    if (view.width !== w || view.height !== h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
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

  return {
    open() {
      avatar = loadAvatar();
      rebuild();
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
  };
}

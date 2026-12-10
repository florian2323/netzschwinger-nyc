// Ego-Perspektive: Klick ins Bild sperrt die Maus (Pointer Lock), die Maus dreht den Blick, Esc gibt sie frei.
// WASD liefert die Laufrichtung, solange die Maus gesperrt ist. Linksklick ruft onShoot, Rechtsklick, Ctrl+Klick oder E onRelease, Leertaste onReel.
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export function createControls(camera, canvas, { onShoot, onRelease, onReel }) {
  const controls = new PointerLockControls(camera, canvas);

  const hint = document.createElement('div');
  hint.textContent = 'Klicken zum Umsehen – WASD laufen – Leertaste springen – Linksklick Faden, Leertaste einholen, E oder Rechtsklick lösen – A/D am Seil abbiegen – V eigene Figur sehen – B Bot zuschauen – T Zeitrennen – M Ton aus/an – F9 letzte 20 s Flug speichern – Esc Pause'; // Platzhalter-Text, Gestaltung entscheidet Florian später
  hint.style.cssText = 'position:fixed;inset:auto 0 2rem 0;text-align:center;pointer-events:none;'
    + 'font:16px sans-serif;color:#fff;text-shadow:0 0 4px #000;';
  document.body.appendChild(hint);

  const crosshair = document.createElement('div'); // zeigt, wohin der Faden geht; Platzhalter, Aussehen entscheidet Florian später
  crosshair.style.cssText = 'position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;'
    + 'border-radius:50%;background:#fff;box-shadow:0 0 2px #000;pointer-events:none;';
  document.body.appendChild(crosshair);

  canvas.addEventListener('click', () => controls.lock());
  // Der Klick, der die Maus sperrt, schiesst noch nicht: beim mousedown ist sie dann noch frei
  canvas.addEventListener('mousedown', (e) => {
    if (!controls.isLocked) return;
    // Ctrl+Klick ist der Rechtsklick am MacBook; der Browser meldet ihn als linke Taste
    if (e.button === 2 || (e.button === 0 && e.ctrlKey)) onRelease();
    else if (e.button === 0) onShoot();
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  controls.addEventListener('lock', () => { hint.hidden = true; });
  controls.addEventListener('unlock', () => { hint.hidden = false; pressed.clear(); });

  // event.code ist die Tastenposition, WASD liegt so auch auf anderen Tastaturbelegungen richtig
  const pressed = new Set();
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && controls.isLocked && !e.repeat) { e.preventDefault(); onReel?.(); }
    if (e.code === 'KeyE' && controls.isLocked && !e.repeat) onRelease();
    pressed.add(e.code);
  });
  window.addEventListener('keyup', (e) => pressed.delete(e.code));

  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  function readInput() {
    const active = controls.isLocked;
    const axis = (plus, minus) => (active ? (pressed.has(plus) ? 1 : 0) - (pressed.has(minus) ? 1 : 0) : 0);
    euler.setFromQuaternion(camera.quaternion);
    return { forward: axis('KeyW', 'KeyS'), right: axis('KeyD', 'KeyA'), yaw: euler.y };
  }

  // hint: Hinweiszeile zeigen oder verbergen (z. B. solange das Startmenue offen ist); lock: Maus fangen
  return { readInput, lock: () => controls.lock(), hint };
}

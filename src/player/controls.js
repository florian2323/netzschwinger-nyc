// Ego-Perspektive: Klick ins Bild sperrt die Maus (Pointer Lock), die Maus dreht den Blick, Esc gibt sie frei.
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export function createControls(camera, canvas) {
  const controls = new PointerLockControls(camera, canvas);

  const hint = document.createElement('div');
  hint.textContent = 'Klicken zum Umsehen – Esc gibt die Maus frei'; // Platzhalter-Text, Gestaltung entscheidet Florian später
  hint.style.cssText = 'position:fixed;inset:auto 0 2rem 0;text-align:center;pointer-events:none;'
    + 'font:16px sans-serif;color:#fff;text-shadow:0 0 4px #000;';
  document.body.appendChild(hint);

  canvas.addEventListener('click', () => controls.lock());
  controls.addEventListener('lock', () => { hint.hidden = true; });
  controls.addEventListener('unlock', () => { hint.hidden = false; });

  return controls;
}

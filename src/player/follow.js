// Kamera schraeg hinter der eigenen Figur (Florian, Task 39: den eigenen Avatar sehen). Reine Funktion: aus Fusspunkt und
// Blickrichtung die Kameralage; steht ein Haus dazwischen, rueckt sie naeher heran, damit sie nie in einem Gebaeude steckt
// (wie die Ego-Kamera, Task 18).
import { blocked } from './movement.js';

export const FOLLOW_BACK = 5; // m hinter der Figur
export const FOLLOW_UP = 2.2; // m ueber den Fuessen
const STEPS = 12;

// feet: { x, y, z }; forward: Blickrichtung { x, y, z } (Laenge 1); buildings: Gebaeude in der Naehe
export function followCamera(feet, forward, buildings) {
  const h = Math.hypot(forward.x, forward.z) || 1;
  const bx = -forward.x / h;
  const bz = -forward.z / h;
  const at = (d) => ({ x: feet.x + bx * d, y: feet.y + FOLLOW_UP - forward.y * d * 0.5, z: feet.z + bz * d });
  // vom Kopf aus nach hinten: das erste Stueck, das in einem Haus laege, begrenzt den Abstand. Ohne Mindestabstand
  // (Task 96): mit dem Ruecken zur Wand bleibt die Kamera ueber dem Kopf, statt ins Haus zu ruecken
  let back = FOLLOW_BACK;
  for (let i = 1; i <= STEPS; i++) {
    const d = (FOLLOW_BACK * i) / STEPS;
    const p = at(d);
    if (blocked(buildings, p.x, p.z, p.y - 0.5)) { back = d - FOLLOW_BACK / STEPS; break; }
  }
  return at(back);
}

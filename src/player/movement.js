// Laufen, Fallen, Kollision und Neustart als reine Funktion. Kennt die Szene nicht, nur die Gebaeudedaten.
// Zustand: { x, y, z, vx, vy, vz } mit y = Hoehe der Fuesse.
// Eingabe: { forward, right } je -1..1, yaw = Blickrichtung (rad, 0 = Blick nach -z).
import { step as gravityStep } from '../physics/gravity.js';

export const WALK_SPEED = 6; // m/s, Platzhalter fuers Spielgefuehl
export const RADIUS = 0.3; // m, Abstand der Figur zu Waenden
const EPSILON = 0.01; // m, Toleranz beim Stehen auf einem Dach

export const top = (b) => (b.base ?? 0) + b.height;
const over = (b, x, z) => Math.abs(x - b.x) <= b.width / 2 + RADIUS && Math.abs(z - b.z) <= b.depth / 2 + RADIUS;

// Hoechstes Dach unter (x, z), das nicht ueber den Fuessen liegt; sonst der Boden (0).
export function supportHeight(buildings, x, z, feetY) {
  let best = 0;
  for (const b of buildings) {
    if (over(b, x, z) && top(b) <= feetY + EPSILON && top(b) > best) best = top(b);
  }
  return best;
}

// Steckt die Figur an (x, z) mit den Fuessen auf feetY in einem Gebaeude?
export function blocked(buildings, x, z, feetY) {
  return buildings.some((b) => over(b, x, z) && feetY < top(b) - EPSILON && feetY >= (b.base ?? 0) - EPSILON);
}

export function update(state, input, dt, buildings, start) {
  const grounded = state.vy === 0 && Math.abs(state.y - supportHeight(buildings, state.x, state.z, state.y)) <= EPSILON;
  let { vx, vz } = state;
  if (grounded) {
    // Auf dem Dach bestimmt die Eingabe die Geschwindigkeit, schraeg nicht schneller als geradeaus
    const len = Math.hypot(input.forward, input.right) || 1;
    const f = input.forward / len;
    const r = input.right / len;
    const sin = Math.sin(input.yaw);
    const cos = Math.cos(input.yaw);
    vx = (-sin * f + cos * r) * WALK_SPEED;
    vz = (-cos * f - sin * r) * WALK_SPEED;
  }

  // Waagerecht je Achse einzeln bewegen: so gleitet man an einer Wand entlang, statt haengen zu bleiben
  let { x, z } = state;
  if (blocked(buildings, x + vx * dt, z, state.y)) vx = 0;
  else x += vx * dt;
  if (blocked(buildings, x, z + vz * dt, state.y)) vz = 0;
  else z += vz * dt;

  const support = supportHeight(buildings, x, z, state.y);
  const fallen = gravityStep({ y: state.y, vy: state.vy }, dt);
  if (fallen.y <= support) {
    if (support <= 0) return { ...start }; // auf der Strasse angekommen: Neustart
    return { x, y: support, z, vx: 0, vy: 0, vz: 0 }; // Landung stoppt den Schwung
  }
  return { x, y: fallen.y, z, vx, vy: fallen.vy, vz };
}

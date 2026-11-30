// Laufen, Fallen und Neustart als reine Funktion. Kennt die Szene nicht, nur die Gebaeudedaten.
// Zustand: { x, y, z, vy } mit y = Hoehe der Fuesse. Eingabe: { forward, right } je -1..1, yaw = Blickrichtung (rad).
import { step as gravityStep } from '../physics/gravity.js';

export const WALK_SPEED = 6; // m/s, Platzhalter fuers Spielgefuehl
const EPSILON = 0.01; // m, Toleranz beim Stehen auf einem Dach

export const top = (b) => (b.base ?? 0) + b.height;

// Hoechstes Dach unter (x, z), das nicht ueber den Fuessen liegt; sonst der Boden (0).
export function supportHeight(buildings, x, z, feetY) {
  let best = 0;
  for (const b of buildings) {
    const inside = Math.abs(x - b.x) <= b.width / 2 && Math.abs(z - b.z) <= b.depth / 2;
    if (inside && top(b) <= feetY + EPSILON && top(b) > best) best = top(b);
  }
  return best;
}

export function update(state, input, dt, buildings, start) {
  const sin = Math.sin(input.yaw);
  const cos = Math.cos(input.yaw);
  // yaw = 0 schaut nach -z (Three.js-Kamera)
  const x = state.x + (-sin * input.forward + cos * input.right) * WALK_SPEED * dt;
  const z = state.z + (-cos * input.forward - sin * input.right) * WALK_SPEED * dt;

  const support = supportHeight(buildings, x, z, state.y);
  const fallen = gravityStep({ y: state.y, vy: state.vy }, dt);
  if (fallen.y <= support) {
    if (support <= 0) return { ...start, vy: 0 }; // auf der Strasse angekommen: Neustart
    return { x, y: support, z, vy: 0 };
  }
  return { x, y: fallen.y, z, vy: fallen.vy };
}

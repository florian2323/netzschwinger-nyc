// Laufen, Fallen, Schwingen, Kollision und Neustart als reine Funktion. Kennt die Szene nicht, nur die Gebaeudedaten.
// Zustand: { x, y, z, vx, vy, vz } mit y = Hoehe der Fuesse.
// Eingabe: { forward, right } je -1..1, yaw = Blickrichtung (rad, 0 = Blick nach -z).
// rope: { x, y, z, length } solange ein Faden haengt, sonst null.
// Beim Neustart traegt das Ergebnis restarted: true (dann muss der Faden geloest werden).
import { step as gravityStep } from '../physics/gravity.js';
import { constrain } from '../physics/rope.js';

export const WALK_SPEED = 6; // m/s, Platzhalter fuers Spielgefuehl
export const RADIUS = 0.3; // m, Abstand der Figur zu Waenden
export const HEAD = 1.9; // m, Koerperhoehe: das Auge (1,8 m, src/main.js) liegt darunter, so bleibt die Kamera draussen
const EPSILON = 0.01; // m, Toleranz beim Stehen auf einem Dach
export const PUSH_OFF = 4; // m/s, so schnell stoesst man sich in der Luft von einer Wand ab
export const PHYSICS_DT = 1 / 120; // s, feste Schrittweite: gleiches Ergebnis bei jeder Bildrate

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

// Steckt die Figur an (x, z) mit den Fuessen auf feetY in einem Gebaeude? Geprueft wird der ganze Koerper bis zum Kopf,
// sonst rutscht der Kopf unter Vorspruengen und Stufen hindurch ins Gebaeude.
export function blocked(buildings, x, z, feetY) {
  return buildings.some((b) => over(b, x, z) && feetY < top(b) - EPSILON && feetY + HEAD > (b.base ?? 0) + EPSILON);
}

export function update(state, input, dt, buildings, start, rope = null) {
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

  // Frei bewegen, dann den Faden wirken lassen
  const fallen = gravityStep({ y: state.y, vy: state.vy }, dt);
  let next = { x: state.x + vx * dt, y: fallen.y, z: state.z + vz * dt, vx, vy: fallen.vy, vz };
  if (rope) next = constrain(next, rope);

  // Decke: beim Aufsteigen stoesst der Kopf an die Unterseite eines Gebaeudeteils
  if (next.y > state.y && blocked(buildings, state.x, state.z, next.y) && !blocked(buildings, state.x, state.z, state.y)) {
    next = { ...next, y: state.y, vy: 0 };
  }

  // Waende: je Achse einzeln pruefen, so gleitet man an einer Wand entlang, statt haengen zu bleiben.
  // In der Luft stoesst man sich ab, statt an der Wand zu kleben (wie in Spider-Man 2 von 2004)
  const away = (v) => (grounded ? 0 : -Math.sign(v) * PUSH_OFF);
  if (blocked(buildings, next.x, state.z, state.y)) next = { ...next, x: state.x, vx: away(next.vx) };
  if (blocked(buildings, next.x, next.z, state.y)) next = { ...next, z: state.z, vz: away(next.vz) };

  const support = supportHeight(buildings, next.x, next.z, state.y);
  if (next.y <= support) {
    if (support <= 0) return { ...start, restarted: true }; // auf der Strasse angekommen: Neustart
    return { x: next.x, y: support, z: next.z, vx: 0, vy: 0, vz: 0 }; // Landung stoppt den Schwung
  }
  return next;
}

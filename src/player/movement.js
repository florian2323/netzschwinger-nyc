// Laufen, Fallen, Schwingen, Kollision und Neustart als reine Funktion. Kennt die Szene nicht, nur die Gebaeudedaten.
// Zustand: { x, y, z, vx, vy, vz } mit y = Hoehe der Fuesse.
// Eingabe: { forward, right } je -1..1, yaw = Blickrichtung (rad, 0 = Blick nach -z).
// rope: { x, y, z, length } solange ein Faden haengt, sonst null.
// tune: { swing, gravity } zum Abstimmen: Schwung-Zug in m/s^2 (src/physics/rope.js, 0 = aus) und Schwerkraft in m/s^2.
// Beim Neustart traegt das Ergebnis restarted: true (dann muss der Faden geloest werden).
import { step as gravityStep } from '../physics/gravity.js';
import { constrain, swingPush } from '../physics/rope.js';

export const WALK_SPEED = 6; // m/s, Platzhalter fuers Spielgefuehl
export const RADIUS = 0.3; // m, Abstand der Figur zu Waenden
export const HEAD = 1.9; // m, Koerperhoehe: das Auge (1,8 m, src/main.js) liegt darunter, so bleibt die Kamera draussen
const EPSILON = 0.01; // m, Toleranz beim Stehen auf einem Dach
export const EDGE_JUMP_UP = 6; // m/s: wer ueber eine Dachkante laeuft, springt ab (Florian: langsames Hinueberlaufen sah komisch aus)
export const EDGE_JUMP_SPEED = 12; // m/s waagerecht beim Absprung, doppeltes Lauftempo: gibt Schwung fuer den ersten Faden
const EDGE_DROP = 1; // m: erst bei so viel Tiefe dahinter ist es eine Kante, kleine Stufen geht man einfach hinunter
export const PUSH_OFF = 2; // m/s, Notfall: beruehrt man in der Luft doch eine Wand, loest man sich so schnell von ihr
export const CUSHION = 6; // m, so weit vor einer Wand beginnt das Polster
const STEER = 25; // 1/s, wie kraeftig das Polster direkt an der Wand umlenkt (nach aussen hin weniger)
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

// Polster vor den Waenden (Florians Idee): In der Luft wird die Bewegung auf eine Wand zu nach und nach abgebremst, die
// Bewegung an ihr entlang bleibt. An Ecken zeigt die Richtung schraeg, man gleitet um sie herum. Frueher ging das gebremste
// Tempo entlang der Wand weiter; zog das Seil schraeg durchs Haus, lenkte es dieses Tempo nach oben um (Florian: Kollision
// mit einer Kante schiesst einen hoch; gemessen bis 61 m hoeher als ohne Haus, jetzt hoechstens 42 m und sechsmal seltener).
export function cushion(buildings, s, dt) {
  let { vx, vz } = s;
  for (const b of buildings) {
    if (s.y >= top(b) - EPSILON || s.y + HEAD <= (b.base ?? 0)) continue; // Koerper nicht auf Hoehe dieses Quaders
    const cx = Math.max(b.x - b.width / 2, Math.min(s.x, b.x + b.width / 2)); // naechster Punkt des Quaders
    const cz = Math.max(b.z - b.depth / 2, Math.min(s.z, b.z + b.depth / 2));
    const d = Math.hypot(s.x - cx, s.z - cz);
    const gap = d - RADIUS;
    if (d === 0 || gap >= CUSHION) continue;
    const nx = (s.x - cx) / d;
    const nz = (s.z - cz) / d;
    const vn = vx * nx + vz * nz;
    if (vn >= 0) continue; // bewegt sich nicht auf die Wand zu
    const k = Math.min(1, STEER * (1 - Math.max(gap, 0) / CUSHION) * dt);
    vx -= vn * k * nx; // Anteil zur Wand hin abbremsen
    vz -= vn * k * nz;
  }
  return { ...s, vx, vz };
}

export function update(state, input, dt, buildings, start, rope = null, tune = {}) {
  const { swing = 0, gravity } = tune;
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
  const fallen = gravityStep({ y: state.y, vy: state.vy }, dt, gravity);
  let next = { x: state.x + vx * dt, y: fallen.y, z: state.z + vz * dt, vx, vy: fallen.vy, vz };
  // Absprung: laeuft man ueber die Kante, springt man in Laufrichtung ab, statt langsam hinueberzukippen.
  // Nur ins Freie: vor der Wand eines hoeheren Nachbarn fehlt auch ein Dach unter dem naechsten Schritt, dort warf der
  // Absprung einen senkrecht nach oben (Florian: Kollision mit einer Kante schiesst einen hoch)
  if (grounded && (vx !== 0 || vz !== 0) && supportHeight(buildings, next.x, next.z, state.y) < state.y - EDGE_DROP
    && !blocked(buildings, next.x, next.z, state.y)) {
    const k = EDGE_JUMP_SPEED / Math.hypot(vx, vz);
    next = { ...next, y: state.y, vx: vx * k, vy: EDGE_JUMP_UP, vz: vz * k };
  }
  if (rope) next = constrain(next, rope);
  if (rope && swing > 0) next = swingPush(next, rope, dt, swing, undefined, gravity); // Schwung-Zug in m/s^2, 0 = aus
  if (!grounded) next = cushion(buildings, next, dt);

  // Decke: beim Aufsteigen stoesst der Kopf an die Unterseite eines Gebaeudeteils
  if (next.y > state.y && blocked(buildings, state.x, state.z, next.y) && !blocked(buildings, state.x, state.z, state.y)) {
    next = { ...next, y: state.y, vy: 0 };
  }

  // Waende: je Achse einzeln pruefen, so gleitet man an einer Wand entlang, statt haengen zu bleiben.
  // In der Luft loest man sich leicht von ihr, statt zu kleben (das Polster oben verhindert die meisten Beruehrungen)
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

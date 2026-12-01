import { G } from './gravity.js';
// Faden als Seil: haelt die Laenge nur auf Zug. Reine Funktion, kennt die Szene nicht.
// state: { x, y, z, vx, vy, vz }, rope: { x, y, z, length } (Einhaengepunkt und Laenge in m).
export function constrain(state, rope) {
  const dx = state.x - rope.x;
  const dy = state.y - rope.y;
  const dz = state.z - rope.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist <= rope.length || dist === 0) return state; // Seil locker: keine Kraft

  // Zurueck auf die Kugel um den Einhaengepunkt
  const nx = dx / dist;
  const ny = dy / dist;
  const nz = dz / dist;
  const x = rope.x + nx * rope.length;
  const y = rope.y + ny * rope.length;
  const z = rope.z + nz * rope.length;

  // Geschwindigkeit nach aussen faellt weg, die Bewegung entlang der Kugel bleibt
  const outward = state.vx * nx + state.vy * ny + state.vz * nz;
  if (outward <= 0) return { ...state, x, y, z };
  return { ...state, x, y, z, vx: state.vx - outward * nx, vy: state.vy - outward * ny, vz: state.vz - outward * nz };
}

// Seil einholen (Florians Idee: je Tastendruck 5 % kuerzer). Wie beim Schaukeln mit Schwungholen: Der Drehimpuls um den
// Einhaengepunkt bleibt erhalten, das Tempo quer zum Seil waechst also mit L_alt / L_neu, und man kommt dem Punkt naeher.
export const MIN_LENGTH = 3; // m, kuerzer wird das Seil nicht
export function reel(state, rope, factor) {
  const length = Math.max(MIN_LENGTH, rope.length * factor);
  if (length >= rope.length) return { state, rope };
  const dx = state.x - rope.x;
  const dy = state.y - rope.y;
  const dz = state.z - rope.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist <= length || dist === 0) return { state, rope: { ...rope, length } }; // Seil locker: nur kuerzer
  const n = { x: dx / dist, y: dy / dist, z: dz / dist };
  const radial = state.vx * n.x + state.vy * n.y + state.vz * n.z;
  const keep = Math.min(radial, 0); // Bewegung zum Punkt hin bleibt, nach aussen nicht
  const scale = dist / length; // Drehimpuls erhalten
  const t = { x: state.vx - radial * n.x, y: state.vy - radial * n.y, z: state.vz - radial * n.z };
  return {
    rope: { ...rope, length },
    state: {
      ...state,
      x: rope.x + n.x * length, y: rope.y + n.y * length, z: rope.z + n.z * length,
      vx: t.x * scale + keep * n.x, vy: t.y * scale + keep * n.y, vz: t.z * scale + keep * n.z,
    },
  };
}

// Schwung-Zug (Spiele-Trick, wie in den grossen Spider-Man-Spielen): Haengt man gespannt unter dem Einhaengepunkt,
// schiebt eine unsichtbare Kraft entlang der Flugbahn. Sonst gaebe ein Pendel nur die Fallhoehe zurueck, unten wird es
// immer langsamer. accel in m/s^2, oberhalb von maxSpeed wirkt sie nicht mehr. Sie fuellt nur auf, bis der Schwung hoechstens
// SWING_HEADROOM_SHARE der Seillaenge (mindestens SWING_HEADROOM) ueber den Einhaengepunkt traegt: sonst schoss man an langen Seilen weit darueber hinaus (Mondspruenge, gemessen bis 83 m).
export const SWING_PUSH = 4; // m/s^2
export const SWING_MAX_SPEED = 40; // m/s
export const SWING_HEADROOM = 5; // m, mindestens
export const SWING_HEADROOM_SHARE = 0.3; // Anteil der Seillaenge (Florian: feste 5 m sind zu knapp, lange Seile brauchen mehr)
const TAUT = 0.05; // m: so nah an der Seillaenge gilt das Seil als gespannt
export function swingPush(state, rope, dt, accel = SWING_PUSH, maxSpeed = SWING_MAX_SPEED, g = G) {
  const dist = Math.hypot(state.x - rope.x, state.y - rope.y, state.z - rope.z);
  const speed = Math.hypot(state.vx, state.vy, state.vz);
  if (accel <= 0 || state.y >= rope.y || dist < rope.length - TAUT || speed === 0 || speed >= maxSpeed) return state;
  const headroom = Math.max(SWING_HEADROOM, SWING_HEADROOM_SHARE * rope.length);
  if (state.y + (speed * speed) / (2 * g) >= rope.y + headroom) return state; // Schwung reicht schon bis ueber den Punkt
  const f = Math.min(speed + accel * dt, maxSpeed) / speed;
  return { ...state, vx: state.vx * f, vy: state.vy * f, vz: state.vz * f };
}

// Sprung beim Loslassen: wer auf dem Weg nach oben loslaesst, bekommt einen Schub nach oben und in Flugrichtung
// (wie ein Salto am Ende des Schwungs). boost in m/s, wirkt nur beim Steigen.
export const RELEASE_BOOST = 5; // m/s
export function releaseBoost(state, boost = RELEASE_BOOST) {
  if (boost <= 0 || state.vy <= 0) return state;
  const h = Math.hypot(state.vx, state.vz);
  const fx = h > 0 ? state.vx / h : 0;
  const fz = h > 0 ? state.vz / h : 0;
  return { ...state, vx: state.vx + fx * boost * 0.6, vy: state.vy + boost * 0.8, vz: state.vz + fz * boost * 0.6 };
}

// Lockeres Seil nachgreifen (Florian, Task 25): Fliegt man schnell auf den Einhaengepunkt zu, wird das Seil locker, und man
// fiel durch, obwohl der Mast gut getroffen war. Unterhalb des Punkts wird das Seil deshalb sofort auf den Abstand verkuerzt,
// wie mit der anderen Hand nachgegriffen; es bleibt gespannt. Ueber dem Punkt darf es locker sein (man fliegt darueber).
// Nicht kuerzer als TAKE_UP_MIN: sonst schleuderte einen der knappe Vorbeiflug an einem Mast im winzigen Kreis herum.
export const TAKE_UP_MIN = 6; // m
export function takeUp(state, rope) {
  if (state.y >= rope.y) return rope;
  const dist = Math.hypot(state.x - rope.x, state.y - rope.y, state.z - rope.z);
  const length = Math.max(TAKE_UP_MIN, dist);
  return length < rope.length ? { ...rope, length } : rope;
}

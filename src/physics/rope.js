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
// Ein Druck auf die Leertaste kuerzt um REEL_STEP (10 %), aber hoechstens um REEL_MAX: an langen Seilen fuehlten sich
// 10 % an wie 10 m auf einmal (Florian, Task 53). Ergebnis: Faktor fuer die neue Laenge.
export const REEL_STEP = 0.9;
export const REEL_MAX = 4; // m je Druck
export const reelPress = (length) => (length > 0 ? Math.max(REEL_STEP, (length - REEL_MAX) / length) : 1);
// Obergrenze fuer alle Hilfen (Einholen, Schwung-Zug, Sprung beim Loslassen): Sie heben die erreichbare Hoehe nie ueber
// HELP_CAP ueber dem Einhaengepunkt. Eigener Schwung bleibt echte Physik (Florian, Task 44: mit langem Seil und viel
// Anschwung weit ueber das ESB hinaus; gemessen: Einholen brachte bis 190 m ueber den Anker).
export const HELP_CAP = 20; // m
const reach = (s, g = G) => s.y + (s.vx * s.vx + s.vy * s.vy + s.vz * s.vz) / (2 * g); // so hoch traegt das Tempo
// Tempo so weit senken, dass after hoechstens bis limit traegt (aber nie unter das Tempo vor der Hilfe)
function capReach(after, limit, g = G) {
  const speed2 = after.vx * after.vx + after.vy * after.vy + after.vz * after.vz;
  const allowed = 2 * g * (limit - after.y);
  if (speed2 <= allowed || speed2 === 0) return after;
  const f = Math.sqrt(Math.max(allowed, 0) / speed2);
  return { ...after, vx: after.vx * f, vy: after.vy * f, vz: after.vz * f };
}
export function reel(state, rope, factor, g = G) {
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
    // Drehimpuls erhalten, aber nicht hoeher tragen als vorher oder HELP_CAP ueber den Punkt
    state: capReach({
      ...state,
      x: rope.x + n.x * length, y: rope.y + n.y * length, z: rope.z + n.z * length,
      vx: t.x * scale + keep * n.x, vy: t.y * scale + keep * n.y, vz: t.z * scale + keep * n.z,
    }, Math.max(reach(state, g), rope.y + HELP_CAP), g),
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
  const headroom = Math.min(Math.max(SWING_HEADROOM, SWING_HEADROOM_SHARE * rope.length), HELP_CAP);
  if (state.y + (speed * speed) / (2 * g) >= rope.y + headroom) return state; // Schwung reicht schon bis ueber den Punkt
  const f = Math.min(speed + accel * dt, maxSpeed) / speed;
  return { ...state, vx: state.vx * f, vy: state.vy * f, vz: state.vz * f };
}

// Sprung beim Loslassen: wer auf dem Weg nach oben loslaesst, bekommt einen Schub nach oben und in Flugrichtung
// (wie ein Salto am Ende des Schwungs). boost in m/s, wirkt nur beim Steigen. Nach oben gibt es eine feste Hoehe
// (boost in m, bei 5: 5 m) statt fester Geschwindigkeit: +4 m/s trug bei hohem Tempo viel hoeher als bei niedrigem
// (Florian, Task 44: wirkte prozentual). Mit rope (dem Seil vor dem Loslassen) gilt zusaetzlich HELP_CAP.
export const RELEASE_BOOST = 5; // m/s
export function releaseBoost(state, boost = RELEASE_BOOST, rope = null, g = G) {
  if (boost <= 0 || state.vy <= 0) return state;
  const h = Math.hypot(state.vx, state.vz);
  const fx = h > 0 ? state.vx / h : 0;
  const fz = h > 0 ? state.vz / h : 0;
  const vy = Math.sqrt(state.vy * state.vy + 2 * g * boost);
  const after = { ...state, vx: state.vx + fx * boost * 0.6, vy, vz: state.vz + fz * boost * 0.6 };
  return rope ? capReach(after, Math.max(reach(state, g), rope.y + HELP_CAP), g) : after;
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

// Kreuzungen: Geradeaus leicht, Abbiegen mit Absicht (Task 68). Die Masten haengen links und rechts der Strasse, jeder
// Schwung zog darum zur Seite. Wer etwa in Flugrichtung schiesst, dessen Drehpunkt wird auf die Flugbahn gedreht (gleiche
// Hoehe, gleiche Seillaenge, der Faden wird weiter bis zum Mast gezeichnet). Wer deutlich daneben zielt oder wessen Treffer
// weit seitlich liegt, will dorthin: dann bleibt der Drehpunkt, wo er ist.
export const ALIGN_LOOK = (30 * Math.PI) / 180; // rad: so weit darf der Blick von der Flugrichtung abweichen
export const ALIGN_ANCHOR = (45 * Math.PI) / 180; // rad: so weit seitlich darf der Treffer liegen
export const ALIGN_MIN_SPEED = 5; // m/s waagerecht: langsamer gibt es keine Richtung zu halten
export const TURN_RATE = (60 * Math.PI) / 180; // rad/s mit gehaltenem A oder D am Seil
const between = (ax, az, bx, bz) => Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz));

// look = Blickrichtung { x, z }. Ergebnis: Drehpunkt { x, y, z }
export function align(state, point, look) {
  const speed = Math.hypot(state.vx, state.vz);
  const dx = point.x - state.x;
  const dz = point.z - state.z;
  if (speed < ALIGN_MIN_SPEED || between(state.vx, state.vz, look.x, look.z) > ALIGN_LOOK
    || between(state.vx, state.vz, dx, dz) > ALIGN_ANCHOR) return point;
  const f = Math.hypot(dx, dz) / speed;
  return { x: state.x + state.vx * f, y: point.y, z: state.z + state.vz * f };
}

// Abbiegen: A (side < 0) oder D (side > 0) dreht Flugrichtung und Drehpunkt gemeinsam um die Figur. Tempo, Hoehe und
// Seillaenge bleiben, es entsteht keine Energie. Eine am Seil angefangene Kurve (state.turning) dreht ohne Seil weiter,
// solange dieselbe Taste gehalten bleibt (Task 83); wer erst in der Luft drueckt, verschiebt sich nur wie bisher.
// carry = false: nur am Seil (?kurve=a). Liegt das Seil um eine Hauskante (rope.parent, wrap.js), dreht nichts: der Knick
// ist die Kante und wandert nicht.
export function turn(state, rope, side, dt, carry = true) {
  if (rope?.parent) return { state, rope };
  const dir = Math.sign(side);
  const going = carry && dir !== 0 && (rope !== null || state.turning === dir);
  if (state.turning && !going) state = { ...state, turning: 0 };
  if (!dir || (!rope && !going)) return { state, rope };
  const a = dir * TURN_RATE * dt;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const flown = { ...state, vx: state.vx * cos - state.vz * sin, vz: state.vx * sin + state.vz * cos, turning: carry ? dir : 0 };
  if (!rope) return { state: flown, rope };
  const dx = rope.x - state.x;
  const dz = rope.z - state.z;
  const turned = { ...rope, x: state.x + dx * cos - dz * sin, z: state.z + dx * sin + dz * cos };
  return {
    rope: turned,
    // ropeAt mitdrehen: sonst hielte update() das gedrehte Seil fuer ein neues
    state: { ...flown, ropeAt: { x: turned.x, y: turned.y, z: turned.z } },
  };
}

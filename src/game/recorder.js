// Flugschreiber (Florian 2026-12-10): merkt sich die letzten SECONDS Spielzeit, je Physikschritt Lage, Tempo, Seil, Tasten
// und Blick, dazu Ereignisse (Schuss, Loslassen, Einholen, Neustart). F9 im Spiel speichert das als JSON-Datei, damit sich
// eine komische Stelle mit dem echten Spielcode nachfliegen laesst. Kennt die Szene nicht.
export const SECONDS = 20;
const VERSION = 1;
const round = (v, d = 1000) => Math.round(v * d) / d;

export function createRecorder(dt, seconds = SECONDS) {
  const max = Math.ceil(seconds / dt);
  let steps = []; // je Schritt [t, x, y, z, vx, vy, vz, forward, right, yaw, pitch, ropeX, ropeY, ropeZ, ropeLength]
  let events = []; // { t, type, ...daten }
  let t = 0;
  return {
    // nach jedem Physikschritt: state = Figur, input = { forward, right, yaw }, pitch = Blick nach oben/unten (rad)
    step(state, input, pitch, rope) {
      t += dt;
      const row = [round(t), round(state.x), round(state.y), round(state.z), round(state.vx), round(state.vy), round(state.vz),
        input.forward, input.right, round(input.yaw), round(pitch)];
      if (rope) row.push(round(rope.x), round(rope.y), round(rope.z), round(rope.length));
      steps.push(row);
      if (steps.length > max * 1.5) steps = steps.slice(-max); // selten kuerzen statt bei jedem Schritt
    },
    event(type, data = {}) {
      events.push({ t: round(t), type, ...data });
      events = events.filter((e) => e.t >= t - seconds);
    },
    // Datei-Inhalt: nur die letzten SECONDS
    dump(meta = {}) {
      const from = t - seconds;
      return { version: VERSION, dt, ...meta, steps: steps.filter((s) => s[0] >= from), events: events.filter((e) => e.t >= from) };
    },
  };
}

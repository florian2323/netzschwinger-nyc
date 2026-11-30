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

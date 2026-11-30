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

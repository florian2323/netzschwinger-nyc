// Schwerkraft als reine Funktion: bekommt Zustand und Zeitschritt, gibt den neuen Zustand zurueck.
// Zustand: { y: Hoehe in m, vy: Geschwindigkeit nach oben in m/s }. Kennt die Szene nicht.
export const G = 9.81; // m/s^2

export function step(state, dt, g = G) {
  const vy = state.vy - g * dt;
  // Mittelwert aus alter und neuer Geschwindigkeit: exakt fuer konstante Beschleunigung
  const y = state.y + ((state.vy + vy) / 2) * dt;
  return { ...state, y, vy };
}

// Zeitrennen (Task 58): feste Reihenfolge aus vorhandenen Zielen, nur das naechste zaehlt. Die Uhr laeuft, sobald man den
// Startplatz verlaesst, und zaehlt Physikzeit (steht also in der Pause). Ein Neustart (state.restarted) stellt alles zurueck.
import { createTracker } from './goals.js';

export const ROUTES = [
  { id: 'kurz', name: 'Midtown kurz', stops: ['Bank of America Tower', 'Rockefeller Center'] }, // Einsteiger: kein Ring, abwaerts
  { id: 'midtown', name: 'Midtown', stops: ['Empire State Building', 'Chrysler Building', 'One Vanderbilt', 'Rockefeller Center'] },
  { id: 'downtown', name: 'Downtown lang', stops: ['Dach nahe am Start', 'Flatiron Building', 'One World Trade Center'] },
  // Task 191: freie Ringe (goals.js FREE_RINGS), ueber die Ostseite nach Sueden an den drei Bruecken vorbei
  { id: 'bruecken', name: 'Brücken', stops: ['Vor dem Chrysler Building', 'Unter der Williamsburg Bridge', 'Unter der Manhattan Bridge', 'Unter der Brooklyn Bridge'] },
];
export const START_RADIUS = 3; // m um den Startpunkt: wer weiter weg ist, ist losgelaufen
const KEY = 'netzschwinger.best.';

export function loadBest(id, storage = globalThis.localStorage) {
  try {
    const t = JSON.parse(storage?.getItem(KEY + id) ?? 'null');
    return Number.isFinite(t) && t > 0 ? t : null;
  } catch {
    return null; // kaputte Daten oder gesperrter Speicher: keine Bestzeit
  }
}

// Speichert nur eine bessere Zeit und gibt die danach gueltige Bestzeit zurueck
export function saveBest(id, time, storage = globalThis.localStorage) {
  const best = loadBest(id, storage);
  if (best !== null && best <= time) return best;
  try { storage?.setItem(KEY + id, JSON.stringify(time)); } catch { /* voll oder gesperrt: gilt nur bis zum Neuladen */ }
  return time;
}

export function createRace(route, goals, start, storage = globalThis.localStorage) {
  const stops = route.stops.map((name) => goals.findIndex((g) => g.name === name));
  let next, time, running, tracker;
  let best = loadBest(route.id, storage);
  const aim = () => { tracker = createTracker([goals[stops[next]]]); };
  function reset() { next = 0; time = 0; running = false; aim(); }
  reset();
  // Ein Physikschritt; true, wenn sich das naechste Ziel geaendert hat (Anzeige nachziehen)
  function step(s, dt) {
    if (next >= stops.length) return false; // im Ziel: Zeit bleibt stehen
    if (s.restarted) { const moved = next > 0; reset(); return moved; }
    running ||= Math.hypot(s.x - start.x, s.y - start.y, s.z - start.z) > START_RADIUS;
    if (running) time += dt;
    if (!tracker.check(s).length) return false;
    next += 1;
    if (next < stops.length) aim();
    else best = saveBest(route.id, time, storage);
    return true;
  }
  return {
    step,
    reset,
    stops,
    get target() { return stops[next] ?? null; }, // Index in goals; null = im Ziel
    get passed() { return next; },
    get time() { return time; },
    get best() { return best; },
    get done() { return next >= stops.length; },
  };
}

export const raceTime = (s) => {
  const tenths = Math.floor(s * 10);
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, '0')},${tenths % 10}`;
};

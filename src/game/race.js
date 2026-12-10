// Zeitrennen (Task 58): feste Reihenfolge aus vorhandenen Zielen, nur das naechste zaehlt. Die Uhr laeuft, sobald man den
// Startplatz verlaesst, und zaehlt Physikzeit (steht also in der Pause). Ein Neustart (state.restarted) stellt alles zurueck.
import { createTracker } from './goals.js';

export const ROUTES = [
  { id: 'kurz', name: 'Midtown kurz', stops: ['Bank of America Tower', 'Rockefeller Center'] }, // Einsteiger: kein Ring, abwaerts
  { id: 'midtown', name: 'Midtown', stops: ['Empire State Building', 'Chrysler Building', 'One Vanderbilt', 'Rockefeller Center'] },
  { id: 'downtown', name: 'Downtown lang', stops: ['Dach nahe am Start', 'Flatiron Building', 'One World Trade Center'] },
  // Task 191: freie Ringe (goals.js FREE_RINGS), ueber die Ostseite nach Sueden an den drei Bruecken vorbei
  // lookAround (Task 196): ohne das stuerzen die Bots 500 m nach dem ersten Ring, weil vor ihnen kein Mast haengt. Nur hier,
  // damit die geprueften Strecken bleiben, wie sie sind
  { id: 'bruecken', name: 'Brücken', lookAround: true, stops: ['Vor dem Chrysler Building', 'Unter der Williamsburg Bridge', 'Unter der Manhattan Bridge', 'Unter der Brooklyn Bridge'] },
];
// Task 192: Sightseeing-Tour ohne Uhr. Eigene Liste (nicht in ROUTES): Bots, Bestzeiten, Geist und Bot-Tests kennen nur Zeitrennen.
// Ein Halt ist ein Name oder { name, nth, label }: nth waehlt unter gleichnamigen Zielen das n-te (die vier „Dach nahe am Start“
// unterscheiden sich nur durch die Lage), label ist der Name, der am Ziel erscheint.
export const TOURS = [
  { id: 'sightseeing', name: 'Sightseeing', tour: true, stops: [
    { name: 'Dach nahe am Start', nth: 2, label: 'Dach an der East Side' }, // Osten, nahe am ESB
    { name: 'Vor dem Chrysler Building', label: 'Chrysler Building' }, // freier Ring auf Hoehe der Krone, Aussicht nach Osten
    'One Vanderbilt',
    'Rockefeller Center',
    'Bank of America Tower',
    { name: 'Dach nahe am Start', nth: 0, label: 'Dach im Westen' }, // Westen
    'Flatiron Building',
    'One World Trade Center',
    { name: 'Unter der Brooklyn Bridge', label: 'Brooklyn Bridge' }, // freier Ring unter der Fahrbahn, Blick auf den East River
  ] },
];
export const stopName = (stop) => (typeof stop === 'string' ? stop : stop.name);
export const stopLabel = (stop) => (typeof stop === 'string' ? stop : stop.label ?? stop.name);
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
  const stops = route.stops.map((stop) => {
    const all = goals.map((g, i) => (g.name === stopName(stop) ? i : -1)).filter((i) => i >= 0);
    return all[stop.nth ?? 0] ?? -1;
  });
  const tour = route.tour === true; // ohne Uhr, ohne Bestzeit
  let next, time, running, tracker;
  let best = tour ? null : loadBest(route.id, storage);
  const aim = () => { tracker = createTracker([goals[stops[next]]]); };
  function reset() { next = 0; time = 0; running = false; aim(); }
  reset();
  // Ein Physikschritt; true, wenn sich das naechste Ziel geaendert hat (Anzeige nachziehen)
  function step(s, dt) {
    if (next >= stops.length) return false; // im Ziel: Zeit bleibt stehen
    if (s.restarted) { const moved = next > 0; reset(); return moved; }
    running ||= !tour && Math.hypot(s.x - start.x, s.y - start.y, s.z - start.z) > START_RADIUS;
    if (running) time += dt;
    if (!tracker.check(s).length) return false;
    next += 1;
    if (next < stops.length) aim();
    else if (!tour) best = saveBest(route.id, time, storage);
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
    get tour() { return tour; },
    get done() { return next >= stops.length; },
  };
}

export const raceTime = (s) => {
  const tenths = Math.floor(s * 10);
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, '0')},${tenths % 10}`;
};

// Riss in die Comic-Welt (Florian 2026-12-07): Nach der ersten geschafften Rennstrecke oeffnet sich ein Riss in der Luft
// nahe am Start. Wer hindurchschwingt, wechselt in den Comic-Look; nochmal hindurch fuehrt zurueck. Der Wegweiser zeigt hin,
// bis man einmal drin war, und in der Comic-Welt immer (Rueckweg).
import { top } from '../player/movement.js';
import { ROUTES, loadBest } from './race.js';

export const RIFT_HEIGHT = 70; // m, sichtbare Hoehe des Risses
export const RIFT_WIDTH = 32; // m
const CATCH_RADIUS = 12; // m waagerecht um die Mitte: so nah muss man durch
const CATCH_HALF = 28; // m ueber und unter der Mitte
const CLEAR = 30; // m um die Mitte: Daecher in diesem Umkreis bestimmen die Hoehe
const ABOVE_ROOFS = 45; // m ueber dem hoechsten Dach im Umkreis
const BELOW_START = 120; // m unter dem Start: im Abwaertsschwung vom ESB zu erreichen
const DISTANCES = [220, 260, 180, 300, 340]; // m vom Start Richtung One Vanderbilt
const TOWARD = { x: 280, z: -731 }; // One Vanderbilt (goals.js): dort ist Midtown dicht, also Masten und Haeuser zum Schwingen
const KEY = 'netzschwinger.riss';

// Mitte des Risses: in der Luft ueber Midtown, deutlich unter dem Start, frei von Haeusern
export function riftSpot(buildings, start) {
  const len = Math.hypot(TOWARD.x - start.x, TOWARD.z - start.z);
  const dir = { x: (TOWARD.x - start.x) / len, z: (TOWARD.z - start.z) / len };
  for (const d of DISTANCES) {
    const x = start.x + dir.x * d, z = start.z + dir.z * d;
    let roof = 0;
    for (const b of buildings) {
      if (Math.abs(b.x - x) <= b.width / 2 + CLEAR && Math.abs(b.z - z) <= b.depth / 2 + CLEAR) roof = Math.max(roof, top(b));
    }
    const y = roof + ABOVE_ROOFS;
    if (y <= start.y - BELOW_START) return { x, y: Math.max(y, 120), z };
  }
  return { x: start.x + dir.x * DISTANCES[0], y: start.y - BELOW_START, z: start.z + dir.z * DISTANCES[0] };
}

export const insideRift = (spot, p) => Math.hypot(p.x - spot.x, p.z - spot.z) <= CATCH_RADIUS && Math.abs(p.y - spot.y) <= CATCH_HALF;

// Durchgang: meldet true nur beim Hineinfliegen, nicht in jedem Schritt im Riss
export function createRiftGate(spot) {
  let inside = false;
  return {
    step(p) {
      const now = !p.restarted && insideRift(spot, p);
      const entered = now && !inside;
      inside = now;
      return entered;
    },
  };
}

// Offen, sobald eine Strecke einmal geschafft ist (Bestzeit gespeichert); visited: schon einmal durch
export function loadRift(storage = globalThis.localStorage) {
  let saved = {};
  try { saved = JSON.parse(storage?.getItem(KEY) ?? '{}') ?? {}; } catch { /* kaputt: wie neu */ }
  const open = saved.open === true || ROUTES.some((r) => loadBest(r.id, storage) !== null);
  return { open, visited: saved.visited === true };
}

export function saveRift(state, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, JSON.stringify({ open: state.open, visited: state.visited })); } catch { /* gesperrt: gilt bis zum Neuladen */ }
}

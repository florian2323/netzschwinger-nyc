// Die Stadt: alle umgerechneten OSM-Kacheln (data/osm/<kachel>.json) und der Startpunkt.
import { top } from '../player/movement.js';

const tiles = import.meta.glob('../../data/osm/*.json', { eager: true, import: 'default' });
export const buildings = Object.values(tiles).flat();

export const GROUND_SIZE = 1400; // m, 5 x 5 Kacheln zu je 250 m plus Rand: Randgebaeude gehoeren zur Kachel ihrer Mitte und ragen darueber
export const ESB_ID = 'osm34633854'; // Empire State Building in OSM

// Start: Mitte des hoechsten Stuecks des Empire State Building (die Antennenspitze)
export function startPoint(list = buildings) {
  const highest = list.filter((b) => b.id === ESB_ID || b.id.startsWith(`${ESB_ID}-`)).reduce((a, b) => (top(b) > top(a) ? b : a));
  return { x: highest.x, y: top(highest), z: highest.z, vx: 0, vy: 0, vz: 0 };
}

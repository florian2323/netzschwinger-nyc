// Die Stadt: Gebaeude aus NYC Open Data (data/nyc/buildings.json), dazu das Empire State Building mit Stufen
// und Antenne aus OSM (data/osm/0_0.json), die Tuerme und Widerlager der Bruecken (data/bridges/bridges.json), und der Startpunkt.
import { top } from '../player/movement.js';
import osmCenter from '../../data/osm/0_0.json';
import nyc from '../../data/nyc/buildings.json';
import bridgeData from '../../data/bridges/bridges.json';

export { GROUND } from '../../scripts/osm-geo.mjs'; // Boden: Manhattan vom Central Park bis in den Hafen, mit beiden Fluessen
export const ESB_ID = 'osm34633854'; // Empire State Building in OSM

const isEsb = (b) => b.id === ESB_ID || b.id.startsWith(`${ESB_ID}-`);
export const buildings = [...osmCenter.filter(isEsb), ...nyc, ...bridgeData.supports];
export const bridges = bridgeData.bridges; // Fahrbahnen und Tragseile, nur Grafik (src/world/bridges.js)

// Start: Mitte des hoechsten Stuecks des Empire State Building (die Antennenspitze)
export function startPoint(list = buildings) {
  const highest = list.filter(isEsb).reduce((a, b) => (top(b) > top(a) ? b : a));
  return { x: highest.x, y: top(highest), z: highest.z, vx: 0, vy: 0, vz: 0 };
}

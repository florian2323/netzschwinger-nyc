// Die Stadt: Gebaeude aus NYC Open Data (data/nyc/buildings.json), dazu das Empire State Building mit Stufen
// und Antenne aus OSM (data/osm/0_0.json), die Tuerme und Widerlager der Bruecken (data/bridges/bridges.json), und der Startpunkt.
import { top } from '../player/movement.js';
import osmCenter from '../../data/osm/0_0.json';
import nyc from '../../data/nyc/buildings.json';
import bridgeData from '../../data/bridges/bridges.json';
import chrysler from '../../data/landmarks/chrysler.json';
import oneWtc from '../../data/landmarks/one-wtc.json';
import liberty from '../../data/landmarks/liberty.json';

export { GROUND } from '../../scripts/osm-geo.mjs'; // Boden: Manhattan vom Central Park bis in den Hafen, mit beiden Fluessen
export const ESB_ID = 'osm34633854'; // Empire State Building in OSM

const isEsb = (b) => b.id === ESB_ID || b.id.startsWith(`${ESB_ID}-`);
// Wahrzeichen von Hand (data/landmarks/): ersetzen die Bloecke aus NYC Open Data, die dort nur ein Klotz bis zum Dach sind
const REPLACED = ['nyc1036156', 'nyc1088469', 'nyc1000002', 'nyc1087229']; // Chrysler, One WTC, Freiheitsstatue mit Anbau
const replaced = (b) => REPLACED.some((id) => b.id === id || b.id.startsWith(`${id}-`));
// ESB: OSM kennt Baujahr und Nutzung nicht, ohne sie waere die Fassade Backstein statt Kalkstein (facade.js)
const esb = osmCenter.filter(isEsb).map((b) => ({ ...b, year: 1931, use: 'office' }));
export const buildings = [...esb, ...nyc.filter((b) => !replaced(b)), ...chrysler, ...oneWtc, ...liberty, ...bridgeData.supports];
export const bridges = bridgeData.bridges; // Fahrbahnen und Tragseile, nur Grafik (src/world/bridges.js)

// Start: Mitte des hoechsten Stuecks des Empire State Building (die Antennenspitze)
export function startPoint(list = buildings) {
  const highest = list.filter(isEsb).reduce((a, b) => (top(b) > top(a) ? b : a));
  return { x: highest.x, y: top(highest), z: highest.z, vx: 0, vy: 0, vz: 0 };
}

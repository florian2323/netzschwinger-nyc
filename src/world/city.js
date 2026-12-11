// Die Stadt: Gebaeude aus NYC Open Data (public/buildings.bin, gepackt aus data/nyc/buildings.json), dazu das Empire State Building mit Stufen
// und Antenne aus OSM (data/osm/0_0.json), die Tuerme und Widerlager der Bruecken (data/bridges/bridges.json), und der Startpunkt.
import { top } from '../player/movement.js';
import osmCenter from '../../data/osm/0_0.json';
import { parkPoles, polePositions } from './poles.js';
import { createGrid } from './grid.js';
import { placeHolds } from './holds.js';
import { decodeBuildings } from './buildings-bin.js';
import { GOTHIC, towerBlocks, towerBoxes, towerPoles as polesOfTower } from './tower-shape.js';
import bridgeData from '../../data/bridges/bridges.json';
import chrysler from '../../data/landmarks/chrysler.json';
import oneWtc from '../../data/landmarks/one-wtc.json';
import liberty from '../../data/landmarks/liberty.json';

// NYC-Gebaeude binaer laden: im Browser per fetch, in Tests und Skripten (Node) von der Platte
async function loadNyc() {
  if (typeof window === 'undefined') {
    const fs = 'node:fs'; // Variable: Vite soll das Node-Modul nicht ins Browser-Buendel ziehen
    const { readFileSync } = await import(/* @vite-ignore */ fs);
    const bytes = readFileSync(new URL('../../public/buildings.bin', import.meta.url));
    return decodeBuildings(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  }
  const response = await fetch(`${import.meta.env.BASE_URL}buildings.bin`);
  return decodeBuildings(await response.arrayBuffer());
}
const nyc = await loadNyc();

export { GROUND } from '../../scripts/osm-geo.mjs'; // Boden: Manhattan vom Central Park bis in den Hafen, mit beiden Fluessen
export const ESB_ID = 'osm34633854'; // Empire State Building in OSM

const isEsb = (b) => b.id === ESB_ID || b.id.startsWith(`${ESB_ID}-`);
// Wahrzeichen von Hand (data/landmarks/): ersetzen die Bloecke aus NYC Open Data, die dort nur ein Klotz bis zum Dach sind
const REPLACED = ['nyc1036156', 'nyc1088469', 'nyc1000002', 'nyc1087229', 'nyc1088961']; // Chrysler, One WTC, Freiheitsstatue mit Anbau, 30 Hudson Yards
// 30 Hudson Yards (Task 115): NYC Open Data gibt 9 Quader gleicher Hoehe ueber 115 x 165 m (breit, Dach flach). Ersetzt durch den
// schlanken Hochhausteil (60 x 80 m), dessen Dach zum Hudson (Westen) abfaellt; gezeichnet werden genau diese Quader.
// 30 Stufen von je 1,4 m (Task 168, vorher 8 von 5,7 m), damit die Schraege glatt wirkt.
export const HUDSON_CORE = { x0: -1428, x1: -1368, z0: 90, z1: 170, steps: 30, drop: 40, height: 385.6 };
function hudsonCore({ x0, x1, z0, z1, steps, drop, height }) {
  const w = (x1 - x0) / steps;
  return Array.from({ length: steps }, (_, i) => ({
    id: `nyc1088961-s${i}`, x: x0 + w * (i + 0.5), z: (z0 + z1) / 2, width: w, depth: z1 - z0,
    height: height - (drop * (steps - 1 - i)) / (steps - 1), source: 'nyc', year: 2018, use: 'residential', floors: 68,
  }));
}
// Aussichtsplattform "Edge" (Task 146): Dreieck, das in 330 m nach Norden ausragt (im Sueden steht ein Nachbarhaus im Grundriss).
// 55 m weit statt echt rund 24 m, damit man es vom ESB (1,4 km) erkennt. Gezeichnet wird ein glattes Dreieck (landmarks.js); die
// Physik sind 28 schmale Scheiben, die hoechstens 0,5 m neben den schraegen Kanten liegen (Task 219, vorher 5 Klotzstufen mit 5 m).
export const HUDSON_EDGE = { base: 330, height: 8, reach: 55, wall: 52, tip: 3, slices: 28 };
function hudsonEdge({ x0, x1, z0 }, { base, height, reach, wall, tip, slices }) {
  const d = reach / slices;
  return Array.from({ length: slices }, (_, i) => ({
    id: `nyc1088961-e${i}`, x: (x0 + x1) / 2, z: z0 - d * (i + 0.5), width: wall - ((wall - tip) * (i + 0.5)) / slices, depth: d,
    base, height, source: 'nyc', year: 2018, use: 'office', floors: 1,
  }));
}
// Aufsaetze (Task 118): NYC Open Data gibt nur den Klotz bis zum Dach. Metropolitan Life Tower (183 m, Laterne) und New York Life
// Building (143 m, goldene Pyramide) bekommen gestufte Quader obendrauf, in der Mitte des groessten Quaders; sie zaehlen als Physik.
// Stufen: [Breite, Tiefe, Hoehe] von unten nach oben. Ids <gebaeude>-100, -101 ... (gleiche Gruppe wie der Klotz, sonst meldet die
// Gebaeudepruefung eine Ueberschneidung; Nummern ab 100 sind Aufsaetze).
export const MET_LIFE_ID = 'nyc1016741';
export const NY_LIFE_ID = 'nyc1016880';
export const NEW_YORKER_ID = 'nyc1013561'; // New Yorker Hotel, 8th Ave/34th St (Task 125): Dach 134,5 m, bekommt Stufen und das rote Leuchtschriftband
export const BOA_ID = 'nyc1087268'; // Bank of America Tower, 1 Bryant Park (Task 119): Dach 271 m, Spitze rund 366 m
function crown(list, id, steps, dx = 0) {
  const parts = list.filter((b) => b.id.startsWith(`${id}-`));
  if (!parts.length) return [];
  const main = parts.reduce((a, b) => (b.width * b.depth > a.width * a.depth ? b : a));
  let base = Math.max(...parts.map(top));
  return steps.map(([width, depth, height], i) => {
    const part = { id: `${id}-${100 + i}`, x: main.x + dx, z: main.z, width, depth, base, height, source: 'nyc', year: main.year, use: main.use, floors: 1 };
    base += height;
    return part;
  });
}
// Ein Quader ohne Nummer (id ohne "-") bekommt "-0", damit Wahrzeichen ihre Teile am Praefix "<id>-" finden
// Daily News Building (Task 175): in den NYC-Daten vier gleich hohe Scheiben. Wie am echten Haus gestuft: der Turm in der Mitte
// bleibt 145 m, die Fluegel nach Westen und Osten treten in je zwei Stufen zurueck (Task 208), die schmalen Scheiben im Norden sind niedriger.
export const NEWS_STEPS = { id: 'nyc1037546', segments: [[-Infinity, 813, 85], [813, 825, 115], [825, 877, Infinity], [877, 890, 128], [890, Infinity, 100]], north: { 1: 80, 2: 120 } };
function newsStepped(list, { id, segments, north }) {
  let n = 0;
  return list.flatMap((b) => {
    if (!b.id.startsWith(`${id}-`)) return [b];
    const cap = north[b.id.slice(id.length + 1)] ?? Infinity;
    return segments.flatMap(([from, to, top]) => {
      const x0 = Math.max(from, b.x - b.width / 2);
      const x1 = Math.min(to, b.x + b.width / 2);
      return x1 > x0 ? [{ ...b, id: `${id}-${++n}`, x: (x0 + x1) / 2, width: x1 - x0, height: Math.min(b.height, top, cap) }] : [];
    });
  });
}
const numbered = (list) => list.map((b) => (b.id === MET_LIFE_ID || b.id === NY_LIFE_ID || b.id === NEW_YORKER_ID ? { ...b, id: `${b.id}-0` } : b));
// New Yorker (Task 206): der glatte Schaft wird in drei Stufen geteilt, jede schmaler (Ruecksprung); die Dachhoehe 134,5 m bleibt
export const NEW_YORKER_TIERS = [[52, 60, 80], [44, 51, 28], [36, 42, 26.5]]; // [Breite, Tiefe, Hoehe] von unten
const newYorkerStepped = (list) => list.flatMap((b) => {
  if (b.id !== `${NEW_YORKER_ID}-0`) return [b];
  let base = 0;
  return NEW_YORKER_TIERS.map(([width, depth, height], i) => {
    const part = { ...b, id: `${NEW_YORKER_ID}-${i}`, width, depth, base, height };
    base += height;
    return part;
  });
});
// 12 flache Stufen, damit es als Pyramide liest (26 x 22 m unten, 8 x 6 m oben, 18 m hoch)
const MET_ROOF = Array.from({ length: 12 }, (_, i) => [25 - i * 1.5, 21 - i * 1.35, 1.5]);
// New York Life: zwei steinerne Ruecksprung-Stufen (-100, -101), darauf die spitze goldene Pyramide aus 16 flachen Stufen und die Spitze
const NY_ROOF = Array.from({ length: 16 }, (_, i) => [34 - i * 2, 34 - i * 2, 1.8]);
// Bank of America Tower (Task 216): duenne Glasschirme am Westende des Dachs, Oberkanten schraeg, zwei verschieden hohe Spitzen (Nordwest
// 28 m, Suedwest 20 m). Mitte und Osten bleiben frei: dort fliegt man aufs Ziel auf dem Dach und weiter; schon ein Stueck an der Nordost-
// ecke liess die Bots scheitern. Je Wand [x0, z0, x1, z1, Hoehe am Anfang, Hoehe am Ende]; je Stueck hoechstens 2,5 m Anstieg.
export const BOA_SCREENS = [[-379, -761.5, -353, -761.5, 28, 10], [-378.5, -761, -378.5, -733.5, 28, 6], [-378.5, -733.5, -378.5, -706, 6, 20], [-379, -705.5, -353, -705.5, 20, 8]];
function screens(list, id, walls) {
  const parts = list.filter((b) => b.id.startsWith(`${id}-`));
  if (!parts.length) return [];
  const base = Math.max(...parts.map(top));
  let n = 110;
  return walls.flatMap(([x0, z0, x1, z1, h0, h1]) => {
    const count = Math.ceil(Math.max(Math.hypot(x1 - x0, z1 - z0) / 16, Math.abs(h1 - h0) / 2.5));
    return Array.from({ length: count }, (_, i) => {
      const screen = [h0 + ((h1 - h0) * i) / count, h0 + ((h1 - h0) * (i + 1)) / count]; // Hoehe am Anfang und Ende des Stuecks
      const x = x0 + ((x1 - x0) * (i + 0.5)) / count;
      const z = z0 + ((z1 - z0) * (i + 0.5)) / count;
      const width = x1 === x0 ? 1 : (x1 - x0) / count;
      const depth = z1 === z0 ? 1 : (z1 - z0) / count;
      return { id: `${id}-${n++}`, x, z, width, depth, base, height: Math.max(...screen), screen, source: 'nyc', year: parts[0].year, use: parts[0].use, floors: 1 };
    });
  });
}
const crowns = (list) => [
  ...screens(list, BOA_ID, BOA_SCREENS),
  ...crown(list, MET_LIFE_ID, [...MET_ROOF, [7, 6, 6], [3, 3, 2]]), // Pyramidendach, darauf die Laterne (Task 171)
  ...crown(list, NY_LIFE_ID, [[88, 50, 6], [54, 42, 6], ...NY_ROOF, [1.5, 1.5, 5]]), // Task 174
  ...crown(list, NEW_YORKER_ID, [[30, 36, 8], [28, 32, 16], [18, 20, 8], [3, 3, 26]]), // zweite Stufe (-101) ist das Schriftband
  ...crown(list, BOA_ID, [[36, 24, 10], [18, 12, 14], [8, 6, 20], [3, 3, 50]], 45), // Kristallkrone, dann die schlanke Spitze; 45 m ostlich der Mitte, damit das Ziel (goals.js, -314/-733) auf dem freien Dach bleibt
];
const replaced = (b) => REPLACED.some((id) => b.id === id || b.id.startsWith(`${id}-`));
// ESB: OSM kennt Baujahr und Nutzung nicht, ohne sie waere die Fassade Backstein statt Kalkstein (facade.js)
const esb = osmCenter.filter(isEsb).map((b) => ({ ...b, year: 1931, use: 'office' }));
// Tuerme mit Spitzboegen (Brooklyn Bridge): die OSM-Quader fuellten die Boegen, man stiess unsichtbar an (Task 41).
// Ersetzt durch Sockel, Pfeiler und Riegel aus tower-shape.js, die Boegen bleiben frei.
const towerSupports = [];
const gothicTowers = [];
// Masten ausserhalb der Fassaden (zu polePositions dazu): freie Masten an der Nordspitze, unten die der Brueckentuerme
export const towerPoles = parkPoles();
for (const bridge of bridgeData.bridges.filter((b) => GOTHIC.includes(b.name))) {
  bridge.towers.forEach((tower, i) => {
    const blocks = towerBlocks(bridgeData.supports, tower);
    towerSupports.push(...blocks);
    gothicTowers.push(...towerBoxes(bridge, tower, blocks, `brooklyn-tower${i + 1}`));
    towerPoles.push(...polesOfTower(bridge, tower, blocks));
  });
}
const supports = bridgeData.supports.filter((b) => !towerSupports.includes(b));
export const buildings = [...esb, ...newYorkerStepped(newsStepped(numbered(nyc.filter((b) => !replaced(b))), NEWS_STEPS)), ...crowns(numbered(nyc)), ...chrysler, ...oneWtc, ...hudsonCore(HUDSON_CORE), ...hudsonEdge(HUDSON_CORE, HUDSON_EDGE), ...liberty, ...supports, ...gothicTowers];
// Task 157, seit Task 187 Standard (?halt=a schaltet ab): Wassertuerme, Kraene und Ballons als Halt auf den langen Strecken; die Quader kommen zur Stadt dazu
export const holdBoxes = [];
if (new URLSearchParams(globalThis.location?.search ?? '').get('halt') !== 'a') {
  const near = createGrid(buildings);
  const { boxes, points } = placeHolds(near, [...polePositions(buildings, near), ...towerPoles]);
  holdBoxes.push(...boxes);
  buildings.push(...boxes);
  towerPoles.push(...points);
}
export const bridges = bridgeData.bridges; // Fahrbahnen und Tragseile, nur Grafik (src/world/bridges.js)

// Start: Mitte des hoechsten Stuecks des Empire State Building (die Antennenspitze)
export function startPoint(list = buildings) {
  const highest = list.filter(isEsb).reduce((a, b) => (top(b) > top(a) ? b : a));
  return { x: highest.x, y: top(highest), z: highest.z, vx: 0, vy: 0, vz: 0 };
}

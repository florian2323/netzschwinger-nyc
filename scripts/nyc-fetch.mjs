// Laedt die Gebaeudeumrisse der Stadt New York (NYC Open Data, "Building Footprints") fuer den ganzen Boden.
// Aufruf: node scripts/nyc-fetch.mjs [--neu]   schreibt data/nyc/raw.json; vorhandene Datei bleibt ohne --neu.
// Eine Abfrage reicht (etwa 10000 Gebaeude, unter einer Minute); Hoehe height_roof in Fuss.
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toLatLon } from './osm-geo.mjs';

const URL = 'https://data.cityofnewyork.us/resource/5zhs-2jue.json';
const HALF = 1200; // m, wie GROUND_HALF in scripts/check-buildings.mjs
const FILE = 'data/nyc/raw.json';

// Umschliessendes Laenge/Breite-Rechteck des (gedrehten) Bodens
export function bounds(half = HALF) {
  const corners = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([x, z]) => toLatLon(x, z));
  const lats = corners.map((c) => c.lat);
  const lons = corners.map((c) => c.lon);
  return { north: Math.max(...lats), south: Math.min(...lats), west: Math.min(...lons), east: Math.max(...lons) };
}

async function fetchAll() {
  const b = bounds();
  const params = new URLSearchParams({
    $select: 'bin,name,height_roof,the_geom',
    $where: `within_box(the_geom, ${b.north}, ${b.west}, ${b.south}, ${b.east})`,
    $order: 'bin',
    $limit: '50000',
  });
  const res = await fetch(`${URL}?${params}`);
  if (!res.ok) throw new Error(`NYC Open Data antwortet mit ${res.status}`);
  return res.json();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (existsSync(FILE) && !process.argv.includes('--neu')) {
    console.log(`${FILE} ist schon da (--neu laedt neu).`);
  } else {
    const list = await fetchAll();
    mkdirSync('data/nyc', { recursive: true });
    writeFileSync(FILE, `${JSON.stringify(list)}\n`);
    console.log(`${FILE}: ${list.length} Gebaeude.`);
  }
}

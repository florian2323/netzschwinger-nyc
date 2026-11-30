// Laedt die Gebaeudeumrisse der Stadt New York (NYC Open Data, "Building Footprints") fuer den ganzen Boden.
// Aufruf: node scripts/nyc-fetch.mjs [--neu]   schreibt data/nyc/raw.json; vorhandene Datei bleibt ohne --neu.
// Eine Abfrage reicht (etwa 10000 Gebaeude, unter einer Minute); Hoehe height_roof in Fuss.
// Dazu PLUTO (data/nyc/pluto.json): Nutzung und Stockwerke je Grundstueck, verknuepft ueber mappluto_bbl.
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toLatLon } from './osm-geo.mjs';

const URL = 'https://data.cityofnewyork.us/resource/5zhs-2jue.json';
const HALF = 1200; // m, wie GROUND_HALF in scripts/check-buildings.mjs
const FILE = 'data/nyc/raw.json';
const PLUTO_URL = 'https://data.cityofnewyork.us/resource/64uk-42ks.json';
const PLUTO_FILE = 'data/nyc/pluto.json';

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
    $select: 'bin,name,height_roof,construction_year,mappluto_bbl,the_geom',
    $where: `within_box(the_geom, ${b.north}, ${b.west}, ${b.south}, ${b.east})`,
    $order: 'bin',
    $limit: '50000',
  });
  const res = await fetch(`${URL}?${params}`);
  if (!res.ok) throw new Error(`NYC Open Data antwortet mit ${res.status}`);
  return res.json();
}

// PLUTO (Grundstuecksdaten): Nutzung (Gebaeudeklasse), Stockwerke, Baujahr je Grundstueck (bbl).
// Abfrage ueber Laenge/Breite des Grundstuecks; der Dienst ist zeitweise ueberlastet, darum mit Wiederholung.
async function fetchPluto() {
  const b = bounds();
  const params = new URLSearchParams({
    $select: 'bbl,bldgclass,numfloors,yearbuilt',
    $where: `borough='MN' AND latitude between ${b.south} and ${b.north} AND longitude between ${b.west} and ${b.east}`,
    $order: 'bbl',
    $limit: '50000',
  });
  for (let round = 1; round <= 4; round++) {
    const res = await fetch(`${PLUTO_URL}?${params}`);
    if (res.ok) return (await res.json()).map((p) => ({ bbl: String(Math.round(Number(p.bbl))), cls: p.bldgclass ?? null, floors: p.numfloors ? Number(p.numfloors) : null, year: p.yearbuilt ? Number(p.yearbuilt) : null }));
    console.log(`PLUTO antwortet mit ${res.status}, Runde ${round} von 4`);
    await new Promise((r) => setTimeout(r, 10000));
  }
  throw new Error('PLUTO nicht erreichbar');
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
  if (existsSync(PLUTO_FILE) && !process.argv.includes('--neu')) {
    console.log(`${PLUTO_FILE} ist schon da (--neu laedt neu).`);
  } else {
    const pluto = await fetchPluto();
    writeFileSync(PLUTO_FILE, `${JSON.stringify(pluto)}\n`);
    console.log(`${PLUTO_FILE}: ${pluto.length} Grundstuecke.`);
  }
}

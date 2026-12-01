// Laedt die Gebaeudeumrisse der Stadt New York (NYC Open Data, "Building Footprints") fuer den ganzen Boden (GROUND in osm-geo.mjs).
// Aufruf: node scripts/nyc-fetch.mjs [--neu]   schreibt data/nyc/raw.json; vorhandene Datei bleibt ohne --neu.
// Eine Abfrage reicht (einige 10000 Gebaeude, unter einer Minute); Hoehe height_roof in Fuss.
// Dazu PLUTO (data/nyc/pluto.json): Nutzung und Stockwerke je Grundstueck, verknuepft ueber mappluto_bbl.
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toLatLon, GROUND } from './osm-geo.mjs';

const URL = 'https://data.cityofnewyork.us/resource/5zhs-2jue.json';
const FILE = 'data/nyc/raw.json';
const LIMIT = 100000; // ganz Manhattan hat etwa 45 000 Gebaeude; erreicht eine Abfrage die Grenze, fehlt etwas (Fehler unten)
const PLUTO_URL = 'https://data.cityofnewyork.us/resource/64uk-42ks.json';
const PLUTO_FILE = 'data/nyc/pluto.json';

// Umschliessendes Laenge/Breite-Rechteck des (gedrehten) Bodens
export function bounds(g = GROUND) {
  const corners = [[g.minX, g.minZ], [g.maxX, g.minZ], [g.maxX, g.maxZ], [g.minX, g.maxZ]].map(([x, z]) => toLatLon(x, z));
  const lats = corners.map((c) => c.lat);
  const lons = corners.map((c) => c.lon);
  return { north: Math.max(...lats), south: Math.min(...lats), west: Math.min(...lons), east: Math.max(...lons) };
}

async function fetchAll() {
  const b = bounds();
  const params = new URLSearchParams({
    $select: 'bin,name,height_roof,construction_year,mappluto_bbl,the_geom',
    $where: `bin between 1000000 and 1999999 AND within_box(the_geom, ${b.north}, ${b.west}, ${b.south}, ${b.east})`, // nur Manhattan (BIN 1...)
    $order: 'bin',
    $limit: String(LIMIT),
  });
  return (await fetchRetry(`${URL}?${params}`, 'NYC Open Data')).json();
}

// Der Dienst ist zeitweise ueberlastet (503), darum mit Wiederholung
async function fetchRetry(url, name) {
  for (let round = 1; round <= 4; round++) {
    const res = await fetch(url);
    if (res.ok) return res;
    console.log(`${name} antwortet mit ${res.status}, Runde ${round} von 4`);
    await new Promise((r) => setTimeout(r, 10000));
  }
  throw new Error(`${name} nicht erreichbar`);
}

// PLUTO (Grundstuecksdaten): Nutzung (Gebaeudeklasse), Stockwerke, Baujahr je Grundstueck (bbl).
// Abfrage ueber Laenge/Breite des Grundstuecks.
async function fetchPluto() {
  const b = bounds();
  const params = new URLSearchParams({
    $select: 'bbl,bldgclass,numfloors,yearbuilt',
    $where: `borough='MN' AND latitude between ${b.south} and ${b.north} AND longitude between ${b.west} and ${b.east}`,
    $order: 'bbl',
    $limit: String(LIMIT),
  });
  const res = await fetchRetry(`${PLUTO_URL}?${params}`, 'PLUTO');
  return (await res.json()).map((p) => ({ bbl: String(Math.round(Number(p.bbl))), cls: p.bldgclass ?? null, floors: p.numfloors ? Number(p.numfloors) : null, year: p.yearbuilt ? Number(p.yearbuilt) : null }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (existsSync(FILE) && !process.argv.includes('--neu')) {
    console.log(`${FILE} ist schon da (--neu laedt neu).`);
  } else {
    const list = await fetchAll();
    if (list.length >= LIMIT) throw new Error(`${list.length} Gebaeude: Abfragegrenze erreicht, es fehlen welche`);
    mkdirSync('data/nyc', { recursive: true });
    writeFileSync(FILE, `${JSON.stringify(list)}\n`);
    console.log(`${FILE}: ${list.length} Gebaeude.`);
  }
  if (existsSync(PLUTO_FILE) && !process.argv.includes('--neu')) {
    console.log(`${PLUTO_FILE} ist schon da (--neu laedt neu).`);
  } else {
    const pluto = await fetchPluto();
    if (pluto.length >= LIMIT) throw new Error(`${pluto.length} Grundstuecke: Abfragegrenze erreicht, es fehlen welche`);
    writeFileSync(PLUTO_FILE, `${JSON.stringify(pluto)}\n`);
    console.log(`${PLUTO_FILE}: ${pluto.length} Grundstuecke.`);
  }
}

// Rechnet die NYC-Gebaeudeumrisse in Quader im eigenen Format um (siehe directives/code.md).
// Aufruf: node scripts/nyc-convert.mjs   liest data/nyc/raw.json, schreibt data/nyc/buildings.json.
// Regeln:
// - Aeusserer Ring des Umrisses -> Rechtecke auf dem gemeinsamen 1-m-Raster (rectangles aus osm-convert.mjs, Spielraum SLACK); Hoefe werden gefuellt.
// - Hoehe height_roof (Fuss) in Meter; ein Gebaeude ist ein Block vom Boden bis zum Dach (keine Stufen).
// - Es bleibt, wessen Umriss ganz auf dem Boden (GROUND in osm-geo.mjs) liegt.
// - Ueberlagern sich zwei Umrisse schon in den Quelldaten, behaelt das hoehere Gebaeude die Flaeche;
//   die ueberlappenden Stuecke des niedrigeren fallen weg und werden gemeldet.
// - Dazu je Gebaeude: year (Baujahr), use (Nutzung aus der PLUTO-Gebaeudeklasse), floors (Stockwerke) fuer die Fassaden.
// - Nur Manhattan (BIN beginnt mit 1): Brooklyn, Queens und New Jersey bleiben flach im Luftbild.
// - Das Empire State Building fehlt hier: es kommt mit Stufen und Antenne aus OSM (data/osm/0_0.json).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toLocal, GROUND } from './osm-geo.mjs';
import { rectangles, formatBuildings } from './osm-convert.mjs';

const FEET = 0.3048;
export const ESB_BIN = '1015862';
const round = (v) => Math.round(v * 10) / 10;
const OVERLAP_TOLERANCE = 1; // m, wie in scripts/check-buildings.mjs
export const SLACK = 3; // m: schraege Kanten in Stufen von hoechstens 3 m statt 1 m (Downtown liegt nicht im Raster von Midtown; halbiert die Quader)
const ALWAYS_RASTER = 2; // immer aufs 1-m-Raster: ein ganzes Rechteck ragt bei schraegen Gebaeuden bis 6 m in den Nachbarn

// PLUTO-Gebaeudeklasse (erster Buchstabe) -> Nutzung
const USE = { O: 'office', H: 'hotel', K: 'retail', C: 'residential', D: 'residential', R: 'residential', S: 'residential', A: 'residential', B: 'residential' };

export function convert(raw, pluto = [], slack = SLACK) {
  const lots = new Map(pluto.map((p) => [p.bbl, p]));
  const problems = [];
  const result = [];
  const binCount = new Map();
  for (const f of raw) {
    if (f.bin === ESB_BIN || !String(f.bin).startsWith('1')) continue; // nur Manhattan (BIN 1...)
    const label = `bin ${f.bin}`;
    const ring = f.the_geom?.coordinates?.[0]?.[0];
    if (!ring || ring.length < 4) { problems.push(`${label}: kein Grundriss`); continue; }
    const height = Number(f.height_roof) * FEET;
    if (!(height > 0)) { problems.push(`${label}: ohne Hoehe`); continue; }
    const poly = ring.slice(0, -1).map(([lon, lat]) => toLocal(lat, lon));
    const xs = poly.map((p) => p.x);
    const zs = poly.map((p) => p.z);
    const box = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    if (box.minX < GROUND.minX || box.maxX > GROUND.maxX || box.minZ < GROUND.minZ || box.maxZ > GROUND.maxZ) continue;
    const lot = lots.get(String(Math.round(Number(f.mappluto_bbl ?? 0))));
    const extra = {};
    const year = Number(f.construction_year) || lot?.year || 0;
    if (year > 1700) extra.year = year;
    extra.use = USE[lot?.cls?.[0]] ?? 'other';
    if (lot?.floors > 0) extra.floors = lot.floors;
    const boxes = rectangles(poly, box, ALWAYS_RASTER, 1, slack).map((r) => ({
      x: round((r.minX + r.maxX) / 2), z: round((r.minZ + r.maxZ) / 2), width: round(r.maxX - r.minX), depth: round(r.maxZ - r.minZ),
      height: round(height), source: 'nyc', ...extra,
    }));
    if (boxes.length === 0) { problems.push(`${label}: Grundriss kleiner als das 1-m-Raster`); continue; }
    // Platzhalter-BIN (z. B. 1000000) tragen mehrere Gebaeude: ab dem zweiten mit laufender Nummer (nyc1000000b2)
    const seen = (binCount.get(f.bin) ?? 0) + 1;
    binCount.set(f.bin, seen);
    const name = seen === 1 ? `nyc${f.bin}` : `nyc${f.bin}b${seen}`;
    boxes.forEach((b, n) => result.push({ id: boxes.length === 1 ? name : `${name}-${n + 1}`, ...b }));
  }
  const kept = withoutOverlaps(result, problems);
  kept.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { buildings: kept, problems };
}

const BUCKET = 50; // m, grobes Raster, damit nur nahe Quader verglichen werden

function withoutOverlaps(list, problems) {
  const kept = [];
  const buckets = new Map();
  const group = (id) => id.replace(/-\d+$/, '');
  const keys = (b) => {
    const out = [];
    for (let i = Math.floor((b.x - b.width / 2) / BUCKET); i <= Math.floor((b.x + b.width / 2) / BUCKET); i++) {
      for (let k = Math.floor((b.z - b.depth / 2) / BUCKET); k <= Math.floor((b.z + b.depth / 2) / BUCKET); k++) out.push(`${i},${k}`);
    }
    return out;
  };
  for (const b of [...list].sort((p, q) => q.height - p.height || (p.id < q.id ? -1 : 1))) {
    const near = keys(b).flatMap((key) => buckets.get(key) ?? []);
    const hit = near.find((k) => group(k.id) !== group(b.id)
      && (k.width + b.width) / 2 - Math.abs(k.x - b.x) > OVERLAP_TOLERANCE
      && (k.depth + b.depth) / 2 - Math.abs(k.z - b.z) > OVERLAP_TOLERANCE);
    if (hit) { problems.push(`${b.id}: liegt in ${hit.id} (Umrisse ueberlagern sich in den Quelldaten), weggelassen`); continue; }
    kept.push(b);
    for (const key of keys(b)) buckets.set(key, [...(buckets.get(key) ?? []), b]);
  }
  return kept;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { buildings, problems } = convert(JSON.parse(readFileSync('data/nyc/raw.json', 'utf8')), JSON.parse(readFileSync('data/nyc/pluto.json', 'utf8')));
  writeFileSync('data/nyc/buildings.json', formatBuildings(buildings));
  console.log(`data/nyc/buildings.json: ${buildings.length} Quader, ${problems.length} Probleme`);
  for (const p of problems) console.log(`  - ${p}`);
}

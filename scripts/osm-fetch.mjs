// Laedt Gebaeude und Gebaeudeteile einer Kachel ueber die Overpass-API nach data/osm/raw/<kachel>.json.
// Aufruf: node scripts/osm-fetch.mjs <kachel> | --alle  [--neu]   z. B. 0_0. Vorhandene Dateien bleiben ohne --neu unangetastet.
// --alle laedt alle fehlenden Kacheln nacheinander, mit Pause dazwischen (die Server sind kostenlos und oft ausgelastet).
// Daten (c) OpenStreetMap-Mitwirkende, Lizenz ODbL.
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseTile, toLatLon, allTiles } from './osm-geo.mjs';

const SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const ROUNDS = 4; // so oft wird die Serverliste durchprobiert
const PAUSE_MS = 15000; // Wartezeit zwischen den Runden und zwischen zwei Kacheln

export function tileQuery(name) {
  const t = parseTile(name);
  const corners = [[t.minX, t.minZ], [t.maxX, t.minZ], [t.maxX, t.maxZ], [t.minX, t.maxZ]].map(([x, z]) => toLatLon(x, z));
  const poly = corners.map((c) => `${c.lat.toFixed(7)} ${c.lon.toFixed(7)}`).join(' ');
  return `[out:json][timeout:90];(way["building"](poly:"${poly}");way["building:part"](poly:"${poly}"););out tags geom;`;
}

async function fetchOnce(url, query) {
  const res = await fetch(url, {
    method: 'POST',
    body: `data=${encodeURIComponent(query)}`,
    headers: { 'User-Agent': 'netzschwinger-lernprojekt', 'Content-Type': 'application/x-www-form-urlencoded' },
    signal: AbortSignal.timeout(120000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (!text.trimStart().startsWith('{')) throw new Error('Server ausgelastet (Antwort ist kein JSON)');
  const json = JSON.parse(text);
  if (json.remark && /error|timed out/i.test(json.remark)) throw new Error(`Server meldet: ${json.remark}`);
  return json;
}

export async function fetchTile(name) {
  const { json, server } = await overpass(tileQuery(name), `Kachel ${name}`);
  return { tile: name, fetched: new Date().toISOString().slice(0, 10), server, osm_base: json.osm3s?.timestamp_osm_base, elements: json.elements };
}

// Overpass-Abfrage mit Serverwechsel und Wiederholung (auch fuer scripts/bridges-fetch.mjs)
export async function overpass(query, what) {
  for (let round = 1; round <= ROUNDS; round++) {
    for (const server of SERVERS) {
      try {
        return { json: await fetchOnce(server, query), server };
      } catch (e) {
        console.log(`  ${new URL(server).host}: ${e.message}`);
      }
    }
    if (round < ROUNDS) await new Promise((r) => setTimeout(r, PAUSE_MS));
  }
  throw new Error(`${what}: kein Server hat geantwortet`);
}

async function saveTile(name) {
  const file = `data/osm/raw/${name}.json`;
  if (existsSync(file) && !process.argv.includes('--neu')) {
    console.log(`${file} ist schon da (mit --neu neu laden)`);
    return false;
  }
  console.log(`Lade Kachel ${name} ...`);
  const data = await fetchTile(name);
  mkdirSync('data/osm/raw', { recursive: true });
  // eine Zeile pro Element: kleine Diffs, wenn eine Kachel neu geladen wird
  const { elements, ...head } = data;
  writeFileSync(file, `${JSON.stringify(head).slice(0, -1)},"elements":[\n${elements.map((e) => JSON.stringify(e)).join(',\n')}\n]}\n`);
  console.log(`${file}: ${elements.length} Elemente`);
  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = process.argv[2];
  if (arg === '--alle') {
    for (const name of allTiles()) {
      if (await saveTile(name)) await new Promise((r) => setTimeout(r, PAUSE_MS));
    }
  } else {
    parseTile(arg);
    await saveTile(arg);
  }
}

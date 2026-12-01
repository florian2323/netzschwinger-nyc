// Laedt die grossen Bruecken (East River und George Washington Bridge) aus OpenStreetMap: Umriss der Bruecke (man_made=bridge) und ihre Stuetzen
// (bridge:support: Tuerme/pylon, Widerlager/abutment) nach data/bridges/raw.json.
// Aufruf: node scripts/bridges-fetch.mjs [--neu]   Vorhandene Datei bleibt ohne --neu.
// Daten (c) OpenStreetMap-Mitwirkende, Lizenz ODbL.
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { overpass } from './osm-fetch.mjs';

const FILE = 'data/bridges/raw.json';
export const NAMES = ['Brooklyn Bridge', 'Manhattan Bridge', 'Williamsburg Bridge', 'Queensboro Bridge', 'George Washington Bridge'];

const names = NAMES.join('|');
const QUERY = `[out:json][timeout:90];
(way["man_made"="bridge"]["name"~"^(${names})$"];rel["man_made"="bridge"]["name"~"^(${names})$"];)->.b;
way(r.b)->.members;
(.b;.members;)->.all;
(.all;nwr(around.all:20)["bridge:support"];);
out geom;`; // geom mit Mitgliedern (Relation der Manhattan Bridge)

if (existsSync(FILE) && !process.argv.includes('--neu')) {
  console.log(`${FILE} ist schon da (--neu laedt neu).`);
} else {
  const { json, server } = await overpass(QUERY, 'Bruecken');
  mkdirSync('data/bridges', { recursive: true });
  const head = { fetched: new Date().toISOString().slice(0, 10), server, osm_base: json.osm3s?.timestamp_osm_base };
  writeFileSync(FILE, `${JSON.stringify(head).slice(0, -1)},"elements":[\n${json.elements.map((e) => JSON.stringify(e)).join(',\n')}\n]}\n`);
  console.log(`${FILE}: ${json.elements.length} Elemente`);
}

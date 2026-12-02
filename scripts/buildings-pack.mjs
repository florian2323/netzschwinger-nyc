// Packt data/nyc/buildings.json als Binaerdatei public/buildings.bin, die das Spiel per fetch laedt (src/world/buildings-bin.js).
// Aufruf: node scripts/buildings-pack.mjs (laeuft in npm run nyc nach der Umrechnung)
import { readFileSync, writeFileSync } from 'node:fs';
import { encodeBuildings } from '../src/world/buildings-bin.js';

const list = JSON.parse(readFileSync('data/nyc/buildings.json', 'utf8'));
const bytes = encodeBuildings(list);
writeFileSync('public/buildings.bin', bytes);
console.log(`public/buildings.bin: ${list.length} Gebaeude, ${(bytes.length / 1e6).toFixed(1)} MB`);

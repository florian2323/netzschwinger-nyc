// Prueft Gebaeudedaten: Schema und Ueberschneidungen am Boden. Format siehe directives/code.md.
// Aufruf: node scripts/check-buildings.mjs [datei ...]   (Standard: tests/fixtures/simple-city.json), Exit 1 bei Fehlern.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createGrid } from '../src/world/grid.js';
import { GROUND } from './osm-geo.mjs';

const NUMBER_KEYS = ['x', 'z', 'width', 'depth', 'height'];
const POSITIVE_KEYS = ['width', 'depth', 'height'];
const SOURCES = ['estimate', 'osm', 'nyc'];
const OVERLAP_TOLERANCE = 1; // m, gemeinsame Waende echter Gebaeude ueberlappen nach dem Runden leicht

// Teile eines gestapelten Gebaeudes heissen <gebaeude>-<n>, z. B. esb-1.
export const groupOf = (id) => id.replace(/-\d+$/, '');

export function buildingErrors(list) {
  if (!Array.isArray(list)) return ['keine Liste'];
  const errors = [];
  const ids = new Set();
  list.forEach((b, i) => {
    const where = `Eintrag ${i} (${b?.id ?? 'ohne id'})`;
    if (typeof b?.id !== 'string' || b.id === '') errors.push(`${where}: id fehlt`);
    else if (ids.has(b.id)) errors.push(`${where}: id doppelt`);
    else ids.add(b.id);
    for (const k of NUMBER_KEYS) {
      if (!Number.isFinite(b?.[k])) errors.push(`${where}: ${k} fehlt oder ist keine Zahl`);
    }
    for (const k of POSITIVE_KEYS) {
      if (Number.isFinite(b?.[k]) && b[k] <= 0) errors.push(`${where}: ${k} muss > 0 sein`);
    }
    if (b?.base !== undefined && !(Number.isFinite(b.base) && b.base >= 0)) errors.push(`${where}: base muss eine Zahl >= 0 sein`);
    if (!SOURCES.includes(b?.source)) errors.push(`${where}: source muss einer von ${SOURCES.join(', ')} sein`);
    if (Number.isFinite(b?.x) && Number.isFinite(b?.width) && (b.x - b.width / 2 < GROUND.minX || b.x + b.width / 2 > GROUND.maxX)) errors.push(`${where}: ragt in x ueber den Boden hinaus`);
    if (Number.isFinite(b?.z) && Number.isFinite(b?.depth) && (b.z - b.depth / 2 < GROUND.minZ || b.z + b.depth / 2 > GROUND.maxZ)) errors.push(`${where}: ragt in z ueber den Boden hinaus`);
  });
  if (errors.length === 0) errors.push(...overlapErrors(list));
  return errors;
}

// Grundflaechen verschiedener Gebaeude duerfen sich nicht ueberschneiden (Beruehren und bis 1 m Ueberlappung erlaubt).
// Verglichen werden nur Nachbarn aus dem Raster (src/world/grid.js), sonst dauert es bei Tausenden Quadern Sekunden.
function overlapErrors(list) {
  const errors = [];
  const near = createGrid(list);
  const index = new Map(list.map((b, i) => [b, i]));
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const others = near(a.x, a.z, Math.max(a.width, a.depth) / 2).map((b) => index.get(b)).filter((j) => j > i).sort((p, q) => p - q);
    for (const j of others) {
      const b = list[j];
      if (groupOf(a.id) === groupOf(b.id)) continue;
      if (a.hold || b.hold) continue; // Wassertuerme, Kraene, Ballons stehen auf Daechern oder schweben; tests/holds.test.js prueft sie in 3D
      const overlapX = (a.width + b.width) / 2 - Math.abs(a.x - b.x) > OVERLAP_TOLERANCE;
      const overlapZ = (a.depth + b.depth) / 2 - Math.abs(a.z - b.z) > OVERLAP_TOLERANCE;
      if (overlapX && overlapZ) errors.push(`${a.id} und ${b.id} ueberschneiden sich am Boden`);
    }
  }
  return errors;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = process.argv.length > 2 ? process.argv.slice(2) : ['tests/fixtures/simple-city.json'];
  for (const file of files) {
    const errors = buildingErrors(JSON.parse(readFileSync(file, 'utf8')));
    if (errors.length) {
      console.log(`${file}: ${errors.length} Fehler`);
      for (const e of errors) console.log(`  - ${e}`);
      process.exitCode = 1;
    } else {
      console.log(`${file}: in Ordnung`);
    }
  }
}

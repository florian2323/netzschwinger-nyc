// Rechnet OSM-Rohdaten einer Kachel in Quader im eigenen Format um (siehe directives/code.md).
// Aufruf: node scripts/osm-convert.mjs <kachel> | --alle   liest data/osm/raw/<kachel>.json, schreibt data/osm/<kachel>.json.
// Regeln:
// - Grundriss -> achsenparalleles Rechteck im Spielraster (Raster ist an Manhattan ausgerichtet, siehe osm-geo.mjs).
//   Fuellt der Grundriss weniger als 95 % seines Rechtecks (z. B. L-Form), wird er auf einem 1-m-Raster
//   in mehrere Rechtecke zerlegt; Teile eines Gebaeudes heissen dann osm<gebaeude>-<n>.
// - Hoehe aus height (m oder ft), sonst building:levels * 3,2 m; Unterkante aus min_height bzw. building:min_level.
// - Hat ein Gebaeude Gebaeudeteile (building:part), zaehlen die Teile plus der Umriss als Sockel.
// - Ein Element gehoert zu der Kachel, in der die Mitte seines Grundrisses liegt (keine Doppelten an Kachelgrenzen).
// - Ohne Hoehe oder ohne Grundriss: wird ausgelassen und als Problem gemeldet.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toLocal, parseTile, allTiles } from './osm-geo.mjs';

export const LEVEL_HEIGHT = 3.2; // m pro Etage
const round = (v) => Math.round(v * 10) / 10;
export const MIN_FILL = 0.95; // darunter wird der Grundriss in Rechtecke zerlegt
const CELL = 1; // m, Raster fuer die Zerlegung (global, damit Nachbarn sich nicht ueberschneiden)

// "443.2", "12 m", "100'", "100 ft" -> Meter, sonst null
export function parseLength(value) {
  if (value === undefined) return null;
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*(m|ft|')?\s*$/.exec(String(value));
  if (!m) return null;
  const v = Number(m[1]);
  return m[2] === 'ft' || m[2] === "'" ? v * 0.3048 : v;
}

function heights(tags) {
  const levels = (key) => (tags[key] !== undefined && Number.isFinite(Number(tags[key])) ? Number(tags[key]) * LEVEL_HEIGHT : null);
  const topY = parseLength(tags.height) ?? levels('building:levels');
  const base = parseLength(tags.min_height) ?? levels('building:min_level') ?? 0;
  return { topY, base };
}

function inside(p, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if ((a.z > p.z) !== (b.z > p.z) && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) hit = !hit;
  }
  return hit;
}

const area = (poly) => Math.abs(poly.reduce((sum, p, i) => { const q = poly[(i + 1) % poly.length]; return sum + p.x * q.z - q.x * p.z; }, 0)) / 2;

// Rechtecke { minX, maxX, minZ, maxZ } fuer einen Grundriss: das umschliessende Rechteck oder eine Zerlegung.
// minFill > 1 zerlegt immer; dann ueberschneiden sich Nachbarn nie (jede Rasterzelle gehoert hoechstens einem Grundriss).
// slack (in Rasterfeldern): Zeilen, deren Spanne hoechstens so weit von der ersten Zeile des Rechtecks abweicht, kommen dazu;
// das Rechteck schrumpft dabei auf den gemeinsamen Kern. Schraege Kanten werden so zu wenigen Stufen statt einer je Rasterzeile,
// das Gebaeude wird hoechstens slack Felder je Seite kleiner, nie groesser (keine neuen Ueberschneidungen mit Nachbarn).
export function rectangles(poly, box, minFill = MIN_FILL, cell = CELL, slack = 0) {
  const boxArea = (box.maxX - box.minX) * (box.maxZ - box.minZ);
  if (area(poly) >= minFill * boxArea) return [box];
  const x0 = Math.floor(box.minX / cell);
  const x1 = Math.ceil(box.maxX / cell);
  const done = [];
  let open = []; // Rechtecke, die bis zur vorigen Zeile reichen: { a0, b0 (Spanne der ersten Zeile), a, b (Kern), z0 }
  let cz = Math.floor(box.minZ / cell);
  const close = (r, zEnd) => done.push({ minX: r.a * cell, maxX: r.b * cell, minZ: r.z0 * cell, maxZ: zEnd * cell });
  for (; cz < Math.ceil(box.maxZ / cell); cz++) {
    const runs = [];
    let start = null;
    for (let cx = x0; cx <= x1; cx++) {
      const isIn = cx < x1 && inside({ x: (cx + 0.5) * cell, z: (cz + 0.5) * cell }, poly);
      if (isIn && start === null) start = cx;
      if (!isIn && start !== null) { runs.push([start, cx]); start = null; }
    }
    const next = [];
    for (const [a, b] of runs) {
      const i = open.findIndex((r) => Math.abs(a - r.a0) <= slack && Math.abs(b - r.b0) <= slack && Math.min(b, r.b) > Math.max(a, r.a));
      if (i >= 0) {
        const [r] = open.splice(i, 1);
        r.a = Math.max(r.a, a);
        r.b = Math.min(r.b, b);
        next.push(r);
      } else next.push({ a0: a, b0: b, a, b, z0: cz });
    }
    for (const r of open) close(r, cz);
    open = next;
  }
  for (const r of open) close(r, cz);
  return done.sort((p, q) => p.minZ - q.minZ || p.minX - q.minX);
}

export function convert(raw, tileName) {
  const tile = parseTile(tileName);
  const problems = [];
  const items = [];
  for (const e of raw.elements) {
    const label = `${e.type}/${e.id}`;
    if (e.type !== 'way' || !Array.isArray(e.geometry) || e.geometry.length < 4) {
      problems.push(`${label}: kein Grundriss`);
      continue;
    }
    const poly = e.geometry.slice(0, -1).map((g) => toLocal(g.lat, g.lon));
    const xs = poly.map((p) => p.x);
    const zs = poly.map((p) => p.z);
    const center = { x: xs.reduce((a, b) => a + b) / xs.length, z: zs.reduce((a, b) => a + b) / zs.length };
    items.push({ e, label, poly, center, isPart: e.tags['building:part'] !== undefined && e.tags.building === undefined,
      box: { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) } });
  }

  const outlines = items.filter((it) => !it.isPart);
  const parts = items.filter((it) => it.isPart);
  const owner = new Map(parts.map((p) => [p, outlines.find((o) => inside(p.center, o.poly)) ?? null]));
  const hasParts = new Set([...owner.values()].filter(Boolean));

  // Je Gebaeude die Stuecke sammeln: ohne Teile der Umriss; mit Teilen der Umriss als Sockel (bis zur
  // niedrigsten Unterkante der Teile ueber dem Boden) und die Teile von unten nach oben.
  const groups = new Map();
  const add = (key, it, tags) => { if (!groups.has(key)) groups.set(key, []); groups.get(key).push({ it, tags }); };
  for (const o of outlines) {
    if (!hasParts.has(o)) { add(o.e.id, o, o.e.tags); continue; }
    const bases = parts.filter((p) => owner.get(p) === o).map((p) => heights(p.e.tags).base).filter((v) => v > 0);
    if (bases.length) add(o.e.id, o, { height: String(Math.min(...bases)) });
  }
  const sortedParts = [...parts].sort((a, b) => heights(a.e.tags).base - heights(b.e.tags).base || a.e.id - b.e.id);
  for (const p of sortedParts) add(owner.get(p)?.e.id ?? p.e.id, p, p.e.tags);

  const result = [];
  for (const [key, pieces] of groups) {
    const boxes = [];
    for (const { it, tags } of pieces) {
      const inTile = it.center.x >= tile.minX && it.center.x < tile.maxX && it.center.z >= tile.minZ && it.center.z < tile.maxZ;
      if (!inTile) continue;
      const { topY, base } = heights(tags);
      if (topY === null) { problems.push(`${it.label}: ohne Hoehe`); continue; }
      if (topY - base <= 0) { problems.push(`${it.label}: Hoehe ${topY} nicht ueber Unterkante ${base}`); continue; }
      for (const r of rectangles(it.poly, it.box)) {
        const b = { x: round((r.minX + r.maxX) / 2), z: round((r.minZ + r.maxZ) / 2), width: round(r.maxX - r.minX), depth: round(r.maxZ - r.minZ) };
        if (base > 0) b.base = round(base);
        b.height = round(topY - base);
        b.source = 'osm';
        boxes.push(b);
      }
    }
    boxes.forEach((b, n) => result.push({ id: boxes.length === 1 ? `osm${key}` : `osm${key}-${n + 1}`, ...b }));
  }
  result.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { buildings: result, problems };
}

export const formatBuildings = (list) => `[\n${list.map((b) => `  ${JSON.stringify(b).replace(/,"/g, ', "').replace(/":/g, '": ').replace(/^\{/, '{ ').replace(/\}$/, ' }')}`).join(',\n')}\n]\n`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = process.argv[2];
  const tiles = arg === '--alle' ? allTiles().filter((t) => existsSync(`data/osm/raw/${t}.json`)) : [arg];
  for (const name of tiles) {
    const raw = JSON.parse(readFileSync(`data/osm/raw/${name}.json`, 'utf8'));
    const { buildings, problems } = convert(raw, name);
    writeFileSync(`data/osm/${name}.json`, formatBuildings(buildings));
    console.log(`Kachel ${name}: ${buildings.length} Quader, ${problems.length} Probleme`);
    for (const p of problems) console.log(`  - ${p}`);
  }
}

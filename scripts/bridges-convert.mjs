// Rechnet die Bruecken aus data/bridges/raw.json um in data/bridges/bridges.json.
// Aufruf: node scripts/bridges-convert.mjs
// Regeln:
// - Stuetzen mit Hoehe (Tuerme, Widerlager) werden Quader im Gebaeudeformat (directives/code.md, source "osm"): man kann
//   sein Seil daran haengen und darauf landen. Ueberschneiden sie ein NYC-Gebaeude, bleibt das NYC-Gebaeude.
// - Fahrbahn: Achse und Breite aus dem Umriss (Hauptachse der Umrisspunkte). Auf Hoehe `height` aus OSM (Durchfahrtshoehe,
//   sonst DECK_SHARE der Turmhoehe, mindestens DECK_HEIGHT) zwischen den aeusseren Tuermen, zu den Enden hin auf den Boden. Nur Grafik: die Physik kennt nur
//   achsenparallele Quader, die Bruecken liegen schraeg.
// - Haengebruecken (nicht bridge=cantilever) mit zwei Tuermen bekommen Tragseile von Turmspitze zu Turmspitze.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { toLocal, GROUND } from './osm-geo.mjs';
import { rectangles } from './osm-convert.mjs';
import { createGrid } from '../src/world/grid.js';

const DECK_HEIGHT = 40; // m, mindestens, wenn OSM keine Hoehe nennt (East-River-Bruecken liegen bei 40 bis 41 m)
const DECK_SHARE = 0.35; // ohne OSM-Hoehe: Fahrbahn bei diesem Anteil der Turmhoehe (George Washington Bridge: 184 m Tuerme, etwa 65 m Fahrbahn)
const NEAR_AXIS = 30; // m: so weit neben der Fahrbahn zaehlt ein Turm noch zur Bruecke
const round = (v) => Math.round(v * 10) / 10;
const OVERLAP_TOLERANCE = 1; // m, wie in scripts/check-buildings.mjs

const local = (geometry) => geometry.map((p) => toLocal(p.lat, p.lon));

// Hauptachse einer Punktwolke: Mitte, Richtung, Laenge entlang und Breite quer (Median, robust gegen Ausreisser)
export function axisOf(points) {
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cz = points.reduce((s, p) => s + p.z, 0) / points.length;
  let sxx = 0, szz = 0, sxz = 0;
  for (const p of points) { sxx += (p.x - cx) ** 2; szz += (p.z - cz) ** 2; sxz += (p.x - cx) * (p.z - cz); }
  const angle = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  const dir = { x: Math.cos(angle), z: Math.sin(angle) };
  const along = points.map((p) => (p.x - cx) * dir.x + (p.z - cz) * dir.z);
  const across = points.map((p) => Math.abs(-(p.x - cx) * dir.z + (p.z - cz) * dir.x)).sort((a, b) => a - b);
  return { cx, cz, dir, min: Math.min(...along), max: Math.max(...along), halfWidth: across[Math.floor(across.length / 2)] };
}

export function convert(raw, city = []) {
  const problems = [];
  const elements = raw.elements;
  const outlines = new Map(); // Name -> Punkte
  for (const e of elements.filter((x) => x.tags?.man_made === 'bridge')) {
    const ways = e.type === 'way' ? [e.geometry] : (e.members ?? []).filter((m) => m.role === 'outer').map((m) => m.geometry).filter(Boolean); // Relation: Umriss steckt in den Mitgliedern
    if (ways.length === 0) { problems.push(`${e.type}/${e.id} ${e.tags.name}: kein Umriss`); continue; }
    const pts = ways.flatMap(local);
    const prev = outlines.get(e.tags.name);
    // mehrere Umrisse mit demselben Namen (z. B. ein kurzes Rampenstueck): der laengste zaehlt
    if (!prev || axisOf(pts).max - axisOf(pts).min > axisOf(prev.pts).max - axisOf(prev.pts).min) outlines.set(e.tags.name, { pts, tags: e.tags });
  }

  // Stuetzen mit Hoehe -> Quader; nicht, wo schon ein NYC-Gebaeude steht
  const near = createGrid(city);
  const supports = [];
  const pylons = [];
  for (const e of elements.filter((x) => x.tags?.['bridge:support'] && x.type === 'way' && x.tags.height)) {
    const poly = local(e.geometry.slice(0, -1));
    const xs = poly.map((p) => p.x);
    const zs = poly.map((p) => p.z);
    const box = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    const height = Number.parseFloat(e.tags.height);
    if (box.minX < GROUND.minX || box.maxX > GROUND.maxX || box.minZ < GROUND.minZ || box.maxZ > GROUND.maxZ) continue; // ausserhalb des Bodens
    const boxes = rectangles(poly, box, 2, 1, 3).map((r) => ({
      x: round((r.minX + r.maxX) / 2), z: round((r.minZ + r.maxZ) / 2), width: round(r.maxX - r.minX), depth: round(r.maxZ - r.minZ),
      height: round(height), source: 'osm', use: 'bridge',
    }));
    const clash = boxes.some((b) => near(b.x, b.z, Math.max(b.width, b.depth)).some((n) => overlaps(b, n)));
    if (clash) { problems.push(`way/${e.id}: steht in einem NYC-Gebaeude, weggelassen`); continue; }
    boxes.forEach((b, n) => supports.push({ id: boxes.length === 1 ? `osm${e.id}` : `osm${e.id}-${n + 1}`, ...b }));
    if (e.tags['bridge:support'] === 'pylon') pylons.push({ x: xs.reduce((a, b) => a + b) / xs.length, z: zs.reduce((a, b) => a + b) / zs.length, top: height, color: e.tags['building:colour'] ?? e.tags.colour });
  }

  const bridges = [];
  for (const [name, { pts, tags }] of outlines) {
    const a = axisOf(pts);
    const at = (s) => ({ x: a.cx + a.dir.x * s, z: a.cz + a.dir.z * s });
    const mine = pylons
      .map((p) => ({ ...p, s: (p.x - a.cx) * a.dir.x + (p.z - a.cz) * a.dir.z, off: Math.abs(-(p.x - a.cx) * a.dir.z + (p.z - a.cz) * a.dir.x) }))
      .filter((p) => p.off < a.halfWidth + NEAR_AXIS && p.s > a.min - NEAR_AXIS && p.s < a.max + NEAR_AXIS)
      .sort((p, q) => p.s - q.s);
    if (mine.length < 2) problems.push(`${name}: weniger als zwei Tuerme gefunden`);
    const h = Number.parseFloat(tags.height) || Math.max(DECK_HEIGHT, round(DECK_SHARE * Math.max(0, ...mine.map((p) => p.top))));
    const first = mine[0]?.s ?? a.min + (a.max - a.min) / 4;
    const last = mine.at(-1)?.s ?? a.max - (a.max - a.min) / 4;
    const deck = [{ ...at(a.min), y: 0 }, { ...at(first), y: h }, { ...at(last), y: h }, { ...at(a.max), y: 0 }]
      .map((p) => ({ x: round(p.x), y: round(p.y), z: round(p.z) }));
    const suspension = tags.bridge !== 'cantilever' && mine.length === 2;
    bridges.push({
      name, deck, width: round(2 * a.halfWidth), color: tags['building:colour'] ?? tags.colour ?? mine.find((p) => p.color)?.color ?? '#9a9a9a', // Farbe der Bruecke, sonst ihrer Tuerme
      cantilever: tags.bridge === 'cantilever',
      towers: suspension ? mine.map((p) => ({ x: round(p.x), z: round(p.z), top: round(p.top) })) : [],
    });
  }
  bridges.sort((p, q) => (p.name < q.name ? -1 : 1));
  supports.sort((p, q) => (p.id < q.id ? -1 : p.id > q.id ? 1 : 0));
  return { bridges, supports, problems };
}

function overlaps(a, b) {
  const ox = Math.min(a.x + a.width / 2, b.x + b.width / 2) - Math.max(a.x - a.width / 2, b.x - b.width / 2);
  const oz = Math.min(a.z + a.depth / 2, b.z + b.depth / 2) - Math.max(a.z - a.depth / 2, b.z - b.depth / 2);
  return ox > OVERLAP_TOLERANCE && oz > OVERLAP_TOLERANCE;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const raw = JSON.parse(readFileSync('data/bridges/raw.json', 'utf8'));
  const city = JSON.parse(readFileSync('data/nyc/buildings.json', 'utf8'));
  const { bridges, supports, problems } = convert(raw, city);
  writeFileSync('data/bridges/bridges.json', `${JSON.stringify({ bridges, supports }, null, 1)}\n`);
  console.log(`data/bridges/bridges.json: ${bridges.length} Bruecken, ${supports.length} Quader fuer Stuetzen, ${problems.length} Probleme`);
  for (const p of problems) console.log(`  - ${p}`);
}

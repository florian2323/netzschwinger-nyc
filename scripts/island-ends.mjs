// Inselenden vermessen (Task 69): Bots starten auf dem Empire State Building und haben je Lauf ein Inselende als einziges
// Ziel. Je Ende: erreicht ja/nein, beste Zeit, wo und wie die Versuche enden, groesste Luecke ohne Masten auf der Luftlinie.
// Gleiche Bots, Physik und Hilfen wie im Spiel, fester Zufall. Ohne Grafik, dauert einige Minuten.
// Aufruf: node scripts/island-ends.mjs   (schreibt eine Markdown-Tabelle auf die Konsole)
import { createServer } from 'vite';
import { toLocal } from './osm-geo.mjs';

const BOTS = 3;
const TRIES = 100; // Versuche je Bot und Ende
const MAX_TIME = 7200; // s Spielzeit je Bot und Ende (falls ein Versuch nie endet)
const RADIUS = 150; // m waagerecht: so nah gilt das Ende als erreicht
const CELL = 200; // m, Raster fuer die haeufigste Endstelle
const ENDS = [
  { name: 'Süd (Battery)', lat: 40.7033, lon: -74.0170 },
  { name: 'Nord (Inwood)', lat: 40.8770, lon: -73.9262 },
  { name: 'Ost (East River, 42. Straße)', lat: 40.7487, lon: -73.9680 },
  { name: 'West (Hudson, 42. Straße)', lat: 40.7625, lon: -74.0020 },
];

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
const load = (path) => server.ssrLoadModule(path);
const { buildings, startPoint, towerPoles } = await load('/src/world/city.js');
const { createGrid } = await load('/src/world/grid.js');
const { polePositions } = await load('/src/world/poles.js');
const { createBot } = await load('/src/game/bot.js');
const { PHYSICS_DT } = await load('/src/player/movement.js');
const { prepareAnchors } = await load('/src/player/web.js');
const { SWING_PUSH, RELEASE_BOOST } = await load('/src/physics/rope.js');

const near = createGrid(buildings);
const start = startPoint();
const poles = [...polePositions(buildings, near), ...towerPoles];
prepareAnchors(buildings, poles);

// fester Zufall (mulberry32), wie scripts/bench.mjs
const seeded = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const median = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const at = (p) => `(${Math.round(p.x)}, ${Math.round(p.z)})`;

// Wie endete der Versuch? s: letzte Lage vor dem Neustart
const reason = (s) => {
  if (s.y < 15) return 'unten (Straße, Park, Wasser)';
  if (s.vy === 0) return 'auf Dächern';
  return 'hängt oder prallt in der Höhe';
};

// Laengstes Stueck der Luftlinie, das weiter als 100 m vom naechsten Mast entfernt ist
function gap(end) {
  const length = dist(start, end);
  let run = 0, from = 0, best = { length: 0, from: 0 };
  for (let d = 0; d <= length; d += 25) {
    const x = start.x + ((end.x - start.x) * d) / length;
    const z = start.z + ((end.z - start.z) * d) / length;
    if (poles.some((p) => Math.abs(p.x - x) < 100 && Math.abs(p.z - z) < 100 && Math.hypot(p.x - x, p.z - z) < 100)) { run = 0; continue; }
    if (run === 0) from = d;
    run += 25;
    if (run > best.length) best = { length: run, from };
  }
  return best;
}

function measure(end) {
  const target = { ...end, y: 0, name: end.name };
  const pool = { bests: [] };
  const runs = Array.from({ length: BOTS }, (_, i) => ({
    ...createBot({ start, near, poles, tune: { swing: SWING_PUSH }, jump: RELEASE_BOOST, goals: [target], pool, rnd: seeded(i + 1) }),
    since: 0, closest: Infinity, last: null,
  }));
  const attempts = [];
  let bestTime = Infinity, hits = 0, reachedNow = new Set();
  const finish = (r) => attempts.push({ closest: r.closest, end: r.last, reason: reason(r.last) });
  let active = runs;
  while (active.length) {
    for (const r of active) {
      const tries = r.bot.tries;
      r.step(PHYSICS_DT);
      if (r.bot.tries !== tries) { // neuer Versuch begonnen
        finish(r);
        r.since = r.bot.time;
        r.closest = Infinity;
        reachedNow.delete(r);
      }
      const s = r.bot.state;
      r.last = { x: s.x, y: s.y, z: s.z, vy: s.vy };
      const d = dist(s, end);
      r.closest = Math.min(r.closest, d);
      if (d <= RADIUS && !reachedNow.has(r)) {
        reachedNow.add(r);
        hits++;
        bestTime = Math.min(bestTime, r.bot.time - r.since);
      }
    }
    active = active.filter((r) => r.bot.tries <= TRIES && r.bot.time < MAX_TIME);
  }
  for (const r of runs) if (r.bot.tries <= TRIES) finish(r); // an der Zeitgrenze abgebrochen
  const cells = new Map();
  for (const a of attempts) {
    const key = `${Math.round(a.end.x / CELL) * CELL},${Math.round(a.end.z / CELL) * CELL}`;
    cells.set(key, (cells.get(key) ?? 0) + 1);
  }
  const [spot, count] = [...cells].sort((a, b) => b[1] - a[1])[0];
  const reasons = new Map();
  for (const a of attempts) reasons.set(a.reason, (reasons.get(a.reason) ?? 0) + 1);
  const best = attempts.reduce((a, b) => (b.closest < a.closest ? b : a));
  return {
    length: dist(start, end), attempts: attempts.length, hits, bestTime,
    closest: Math.min(...runs.map((r) => r.closest), best.closest), median: median(attempts.map((a) => a.closest)),
    bestEnd: best.end, spot, count, reasons: [...reasons].sort((a, b) => b[1] - a[1]), gap: gap(end),
  };
}

console.log(`Start ${at(start)}, Höhe ${Math.round(start.y)} m. ${BOTS} Bots, ${TRIES} Versuche je Bot und Ende, erreicht: ${RADIUS} m waagerecht.\n`);
console.log('| Ende | Ziel (x, z) | Luftlinie m | erreicht | beste Zeit s | Versuche | nächster Abstand m | Median m |');
console.log('|---|---|---:|---|---:|---:|---:|---:|');
const results = [];
for (const e of ENDS) {
  const end = { ...toLocal(e.lat, e.lon), name: e.name };
  const m = measure(end);
  results.push({ end, m });
  console.log(`| ${e.name} | ${at(end)} | ${Math.round(m.length)} | ${m.hits ? `ja (${m.hits}×)` : 'nein'} | ${m.hits ? Math.round(m.bestTime) : '–'} | ${m.attempts} | ${Math.round(m.closest)} | ${Math.round(m.median)} |`);
}
console.log('\n## Wo die Versuche enden\n');
for (const { end, m } of results) {
  console.log(`- **${end.name}:** ${m.reasons.map(([r, n]) => `${r} ${n}`).join(', ')}. Häufigste Endstelle um (${m.spot.replace(',', ', ')}) mit ${m.count} Versuchen; der Versuch, der dem Ziel am nächsten kam, endet bei ${at(m.bestEnd)}, Höhe ${Math.round(m.bestEnd.y)} m. Größte Strecke der Luftlinie ohne Mast im Umkreis von 100 m: ${m.gap.length} m${m.gap.length ? ` (ab ${Math.round(m.gap.from)} m vom Start)` : ''}.`);
}
await server.close();

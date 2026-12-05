// Rechenzeit unterwegs (Task 63): spielt den festen Flug aus tests/fixtures/route-midtown.json mit 3 Bots ab und misst je
// Bild (60 je Sekunde, 2 Physikschritte) die Zeit fuer Physik, Anker-Wahl und Bots. Ohne Grafik. Die Anker-Wahl sucht wie
// src/main.js ueber die ganze Stadt: bei jedem Schuss und fuer die Markierung alle 100 ms (Blick: zum Ziel, 30 Grad hoch).
// Aufruf: node scripts/bench.mjs   (schreibt die Tabelle auf die Konsole; Zeiten haengen vom Rechner ab)
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const BOTS = 3;
const LIMIT = 8; // ms, halbes Bild bei 60 fps

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
const load = (path) => server.ssrLoadModule(path);
const { buildings, startPoint, towerPoles } = await load('/src/world/city.js');
const { createGrid } = await load('/src/world/grid.js');
const { polePositions } = await load('/src/world/poles.js');
const { createGoals } = await load('/src/game/goals.js');
const { createRace, ROUTES } = await load('/src/game/race.js');
const { createBot } = await load('/src/game/bot.js');
const { PHYSICS_DT } = await load('/src/player/movement.js');
const { findAnchor, autoPole, prepareAnchors, MAX_WEB_DISTANCE } = await load('/src/player/web.js');
const { SWING_PUSH, RELEASE_BOOST } = await load('/src/physics/rope.js');
const { play, EYE } = await load('/tests/fixtures/route-play.js');

const near = createGrid(buildings);
const start = startPoint();
const poles = [...polePositions(buildings, near), ...towerPoles];
prepareAnchors(buildings, poles); // wie src/main.js beim Start
const goals = createGoals(buildings, start);
const midtown = ROUTES.find((r) => r.id === 'midtown');
const stops = midtown.stops.map((name) => goals.find((g) => g.name === name));

// fester Zufall (mulberry32), damit die Bots bei jedem Lauf gleich fliegen
const seeded = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pool = { bests: [] };
const bots = Array.from({ length: BOTS }, (_, i) => createBot({ start, near, poles, tune: { swing: SWING_PUSH }, jump: RELEASE_BOOST, goals, pool, rnd: seeded(i + 1) }));

const frames = [];
let anchorTime = 0, botTime = 0, steps = 0, since = 0;
const timed = (fn) => { const t = performance.now(); const out = fn(); return [out, performance.now() - t]; };
const world = {
  near, start,
  anchor: (eye, dir) => {
    const [hit, ms] = timed(() => findAnchor(eye, dir, buildings, MAX_WEB_DISTANCE, poles, true));
    anchorTime += ms;
    return hit;
  },
};

const race = createRace(midtown, goals, start, null);
let state = { player: { ...start }, rope: null, reelLeft: 1 };
const { legs } = JSON.parse(readFileSync(new URL('../tests/fixtures/route-midtown.json', import.meta.url)));
for (const [i, leg] of legs.entries()) {
  for (const action of leg.split(' ')) {
    const target = stops[i];
    since = performance.now();
    state = play(world, state, action, target, (p) => {
      race.step(p, PHYSICS_DT);
      botTime += timed(() => { for (const b of bots) b.step(PHYSICS_DT); })[1];
      if (++steps % 2) return;
      if (frames.length % 6 === 0) { // Markierung alle 100 ms
        const b = Math.atan2(target.z - p.z, target.x - p.x);
        const dir = { x: Math.cos(b) * Math.cos(Math.PI / 6), y: Math.sin(Math.PI / 6), z: Math.sin(b) * Math.cos(Math.PI / 6) };
        anchorTime += timed(() => autoPole({ x: p.x, y: p.y + EYE, z: p.z }, dir, buildings, poles))[1];
      }
      const total = performance.now() - since;
      frames.push({ n: frames.length, Physik: total - anchorTime - botTime, 'Anker-Wahl': anchorTime, Bots: botTime, zusammen: total });
      anchorTime = botTime = 0;
      since = performance.now();
    });
  }
}
await server.close();
if (!race.done) console.log('Hinweis: Der feste Flug kommt seit einer Aenderung an Physik oder Welt nicht mehr ins Ziel; Zeiten mit frueheren nur bedingt vergleichbar (neu suchen: SUCHE=midtown, tests/race-route.test.js)');

const ms = (v) => v.toFixed(2).replace('.', ',');
console.log(`${frames.length} Bilder, ${buildings.length} Gebaeude, ${poles.length} Masten, ${BOTS} Bots\n`);
console.log('| Teil | Median ms | 99 % ms | Maximum ms |\n|---|---:|---:|---:|');
for (const part of ['Physik', 'Anker-Wahl', 'Bots', 'zusammen']) {
  const v = frames.map((f) => f[part]).sort((a, b) => a - b);
  console.log(`| ${part} | ${ms(v[Math.floor(v.length * 0.5)])} | ${ms(v[Math.floor(v.length * 0.99)])} | ${ms(v.at(-1))} |`);
}
const slow = frames.filter((f) => f.zusammen > LIMIT);
console.log(`\nBilder ueber ${LIMIT} ms: ${slow.length}`);
for (const f of slow.slice(0, 20)) console.log(`  Bild ${f.n}: Physik ${ms(f.Physik)}, Anker ${ms(f['Anker-Wahl'])}, Bots ${ms(f.Bots)}`);

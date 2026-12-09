// Task 152: Downtown wie im Browser (3 Bots, Standard-Steuerung des Spiels aus tuneFrom), mit festen Startwertsaetzen:
// hoechste Zielzahl und wo und wie die Versuche enden. Aendert den Bot nicht.
// Aufruf: node scripts/downtown-suche.mjs <Startwertsatz> [Versuche]   (DACH=1: Messoption roofRelease aus Task 140)
import { createServer } from 'vite';
import { seeded, botSeed } from './bot-seeds.mjs';

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
const load = (p) => server.ssrLoadModule(p);
const { buildings, startPoint, towerPoles } = await load('/src/world/city.js');
const { createGrid } = await load('/src/world/grid.js');
const { polePositions } = await load('/src/world/poles.js');
const { createGoals, raceGoals } = await load('/src/game/goals.js');
const { ROUTES } = await load('/src/game/race.js');
const { createBot } = await load('/src/game/bot.js');
const { PHYSICS_DT, tuneFrom } = await load('/src/player/movement.js');
const { SWING_PUSH, RELEASE_BOOST, G } = await load('/src/physics/rope.js');

const VERSATZ = Number(process.argv[2] ?? 0);
const TRIES = Number(process.argv[3] ?? 600);
const BOTS = 3;
const tune = tuneFrom(() => null, { swing: SWING_PUSH, gravity: G });
const DACH = process.env.DACH === '1';
const near = createGrid(buildings);
const poles = [...polePositions(buildings, near), ...towerPoles];
const route = ROUTES.find((r) => r.id === 'downtown');
const goals = raceGoals(createGoals(buildings, startPoint()));
const pool = { bests: [] };
const bots = Array.from({ length: BOTS }, (_, i) => createBot({ start: startPoint(), near, poles, tune, jump: RELEASE_BOOST,
  goals, route, pool, rnd: seeded(botSeed(i, 0, VERSATZ)), roofRelease: DACH }));

const ends = []; // je Versuchsende { goals, x, y, z, kind, seconds }
const age = new Array(BOTS).fill(0);
let tries = BOTS, best = 0, first = [], simulated = 0;

function report(title) {
  // Front: Versuche, die so weit kamen wie der Satz ueberhaupt (dort haengt die Suche)
  const front = ends.filter((e) => e.goals === best);
  const count = (list, key) => [...list.reduce((m, e) => m.set(key(e), (m.get(key(e)) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
  const cell = (e) => `x ${Math.floor(e.x / 200) * 200}, z ${Math.floor(e.z / 200) * 200}`;
  console.log(`${title} VERSATZ=${VERSATZ}${DACH ? ' DACH=1' : ''}: Versuche ${tries - BOTS}, ${best}/${route.stops.length} Ziele (zuerst in ${first.join(', ') || '-'}), Abschnitte ${pool.legs.length}, im Mittel ${(simulated / BOTS / Math.max(1, tries - BOTS) * BOTS).toFixed(0)} s je Versuch`);
  console.log(`  alle Enden: ${ends.length}; Art: ${count(ends, (e) => e.kind).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  console.log(`  Enden nach Ziel ${best}: ${front.length}; Art: ${count(front, (e) => e.kind).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  console.log(`  Orte (200-m-Felder): ${count(front, cell).slice(0, 4).map(([k, n]) => `${k}: ${n}`).join('; ')}`);
  console.log(`  genau dieselbe Stelle: ${count(front, (e) => `${e.x.toFixed(0)}, ${e.y.toFixed(0)}, ${e.z.toFixed(0)} ${e.kind}`).slice(0, 3).map(([k, n]) => `(${k}) x${n}`).join('; ')}`);
  console.log(`  weitester Punkt nach Sueden: z ${Math.max(...front.map((e) => e.z)).toFixed(0)}; Abschnitte: ${pool.legs.map((l) => `${Math.floor(l.score)}${l.mark === undefined ? '' : `/${l.mark.toFixed(0)}m`}`).join(' ')}`);
}

let shown = 0;
while (tries - BOTS < TRIES) {
  for (let i = 0; i < BOTS; i++) {
    const g = bots[i];
    const before = g.bot.tries, s = g.bot.state, passed = g.bot.goals, still = g.bot.still, rope = g.bot.rope;
    g.step(PHYSICS_DT);
    age[i] += PHYSICS_DT;
    simulated += PHYSICS_DT;
    if (g.bot.reachedAt.length > best) { best = g.bot.reachedAt.length; first.push(tries - BOTS + 1); }
    if (g.bot.tries === before) continue;
    tries += g.bot.tries - before;
    const kind = s.y < 3 ? 'Strasse' : s.vy === 0 ? (rope ? 'Dach mit Seil' : 'Dach') : still > 2.5 ? (rope ? 'still am Seil' : 'still am Haus') : rope ? 'im Flug am Seil' : 'im Flug ohne Seil';
    ends.push({ goals: passed, x: s.x, y: s.y, z: s.z, kind, seconds: age[i] });
    age[i] = 0;
  }
  if (tries - BOTS >= shown + 100) { shown += 100; report('Stand'); }
}
report('ENDE');
await server.close();

// Task 121/123: Wie oft erreichen Bots ein Inselende, je Startwert, und wo hängen sie? Je Startwert ein eigener Lauf (einer nach
// dem anderen), hoechstens MAX_TRIES Versuche (tests/fixtures/route-bots.js). Aufruf: node scripts/bot-island-seeds.mjs <Ende> <Startwert>...
// Mehrere Starts parallel: je Startwert ein eigener Aufruf.
// Ausgabe je Startwert: eine Ergebniszeile (wie Task 121), dann der beste Stand (Ort, Rest bis zur Mitte des letzten Ziels, nach wie
// vielen Versuchen) und wie die letzten 200 Versuche enden (Strasse = Boden erreicht, still = 3 s unter 1 m/s, sonst = z. B. Zeit,
// Landungen) samt haeufigster 200-m-Zelle. Die Flugschleife ist eine Kopie von flyBots (Fixture bleibt unveraendert, Bot auch);
// die Endart ist aus dem Zustand vor dem Schritt geschlossen (Strasse: im Sinkflug unter 30 m), nicht vom Bot gemeldet.
// Task 128: mit VARIANTE=A (Umgebung) Variante A aus Task 102: alle Bots zaehlen gemeinsam; nach 100 Versuchen ohne neuen besten
// Zwischenstand 1, 2, … 8 Staende zurueck (dann wieder 1), ein neuer bester Stand setzt Zaehler und Stufe zurueck. Nachgebaut nach
// der Beschreibung (die Wegwerf-Kopie aus 102 gibt es nicht mehr) und nur beim Laden in bot.js eingesetzt; die Datei bleibt.
import { createServer } from 'vite';

const VARIANT_A = process.env.VARIANTE === 'A';
// [Stelle in src/game/bot.js, Ersatz]; passt eine Stelle nicht mehr, bricht der Lauf ab
const PATCHES = [
  [/if \(legs\.at\(-1\)\?\.mark !== undefined && legs\.at\(-1\) === known && bot\.tries - since > DEAD_END\) \{[^]*?\n    \}\n/,
    `if (pool && race) pool.dry = (pool.dry ?? 0) + 1;
    if (pool?.dry > DEAD_END && legs.at(-1)?.mark !== undefined) {
      pool.back = ((pool.back ?? 0) % 8) + 1;
      pool.dry = 0;
      legs.length = Math.max(0, legs.length - pool.back);
      advance(legs.at(-1)?.trial ?? bot.trial);
      pool.changed?.();
    }
`],
  [/legs\.push\(\{ trial: bot\.trial, drifts: drifts\.slice\(legFrom\), \.\.\.entry \}\);/,
    `$&
    if (pool && entry.mark < (pool.record ?? Infinity)) { pool.record = entry.mark; pool.dry = 0; pool.back = 0; }`],
];
const variantA = { name: 'variante-a', enforce: 'pre', transform(code, file) {
  if (!file.endsWith('/src/game/bot.js')) return null;
  return PATCHES.reduce((c, [from, to]) => {
    if (!from.test(c)) throw new Error(`Variante A passt nicht mehr zu bot.js: ${from}`);
    return c.replace(from, to);
  }, code);
} };

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error',
  plugins: VARIANT_A ? [variantA] : [] });
const { ENDS, stopsOf } = await server.ssrLoadModule('/tests/fixtures/islands.js');
const { MAX_TRIES } = await server.ssrLoadModule('/tests/fixtures/route-bots.js');
const { world, start } = await server.ssrLoadModule('/tests/fixtures/route-search.js');
const { createBot } = await server.ssrLoadModule('/src/game/bot.js');
const { polePositions } = await server.ssrLoadModule('/src/world/poles.js');
const { buildings, towerPoles } = await server.ssrLoadModule('/src/world/city.js');
const { PHYSICS_DT, blocked } = await server.ssrLoadModule('/src/player/movement.js');
const { SWING_PUSH, RELEASE_BOOST } = await server.ssrLoadModule('/src/physics/rope.js');
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const STUCK = 3, TAIL = 200, CELL = 200;

const [id, ...seeds] = process.argv.slice(2);
const end = ENDS.find((e) => e.id === id);
const stops = stopsOf(end);
const goal = stops.at(-1);
const rest = (p) => Math.hypot(p.x - goal.x, p.z - goal.z);

function fly(seed) {
  const poles = [...polePositions(buildings, world.near), ...towerPoles];
  const pool = { bests: [] };
  const route = { id, stops: stops.map((g) => g.name) };
  const bots = Array.from({ length: 6 }, (_, i) => createBot({ start, near: world.near, poles, tune: { swing: SWING_PUSH },
    jump: RELEASE_BOOST, goals: stops, route, pool, rnd: seeded(i * 18 + 5 + seed) }));
  let tries = 6, passed = 0, inside = 0, time = null;
  const ends = [], best = { rest: Infinity };
  while (time === null && tries <= MAX_TRIES) {
    for (const g of bots) {
      const b = g.bot, before = b.tries, p = b.state, still = b.still ?? 0, hadRope = !!b.rope;
      g.step(PHYSICS_DT);
      const d = rest(b.state);
      if (b.tries === before && d < best.rest) Object.assign(best, { rest: d, x: b.state.x, y: b.state.y, z: b.state.z, tries });
      if (b.tries > before) {
        tries += b.tries - before;
        const cause = b.reachedAt.length >= stops.length ? 'ziel' : still + PHYSICS_DT > STUCK ? 'still' : p.vy < 0 && p.y < 30 ? 'strasse' : 'sonst';
        ends.push({ cause, x: p.x, y: p.y, z: p.z, rope: hadRope });
      }
      if (blocked(world.near(b.state.x, b.state.z, 10), b.state.x, b.state.z, b.state.y)) inside++;
      passed = Math.max(passed, b.reachedAt.length);
      time ??= b.routeTime;
    }
  }
  return { done: time !== null, passed, tries, inside, ends, best };
}

for (const seed of seeds.map(Number)) {
  const t = Date.now();
  const run = fly(seed);
  console.log(`${id}${VARIANT_A ? ' A' : ''}\tStartwert ${seed}\t${run.done ? 'erreicht' : 'nicht erreicht'}\tZiele ${run.passed}/${stops.length}\tVersuche ${run.tries}\t${Math.round((Date.now() - t) / 1000)} s\tinnen ${run.inside}`);
  const b = run.best;
  console.log(`  bester Stand: (${Math.round(b.x)}, ${Math.round(b.z)}) Höhe ${Math.round(b.y)} m, Rest ${Math.round(b.rest)} m, nach ${b.tries} Versuchen`);
  const tail = run.ends.slice(-TAIL), causes = {}, cells = new Map();
  for (const e of tail) {
    causes[e.cause] = (causes[e.cause] ?? 0) + 1;
    const k = `${Math.floor(e.x / CELL) * CELL},${Math.floor(e.z / CELL) * CELL}`;
    const c = cells.get(k) ?? { n: 0, causes: {} };
    c.n++; c.causes[e.cause] = (c.causes[e.cause] ?? 0) + 1;
    cells.set(k, c);
  }
  const top = [...cells].sort((a, c) => c[1].n - a[1].n)[0];
  console.log(`  letzte ${tail.length} Enden: ${JSON.stringify(causes)}; häufigste 200-m-Zelle (Ecke) ${top?.[0]}: ${top?.[1].n}x ${JSON.stringify(top?.[1].causes)}`);
}
await server.close();

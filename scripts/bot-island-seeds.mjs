// Task 121: Wie oft erreichen Bots ein Inselende, je Startwert? Je Startwert ein eigener Lauf (einer nach dem anderen),
// hoechstens MAX_TRIES Versuche (tests/fixtures/route-bots.js). Aufruf: node scripts/bot-island-seeds.mjs <Ende> <Startwert>...
// Mehrere Starts parallel: je Startwert ein eigener Aufruf.
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
const { ENDS, stopsOf } = await server.ssrLoadModule('/tests/fixtures/islands.js');
const { flyBots } = await server.ssrLoadModule('/tests/fixtures/route-bots.js');
const [id, ...seeds] = process.argv.slice(2);
const end = ENDS.find((e) => e.id === id);
const stops = stopsOf(end);
for (const seed of seeds.map(Number)) {
  const t = Date.now();
  const run = flyBots({ id, stops: stops.map((g) => g.name) }, stops, seed);
  console.log(`${id}\tStartwert ${seed}\t${run.done ? 'erreicht' : 'nicht erreicht'}\tZiele ${run.passed}/${stops.length}\tVersuche ${run.tries}\t${Math.round((Date.now() - t) / 1000)} s\tinnen ${run.inside}`);
}
await server.close();

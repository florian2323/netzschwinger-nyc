// Task 158: Mastluecke auf "Downtown lang" bei z 2300 bis 2700. Fliegt Sitzung 1 wie scripts/bot-routes.mjs (6 Bots,
// gleiche Startwerte), ohne den Bot zu aendern, und misst nach Ziel 2:
// (a) Versuchsenden bei END: gab es im letzten freien Fall einen sichtbaren Mast in Reichweite des automatischen Ankers,
//     und haette die Zielrichtung des Bots ihn gefunden?
// (b) Versuche, die z 2700 ueberfliegen: wo queren sie, und woran haengen sie dazwischen?
// Aufruf: VERSATZ=<Zahl> node scripts/mast-gap.mjs [Versuche]
import { createServer } from 'vite';
import { seeded, botSeed } from './bot-seeds.mjs';

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
const load = (p) => server.ssrLoadModule(p);
const { buildings, startPoint, towerPoles } = await load('/src/world/city.js');
const { createGrid } = await load('/src/world/grid.js');
const { polePositions } = await load('/src/world/poles.js');
const { createGoals } = await load('/src/game/goals.js');
const { ROUTES } = await load('/src/game/race.js');
const { createBot, loadPool } = await load('/src/game/bot.js');
const { PHYSICS_DT } = await load('/src/player/movement.js');
const { autoPole, AUTO_MAX_DISTANCE, AUTO_MIN_RISE } = await load('/src/player/web.js');
const { SWING_PUSH, RELEASE_BOOST } = await load('/src/physics/rope.js');

const TRIES = Number(process.argv[2] ?? 600);
const VERSATZ = Number(process.env.VERSATZ ?? 0);
const END = { x: -151, z: 2263 }; // haeufigstes Versuchsende aus Task 144
const GAP = [2300, 2500, 2700];
const EYE = 1.8;
const near = createGrid(buildings);
const poles = [...polePositions(buildings, near), ...towerPoles];
const goals = createGoals(buildings, startPoint());
const route = ROUTES.find((r) => r.id === 'downtown');
const pool = loadPool({ getItem: () => null, setItem: () => {} }, route.id);
const bots = Array.from({ length: 6 }, (_, i) =>
  createBot({ start: startPoint(), near, poles, tune: { swing: SWING_PUSH }, jump: RELEASE_BOOST, goals, route, pool, rnd: seeded(botSeed(i, 0, VERSATZ)) }));

// Sichtbare Masten in Reichweite vom Auge aus (jeder einzeln genau angepeilt)
function reachable(s) {
  const eye = { x: s.x, y: s.y + EYE, z: s.z };
  const around = near(s.x, s.z, 160);
  return poles.filter((p) => {
    if (p.y - eye.y < AUTO_MIN_RISE || Math.abs(p.x - eye.x) > AUTO_MAX_DISTANCE || Math.abs(p.z - eye.z) > AUTO_MAX_DISTANCE) return false;
    const d = Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z);
    return d <= AUTO_MAX_DISTANCE && autoPole(eye, { x: (p.x - eye.x) / d, y: (p.y - eye.y) / d, z: (p.z - eye.z) / d }, around, [p]) !== null;
  });
}

const flights = bots.map(() => ({ fall: [], path: [] }));
const ends = []; // letzte freie Faelle der Versuche, die bei END enden
let endsAfter2 = 0;
const crossings = new Map(); // Weg durch die Luecke -> Anzahl
let tries = bots.length, passed = 0;
while (tries <= TRIES) {
  bots.forEach((g, i) => {
    const f = flights[i];
    const before = g.bot.tries, pre = g.bot.state, preGoals = g.bot.goals;
    g.step(PHYSICS_DT);
    passed = Math.max(passed, g.bot.reachedAt.length);
    if (g.bot.tries > before) {
      tries += g.bot.tries - before;
      if (preGoals >= 2) {
        endsAfter2++;
        if (Math.hypot(pre.x - END.x, pre.z - END.z) < 3 && pre.y < 3) ends.push(f.fall.slice());
      }
      const p = f.path;
      if (GAP.every((z) => p.some((r) => r.z >= z))) {
        const at = GAP.map((z) => p.find((r) => r.z >= z)).map((r) => `x ${r.x.toFixed(0)} y ${r.y.toFixed(0)}`);
        const anchors = [...new Set(p.filter((r) => r.z >= GAP[0] - 100 && r.z <= GAP[2] && r.anchor).map((r) => r.anchor))];
        const key = `${at.join(' | ')} || ${anchors.join('; ')}`;
        crossings.set(key, (crossings.get(key) ?? 0) + 1);
      }
      f.fall.length = 0;
      f.path.length = 0;
      return;
    }
    const s = g.bot.state, rope = g.bot.rope;
    if (rope) f.fall.length = 0;
    else f.fall.push({ x: s.x, y: s.y, z: s.z, vy: s.vy, wait: g.bot.wait, heading: g.bot.heading, aimUp: g.bot.trial.aimUp, climb: g.bot.trial.climb });
    if (g.bot.goals >= 2) f.path.push({ x: s.x, y: s.y, z: s.z, anchor: rope ? `${rope.hit.pole ? 'Mast' : 'Wand'} ${rope.hit.x.toFixed(0)},${rope.hit.y.toFixed(0)},${rope.hit.z.toFixed(0)}` : null });
  });
}

console.log(`VERSATZ=${VERSATZ}: ${passed}/${route.stops.length} Ziele, ${endsAfter2} Enden nach Ziel 2, davon ${ends.length} bei ${END.x}, 0, ${END.z}`);
// (a) gleiche Faelle nur einmal rechnen
const kinds = new Map();
for (const fall of ends) {
  const key = `${fall[0]?.x.toFixed(0)},${fall[0]?.y.toFixed(0)},${fall[0]?.z.toFixed(0)}`;
  if (!kinds.has(key)) kinds.set(key, { count: 0, fall });
  kinds.get(key).count++;
}
for (const [key, { count, fall }] of [...kinds].sort((a, b) => b[1].count - a[1].count).slice(0, 3)) {
  console.log(`Fall ab ${key} (x${count}), ${(fall.length * PHYSICS_DT).toFixed(1)} s ohne Seil. t | Ort | vy | Wartezeit | sichtbare Masten in Reichweite | Zielrichtung findet Mast`);
  let any = 0, aimed = 0, samples = 0;
  const bearings = [];
  fall.forEach((r, n) => {
    if (n % 6) return; // alle 6 Physikschritte
    samples++;
    const list = reachable(r);
    const goal = goals.find((g) => g.name === route.stops[2]);
    const up = r.aimUp + (goal && r.y < goal.y ? r.climb : 0);
    const h = Math.hypot(1, up);
    const hit = autoPole({ x: r.x, y: r.y + EYE, z: r.z }, { x: Math.cos(r.heading) / h, y: up / h, z: Math.sin(r.heading) / h }, near(r.x, r.z, 160), poles);
    if (list.length) any++;
    if (hit) aimed++;
    // Lage zur Zielrichtung des Bots (heading): waagerechter Winkel je sichtbarem Mast (0 = voraus, 180 = hinten)
    for (const p of list) {
      const a = Math.atan2(p.z - r.z, p.x - r.x) - r.heading;
      bearings.push(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180 / Math.PI);
    }
    if (n % 60 === 0) console.log(`  ${(n * PHYSICS_DT).toFixed(1)} | ${r.x.toFixed(0)},${r.y.toFixed(0)},${r.z.toFixed(0)} | ${r.vy.toFixed(0)} | ${r.wait.toFixed(2)} | ${list.length} | ${hit ? 'ja' : 'nein'}`);
  });
  console.log(`  Stichproben ${samples}: Mast in Reichweite ${any}, Zielrichtung findet Mast ${aimed}`);
  const between = (from, to) => bearings.filter((a) => a >= from && a < to).length;
  console.log(`  Winkel der sichtbaren Masten zur Zielrichtung des Bots: unter 35 Grad ${between(0, 35)}, 35 bis 90 ${between(35, 90)}, ueber 90 (hinter ihm) ${between(90, 181)}`);
}
console.log(`Querungen von z ${GAP.join(', ')} (verschiedene Wege: ${crossings.size}). x/y je Querung || Anker zwischen z ${GAP[0] - 100} und ${GAP[2]}`);
for (const [key, count] of [...crossings].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log(`  x${count}: ${key}`);
await server.close();

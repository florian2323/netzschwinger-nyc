// Task 71: Bots fliegen die Strecken des Zeitrennens (src/game/race.js) in fester Reihenfolge, mit fester Zahl Versuche
// und festen Zufallswerten. Danach eine zweite Sitzung mit dem gespeicherten Strecken-Wissen (Task 100), bis alle Ziele
// erreicht sind. Aufruf: node scripts/bot-routes.mjs [Versuche je Strecke] [Strecken-Id]
// Task 199: Gesteuert wird wie im Spiel ohne Schalter (TUNE=alt: die fruehere Fassung nur mit Schwung-Zug); alle 100
// Versuche eine Zeile "Zwischenstand", damit eine abgebrochene Messung etwas hinterlaesst.
// Weitere Schalter: STELLEN=1 zaehlt Endstellen (Task 138); TRACE=1 die letzten 10 s vor Enden in Dachhoehe, TRACE=2 alle Enden
// nach Ziel 2 mit Zahl der Dach-Regel-Griffe (Task 139, 142); DACH=0 Gegenprobe ohne Seil-Loesen auf dem Dach (roofRelease,
// Task 198); UMSEHEN=1 Messoption lookAround (Task 164); VERSATZ=<Zahl> anderer Startwertsatz (bot-seeds.mjs, Task 141); HALT=b (Task 157).
import { createServer } from 'vite';
import { seeded, botSeed } from './bot-seeds.mjs';

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
const load = (p) => server.ssrLoadModule(p);
if (process.env.HALT) globalThis.location = { search: `?halt=${process.env.HALT}` }; // Task 157: HALT=b
const { buildings, startPoint, towerPoles } = await load('/src/world/city.js');
const { createGrid } = await load('/src/world/grid.js');
const { polePositions } = await load('/src/world/poles.js');
const { createGoals } = await load('/src/game/goals.js');
const { ROUTES } = await load('/src/game/race.js');
const { createBot, loadPool, savePool } = await load('/src/game/bot.js');
const { PHYSICS_DT } = await load('/src/player/movement.js');
const { SWING_PUSH, RELEASE_BOOST } = await load('/src/physics/rope.js');

const TRIES = Number(process.argv[2] ?? 600);
const IMPROVE = process.env.IMPROVE === undefined ? undefined : Number(process.env.IMPROVE); // Task 106: Anteil abwandelnder Versuche
if (![undefined, 'alt'].includes(process.env.TUNE)) throw new Error(`TUNE=${process.env.TUNE} gibt es nicht: ohne TUNE der Standard des Spiels, TUNE=alt die fruehere Steuerung`);
const TUNE = process.env.TUNE === 'alt' ? { swing: SWING_PUSH } : (await load('/tests/fixtures/tune.js')).TUNE;
console.log(`Steuerung: ${process.env.TUNE === 'alt' ? 'alt (TUNE=alt)' : 'Standard des Spiels'}`);
// Task 164: UMSEHEN=1 = findet er im Fallen laenger keinen Mast, zielt er auch zur Seite und nach hinten (UMSEHEN=0: aus,
// ohne UMSEHEN gilt die Strecke, Task 196)
// Task 138: STELLEN=1 zaehlt, wo Versuche nach dem 2. Ziel enden (Zelle 100 m, grobe Todesart)
// Task 196: AB=<n> zaehlt schon ab dem n-ten Ziel (Standard 2); dazu die festgehaltenen Zwischenstaende (Abstand zum Ziel)
const AB = Number(process.env.AB ?? 2);
const ends = new Map();
// Task 139: TRACE=1 zeichnet je Bot die letzten 10 s auf und gibt bei Versuchsenden nach Ziel 2 in Dachhoehe (y >= 35) eine Zeile aus
// Task 142: TRACE=2 gibt alle Versuchsenden nach Ziel 2 aus (jede Hoehe), dazu wie oft die Dach-Regel griff (10 s / ganzer Versuch)
const fired = new WeakMap();
const trace = new WeakMap();
const traceRows = [];
const BOTS = 6; // teilen sich ihr Wissen (pool), wie im Spiel
// Task 141: VERSATZ=<Zahl> verschiebt alle Startwerte (anderer Startwertsatz), Standard 0 = wie bisher
const VERSATZ = Number(process.env.VERSATZ ?? 0);
const near = createGrid(buildings);
const poles = [...polePositions(buildings, near), ...towerPoles];
const { raceGoals } = await load('/src/game/goals.js');
const goals = raceGoals(createGoals(buildings, startPoint()));

// Eine Sitzung; untilDone: aufhoeren, sobald alle Ziele erreicht sind. offset: andere Zufallswerte
function session(route, storage, offset, untilDone) {
  const pool = loadPool(storage, route.id);
  pool.changed = () => savePool(pool, storage);
  const bots = Array.from({ length: BOTS }, (_, i) =>
    createBot({ start: startPoint(), near, poles, tune: TUNE, jump: RELEASE_BOOST, goals, route, pool, rnd: seeded(botSeed(i, offset, VERSATZ)), improve: IMPROVE, roofRelease: process.env.DACH !== '0', lookAround: process.env.UMSEHEN === undefined ? undefined : process.env.UMSEHEN === '1' }));
  const first = []; // Versuch (ueber alle Bots), in dem das k-te Ziel zum ersten Mal erreicht wurde
  let tries = BOTS;
  let report = 100; // naechster Zwischenstand
  const held = () => pool.legs.map((l) => (l.mark === undefined ? 'Ziel' : `Stand ${l.mark.toFixed(0)} m`)).join(', ') || '-';
  const arrived = () => bots.reduce((n, g) => n + g.bot.arrivals, 0);
  const label = `${VERSATZ ? `VERSATZ=${VERSATZ} ` : ''}${process.env.DACH === '0' ? 'DACH=0 ' : ''}${process.env.UMSEHEN === '1' ? 'UMSEHEN=1 ' : ''}${route.id}, Sitzung ${offset ? 2 : 1}`;
  while (tries <= TRIES && !(untilDone && first.length === route.stops.length)) {
    for (const g of bots) {
      const before = g.bot.tries;
      const snap = process.env.STELLEN && g.bot.state && g.bot.goals >= AB ? { ...g.bot.state, rope: !!g.bot.rope } : null;
      const pre = g.bot.state, preRope = g.bot.rope, preGoals = g.bot.goals, preStill = g.bot.still, preLand = g.bot.landings;
      g.step(PHYSICS_DT);
      if (process.env.TRACE && pre) {
        const buf = trace.get(g) ?? []; trace.set(g, buf);
        // Regel gegriffen: Seil weg und im selben Schritt vom Dach abgesprungen
        const rule = process.env.DACH !== '0' && preRope !== null && g.bot.rope === null && g.bot.landings > preLand;
        if (rule) fired.set(g, (fired.get(g) ?? 0) + 1);
        if (g.bot.tries > before) {
          if (preGoals >= 2 && (process.env.TRACE === '2' || pre.y >= 35) && buf.length) {
            const mean = (f) => buf.reduce((n, r) => n + f(r), 0) / buf.length;
            const ropeRows = buf.filter((r) => r.len !== null);
            traceRows.push({ at: `${pre.x.toFixed(0)}, ${pre.y.toFixed(0)}, ${pre.z.toFixed(0)}`, seconds: buf.length * PHYSICS_DT, speed: mean((r) => r.v), rope: ropeRows.length / buf.length, len: ropeRows.length ? ropeRows.reduce((n, r) => n + r.len, 0) / ropeRows.length : null, wall: buf.filter((r) => r.wall).length / buf.length, held: preRope !== null, vy: pre.vy, still: preStill, land: preLand, last: Math.hypot(...[0, 1, 2].map((i) => 0)) + buf.slice(-60).reduce((n, r) => n + r.v, 0) / Math.min(60, buf.length), ymin: Math.min(...buf.map((r) => r.y)), ymax: Math.max(...buf.map((r) => r.y)), tries: g.bot.tries, rules: buf.filter((r) => r.rule).length, allRules: fired.get(g) ?? 0 });
          }
          fired.delete(g);
          buf.length = 0;
        } else {
          buf.push({ y: pre.y, v: Math.hypot(pre.vx, pre.vy, pre.vz), len: preRope ? Math.hypot(preRope.x - pre.x, preRope.y - pre.y, preRope.z - pre.z) : null, wall: (g.bot.state?.braked ?? 0) > 0, rule });
          if (buf.length > 10 / PHYSICS_DT) buf.shift();
        }
      }
      if (snap && g.bot.tries > before && g.bot.goals === 0) {
        const art = snap.y < 3 ? 'Strasse/Sturz' : snap.rope ? 'am Seil' : snap.vy === 0 ? 'Dach (still/Lauf)' : 'Flug';
        const key = `${Math.floor(snap.x / 100) * 100},${Math.floor(snap.z / 100) * 100} ${art}`;
        ends.set(key, [(ends.get(key)?.[0] ?? 0) + 1, `${snap.x.toFixed(0)},${snap.y.toFixed(0)},${snap.z.toFixed(0)}`]);
      }
      while (first.length < g.bot.reachedAt.length) first.push(tries);
      tries += g.bot.tries - before;
    }
    for (; tries >= report && report <= TRIES; report += 100) console.log(`Zwischenstand ${label}: Versuch ${report}, ${first.length}/${route.stops.length} Ziele, zuerst in Versuch ${first.join(', ') || '-'}, angekommen ${arrived()}${process.env.STELLEN ? `, festgehalten ${held()}` : ''}`);
  }
  const passed = first.length;
  if (process.env.STELLEN) console.log(`Festgehalten ${label}: ${held()}`);
  if (process.env.STELLEN && ends.size) console.log(`Enden nach Ziel ${AB}:`, [...ends].sort((a, b) => b[1][0] - a[1][0]).slice(0, 8).map(([k, v]) => `${k} x${v[0]} (z. B. ${v[1]})`).join('; '));
  if (process.env.TRACE) for (const r of traceRows.splice(0)) console.log(`ENDE ${r.at} | ${r.seconds.toFixed(1)} s | v ${r.speed.toFixed(1)} m/s | Seil ${(r.rope * 100).toFixed(0)} % der Zeit, Laenge ${r.len === null ? '-' : r.len.toFixed(0)} | Wand ${(r.wall * 100).toFixed(0)} % | y ${r.ymin.toFixed(0)}..${r.ymax.toFixed(0)} | am Seil am Ende ${r.held} | vy ${r.vy.toFixed(1)} | still ${r.still?.toFixed(1)} s | Landungen ${r.land} | v letzte 1 s ${r.last.toFixed(1)}${process.env.TRACE === '2' ? ` | Regel ${r.rules}/${r.allRules}` : ''}`);
  const times = bots.map((g) => g.bot.routeTime).filter((t) => t !== null);
  console.log(`${label} (${pool.legs.length} Abschnitte): ${passed}/${route.stops.length} Ziele, zuerst in Versuch ${first.join(', ') || '-'} von ${TRIES}, angekommen ${arrived()} von ${bots.reduce((n, g) => n + g.bot.tries, 0)} Versuchen, beste Zeit ${times.length ? `${Math.min(...times).toFixed(1)} s` : '-'}`);
}

for (const route of ROUTES.filter((r) => !process.argv[3] || r.id === process.argv[3])) {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  session(route, storage, 0, false);
  session(route, storage, 1000, true);
}
await server.close();

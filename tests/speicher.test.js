// Task 108: Alles, was das Spiel im Browser speichert (Bot-Wissen, Geist, Bestzeit, Avatar), muss einen vollen oder gesperrten
// Speicher aushalten, und alles zusammen muss gut hineinpassen. Messen der echten Groesse nach langem Lernen:
//   MESSEN=midtown npx vitest run tests/speicher.test.js --pool=vmThreads --disableConsoleIntercept
import { describe, it, expect } from 'vitest';
import { createBot, loadPool, savePool } from '../src/game/bot.js';
import { ROUTES, saveBest, loadBest } from '../src/game/race.js';
import { createGhostRun, MAX_SAMPLES } from '../src/game/ghost.js';
import { DEFAULT_AVATAR, saveAvatar, loadAvatar } from '../src/game/avatar.js';
import { polePositions } from '../src/world/poles.js';
import { buildings, towerPoles } from '../src/world/city.js';
import { PHYSICS_DT } from '../src/player/movement.js';
import { RELEASE_BOOST } from '../src/physics/rope.js';
import { world, start, goals } from './fixtures/route-search.js';
import { TUNE } from './fixtures/tune.js';

const memory = (full) => {
  const map = new Map();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    removeItem: (k) => map.delete(k),
    setItem: (k, v) => { if (full) throw new DOMException('voll', 'QuotaExceededError'); map.set(k, v); },
  };
};
const bytes = (s) => [...s.map].reduce((n, [k, v]) => n + k.length + v.length, 0);
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe('Voller Speicher', () => {
  it('Bot-Wissen (frei und Strecke): kein Absturz', () => {
    const full = memory(true);
    const leg = { trial: { heading: 0, aimUp: 1, fall: 0.1, hold: 1, drift: 0.2, firstYaw: 0, firstFall: 1, climb: 0, letGo: 0 }, drifts: [0.5], score: 5 };
    expect(() => savePool({ bests: [leg], memory: [] }, full)).not.toThrow();
    expect(() => savePool({ route: 'midtown', legs: [leg] }, full)).not.toThrow();
    expect(loadPool(full, 'midtown').legs).toEqual([]);
  });

  it('Bestzeit: bleibt im Spiel gueltig, Absturz bleibt aus', () => {
    const full = memory(true);
    expect(saveBest('midtown', 42, full)).toBe(42);
    expect(loadBest('midtown', full)).toBeNull();
  });

  it('Geist: Rennen laeuft weiter, nichts gespeichert', () => {
    const full = memory(true);
    const race = { time: 0, done: false, best: null };
    const run = createGhostRun('midtown', race, full);
    run.step({ x: 0, y: 0, z: 0 });
    for (let i = 1; i <= 600; i++) { race.time += 0.1; race.done = i === 600; run.step({ x: i, y: 0, z: 0 }); }
    expect(full.map.size).toBe(0);
  });

  it('Avatar: Speichern wirft nicht, das Ergebnis gilt trotzdem', () => {
    const full = memory(true);
    let clean;
    expect(() => { clean = saveAvatar(DEFAULT_AVATAR, full); }).not.toThrow();
    expect(clean).toEqual(loadAvatar(memory()));
  });
});

describe('Groesse', () => {
  it('Geist: laengster erlaubter Weg bleibt unter 250 KB', () => {
    const s = memory();
    const race = { time: 0, done: false, best: null };
    const run = createGhostRun('midtown', race, s);
    const r = rnd(7);
    run.step({ x: 0, y: 100, z: 0 });
    const steps = MAX_SAMPLES - 5; // knapp unter der Grenze, je Sekunde 10 Lagen
    for (let i = 1; i <= steps; i++) { race.time = i * 0.1; race.done = i === steps; run.step({ x: r() * 5000 - 2500, y: r() * 400, z: r() * 9000 - 4500 }); }
    expect(s.map.size).toBe(1);
    expect(bytes(s)).toBeLessThan(250000);
  });

  it.runIf(process.env.MESSEN)('Messung: Bots lernen eine Strecke', { timeout: 3600000 }, () => {
    const route = ROUTES.find((r) => r.id === process.env.MESSEN);
    const s = memory();
    const pool = loadPool(s, route.id);
    const poles = [...polePositions(buildings, world.near), ...towerPoles];
    const stops = route.stops.map((name) => goals.find((g) => g.name === name));
    const bots = Array.from({ length: 6 }, (_, i) => createBot({ start, near: world.near, poles, tune: TUNE,
      jump: RELEASE_BOOST, goals: stops, route, pool, rnd: rnd(i * 18 + 5) }));
    let tries = 6;
    while (tries <= Number(process.env.VERSUCHE ?? 3000)) for (const g of bots) { const b = g.bot.tries; g.step(PHYSICS_DT); tries += g.bot.tries - b; }
    savePool(pool, s);
    console.log(JSON.stringify({ route: route.id, tries, legs: pool.legs.length, drifts: pool.legs.reduce((n, l) => n + l.drifts.length, 0), bytes: bytes(s) }));
  });
});

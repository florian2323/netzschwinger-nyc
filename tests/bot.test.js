// Bot: schwingt mit fester Zufallsfolge durch die echte Stadt, ohne festzustecken.
import { describe, it, expect } from 'vitest';
import { buildings, startPoint, towerPoles } from '../src/world/city.js';
import { createGrid } from '../src/world/grid.js';
import { polePositions } from '../src/world/poles.js';
import { createBot, loadPool, savePool } from '../src/game/bot.js';
import { createGoals } from '../src/game/goals.js';
import { createRace, ROUTES } from '../src/game/race.js';
import { PHYSICS_DT as DT } from '../src/player/movement.js';
import { SWING_PUSH, RELEASE_BOOST } from '../src/physics/rope.js';

// Die Bots fliegen ohne Ausrichten auf die Flugbahn mit Seil um Kanten, der Standard seit Task 93 (alte Fassung ?kreuzung=b, ?seil=a)
const OHNE_AUSRICHTEN = { flow: false, seil: 'b' };
const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const memoryStorage = () => {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
};

describe('Bot-Wissen ueber die Sitzung hinaus (Task 70)', () => {
  const trial = { heading: 0.2, aimUp: 0.7, fall: 0.2, hold: 0.6, drift: 0.1, firstYaw: 0, firstFall: 1, climb: 0.5, letGo: 6 };
  const entry = (score, extra = {}) => ({ trial: { ...trial, ...extra }, score, drifts: [0.25, 0.75] });
  const world = { start: { x: 0, y: 300, z: 0 }, near: () => [], poles: [] };

  it('speichern und neu laden: die Bots starten mit den gespeicherten Einstellungen, bei weniger Bots bleibt der Rest', () => {
    const storage = memoryStorage();
    savePool({ bests: [entry(10, { hold: 0.4 }), entry(30, { hold: 0.9 })] }, storage);
    const pool = loadPool(storage);
    const { bot } = createBot({ ...world, pool });
    expect(bot.trial).toEqual({ ...trial, hold: 0.9 }); // der erste Bot bekommt das Beste
    savePool(pool, storage); // ein Bot, noch kein Versuch zu Ende: nichts geht verloren
    expect(loadPool(storage).memory.map((e) => e.trial.hold).sort()).toEqual([0.4, 0.9]);
  });

  it('kaputte, alte oder gesperrte Daten ergeben frisches Lernen', () => {
    const stored = (value) => ({ getItem: () => value });
    const json = (version, bests) => JSON.stringify({ version, bests });
    for (const value of [null, 'kein json', 'null', json(0, [entry(1)]), json(1, 'x'), json(1, [null]), json(1, [entry(1, { hold: 99 })]),
      json(1, [entry(1, { aimUp: null })]), json(1, [{ trial, score: 1 }]), json(1, Array(9).fill(entry(1)))]) {
      expect(loadPool(stored(value)).memory, String(value)).toEqual([]);
    }
    expect(loadPool({ getItem: () => { throw new Error('gesperrt'); } }).memory).toEqual([]);
    expect(loadPool(stored(json(1, [entry(1)]))).memory).toHaveLength(1);
    expect(() => savePool({ bests: [entry(1)] }, { setItem: () => { throw new Error('voll'); } })).not.toThrow();
  });

  // Ohne Ausrichten (Task 182, 2026-12-09) ueber die Startwerte 5, 11, 23, 37, 41, 59 gemessen: die erste Sitzung erreicht in
  // 5 von 6 ein Ziel (nach 1, 1, 1, 5, 4 Versuchen), die zweite (Startwert + 1000) jedes Mal im ersten Versuch. Ein einzelner
  // Startwert haengt am Glueck, darum zaehlt die Gesamtaussage.
  it('die zweite Sitzung erreicht das erste Ziel in weniger Versuchen als die erste', { timeout: 300000 }, () => {
    const near = createGrid(buildings);
    const poles = [...polePositions(buildings, near), ...towerPoles];
    const goals = createGoals(buildings, startPoint());
    const results = [5, 11, 23, 37, 41, 59].map((s0) => {
      const storage = memoryStorage();
      const session = (seed) => {
        const pool = loadPool(storage);
        pool.changed = () => savePool(pool, storage);
        const { bot, step } = createBot({ start: startPoint(), near, poles, tune: { swing: SWING_PUSH, ...OHNE_AUSRICHTEN }, jump: RELEASE_BOOST, goals, rnd: seeded(seed), pool });
        let tries = null;
        for (let i = 0; i < 600 / DT && (tries === null || bot.tries === tries); i++) { // bis der erfolgreiche Versuch zu Ende ist
          step(DT);
          if (tries === null && bot.goals) tries = bot.tries;
        }
        return tries;
      };
      return { first: session(s0), second: session(s0 + 1000) };
    }).filter((r) => r.first !== null); // wo die erste Sitzung nichts erreicht, gibt es nichts nachzufliegen
    expect(results.length).toBeGreaterThanOrEqual(3);
    for (const r of results) expect(r.second, JSON.stringify(r)).toBeLessThanOrEqual(r.first);
    expect(results.filter((r) => r.second < r.first).length).toBeGreaterThanOrEqual(2);
  });
});

describe('Strecken-Wissen ueber die Sitzung hinaus (Task 100)', () => {
  const trial = { heading: 0.2, aimUp: 0.7, fall: 0.2, hold: 0.6, drift: 0.1, firstYaw: 0, firstFall: 1, climb: 0.5, letGo: 6 };
  const leg = { trial, drifts: [0.5], score: 1000 };
  const json = (version, legs) => JSON.stringify({ version, legs });

  it('speichert je Strecke getrennt und laesst das Wissen der freien Ziele in Ruhe', () => {
    const storage = memoryStorage();
    savePool({ route: 'a', bests: [], legs: [leg, { ...leg, mark: 900 }] }, storage);
    expect(loadPool(storage, 'a').legs).toEqual([{ ...leg, loaded: true }, { ...leg, mark: 900, loaded: true }]);
    expect(loadPool(storage, 'b').legs).toEqual([]);
    expect(storage.getItem('netzschwinger.bots')).toBeNull();
  });

  it('kaputte, alte oder zu grosse Daten ergeben frisches Lernen', () => {
    for (const value of [null, 'kein json', 'null', json(0, [leg]), json(1, 'x'), json(1, [null]), json(1, [{ ...leg, drifts: [2] }]),
      json(1, [{ ...leg, trial: { ...trial, hold: 99 } }]), json(1, [{ ...leg, mark: 'x' }]), json(1, Array(61).fill(leg))]) {
      expect(loadPool({ getItem: () => value }, 'a').legs, String(value)).toEqual([]);
    }
    expect(loadPool({ getItem: () => json(1, [leg]) }, 'a').legs).toHaveLength(1);
  });

  // Strecke 1, Startwerte 5, 11, 23, 37, 41, 59 (Task 182: ohne Ausrichten kommen 5 und 59 in 1800 s ganz durch). Erste Sitzung
  // lernt, zweite fliegt nach, danach lernt eine dritte mit anderem Schwung-Zug neu
  it('die naechste Sitzung fliegt die Abschnitte nach; nach geaenderter Physik lernt sie neu', { timeout: 600000 }, () => {
    const near = createGrid(buildings);
    const poles = [...polePositions(buildings, near), ...towerPoles];
    const goals = createGoals(buildings, startPoint());
    const session = (storage, seed, swing) => {
      const pool = loadPool(storage, ROUTES[0].id);
      pool.changed = () => savePool(pool, storage);
      const loaded = pool.legs.slice();
      const { bot, step } = createBot({ start: startPoint(), near, poles, tune: { swing, ...OHNE_AUSRICHTEN }, jump: RELEASE_BOOST, goals, route: ROUTES[0], pool, rnd: seeded(seed) });
      for (let i = 0; i < 1800 / DT && bot.routeTime === null; i++) step(DT);
      return { bot, pool, loaded };
    };
    let saved = null;
    let finished = 0;
    for (const s0 of [5, 11, 23, 37, 41, 59]) {
      const storage = memoryStorage();
      const first = session(storage, s0, SWING_PUSH);
      if (first.bot.routeTime === null) continue; // dieser Startwert kommt nicht durch: nichts nachzufliegen
      finished++;
      const second = session(storage, s0 + 1000, SWING_PUSH);
      expect(second.loaded.length).toBe(ROUTES[0].stops.length);
      expect(second.bot.tries).toBe(2); // im ersten Versuch durch (spawn nach dem Ziel zaehlt als zweiter)
      expect(second.bot.routeTime).toBe(first.bot.routeTime); // derselbe Flug
      saved ??= storage.getItem(`netzschwinger.bots.route.${ROUTES[0].id}`);
    }
    expect(finished).toBeGreaterThanOrEqual(2);

    const copy = memoryStorage();
    copy.setItem(`netzschwinger.bots.route.${ROUTES[0].id}`, saved);
    // Ein einzelner Bot haengt am Glueck (Task 104: 15 von 24 Startwerten, docs/ansicht/104-neulernen.md). Darum wie im Spiel:
    // sechs Bots mit gemeinsamem Wissen und den Zufallswerten von scripts/bot-routes.mjs, bis einer am Ziel ist
    const pool = loadPool(copy, ROUTES[0].id);
    const loaded = pool.legs.slice();
    expect(loaded.length).toBeGreaterThan(0);
    const bots = Array.from({ length: 6 }, (_, i) => createBot({ start: startPoint(), near, poles, tune: { swing: 3.8, ...OHNE_AUSRICHTEN },
      jump: RELEASE_BOOST, goals, route: ROUTES[0], pool, rnd: seeded(i * 18 + 5) }));
    for (let i = 0; i < 3600 / DT && bots.every((g) => g.bot.routeTime === null); i++) bots.forEach((g) => g.step(DT));
    for (const old of loaded) expect(pool.legs).not.toContain(old); // fuehrten nicht mehr ans Ziel: verworfen
    expect(bots.some((g) => g.bot.routeTime !== null)).toBe(true);
  });
});

describe('Bot im Zeitrennen (Task 71)', () => {
  it('fliegt auf einer Strecke nur das naechste Ziel an, nicht ein spaeteres', () => {
    const goals = [{ name: 'A', x: 100, y: 100, z: 0 }, { name: 'B', x: 0, y: 100, z: 0 }];
    const route = { id: 't', stops: ['A', 'B'] };
    const { bot, step } = createBot({ start: { x: 0, y: 100, z: 0 }, near: () => [], poles: [], goals, route, rnd: seeded(1) });
    bot.state = { ...bot.state, x: 0, y: 100, z: 0, vx: 0, vy: 0, vz: 0 }; // im zweiten Ziel, das erste steht noch aus
    step(DT);
    expect(bot.goals).toBe(0);
  });

  // Ohne Ausrichten (Task 182, 2026-12-09) mit den Startwerten 5, 11, 23, 37, 41, 59 und je einem Bot in 30 Minuten Spielzeit:
  // 5 (349 s) und 59 (211 s) schaffen beide Ziele, 11, 23 und 37 das erste. Alle drei Strecken: scripts/bot-routes.mjs
  it('Bots erreichen auf Strecke 1 das zweite Ziel', { timeout: 300000 }, () => {
    const near = createGrid(buildings);
    const poles = [...polePositions(buildings, near), ...towerPoles];
    const goals = createGoals(buildings, startPoint());
    expect(createRace(ROUTES[0], goals, startPoint(), null).stops).toHaveLength(2);
    let both = 0;
    for (const s0 of [5, 11, 23, 37, 41, 59]) {
      const pool = loadPool(memoryStorage(), ROUTES[0].id); // wie im Spiel: der Bot merkt sich die Abschnitte
      const { bot, step } = createBot({ start: startPoint(), near, poles, tune: { swing: SWING_PUSH, ...OHNE_AUSRICHTEN }, jump: RELEASE_BOOST, goals, route: ROUTES[0], pool, rnd: seeded(s0) });
      for (let i = 0; i < 1800 / DT && bot.routeTime === null; i++) step(DT);
      if (bot.reachedAt.length === 2) { both++; expect(bot.routeTime).toBeGreaterThan(0); }
    }
    expect(both).toBeGreaterThanOrEqual(2);
  });
});

describe('Seil auf dem Dach loesen (Task 198)', () => {
  const roof = { x: 0, z: 0, width: 100, depth: 100, height: 46 };
  const onRoof = (options) => {
    const { bot, step } = createBot({ start: { x: 0, y: 46, z: 0 }, near: () => [roof], poles: [], rnd: seeded(3), ...options });
    bot.state = { x: 0, y: 46, z: 0, vx: 0, vy: 0, vz: 0 };
    bot.rope = { x: 0, y: 150, z: 0, length: 300, hit: null }; // schlaff: er steht weiter auf dem Dach
    bot.wait = 99;
    step(DT);
    return bot;
  };

  it('mit Seil auf einem Dach laesst der Bot los und springt ab; roofRelease: false behaelt es (zum Gegenmessen)', () => {
    expect(onRoof({ roofRelease: false }).rope).not.toBeNull();
    const bot = onRoof({});
    expect(bot.rope).toBeNull();
    expect(bot.state.vy).toBeGreaterThan(0);
  });
});

describe('Bot', () => {
  it('startet auf dem ESB, schwingt und lernt', { timeout: 120000 }, () => {
    const near = createGrid(buildings);
    let seed = 5;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const start = startPoint();
    const { bot, step } = createBot({ start, near, poles: [...polePositions(buildings, near), ...towerPoles], tune: { swing: SWING_PUSH, ...OHNE_AUSRICHTEN }, jump: RELEASE_BOOST, goals: createGoals(buildings, startPoint()), rnd });
    expect(bot.state.x).toBe(start.x);
    expect(bot.state.y).toBe(start.y);
    let first = null;
    for (let i = 0; i < 600 / DT; i++) {
      step(DT);
      if (first === null && bot.tries === 2) first = bot.bestScore; // Ergebnis des ersten Versuchs
    }
    expect(bot.swings).toBeGreaterThan(10);
    expect(bot.tries).toBeGreaterThan(5);
    expect(bot.bestScore).toBeGreaterThan(300);
    expect(bot.score).toBe(bot.goals * 1000 + bot.far + bot.cells.size * 3); // Bewertung: Ziele, Weite, Neugier (3 m je Zelle)
    expect(bot.backShots).toBeGreaterThan(0); // nutzt von selbst Anker hinter sich (z. B. das Haus, von dem er springt)
  });

  // Task 46: ueber die vorab gewaehlten Startwerte 5, 11, 23, 37, 41, 59 statt an einem einzelnen (der hing an Glueck).
  // Stand 2026-12-02 (Task 50): 3 Ziele in je 10 Minuten (vor Task 46: 0), 5 von 6 werden besser als ihr erster Versuch.
  it('ueber sechs Startwerte: mindestens 2 Ziele in je 10 Minuten, mindestens 3 werden besser als ihr erster Versuch', { timeout: 600000 }, () => {
    const near = createGrid(buildings);
    const poles = [...polePositions(buildings, near), ...towerPoles]; // wie im Spiel, mit den Brooklyn-Turmmasten
    const goals = createGoals(buildings, startPoint());
    let reached = 0;
    let improved = 0;
    for (const s0 of [5, 11, 23, 37, 41, 59]) {
      let seed = s0;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const { bot, step } = createBot({ start: startPoint(), near, poles, tune: { swing: SWING_PUSH, ...OHNE_AUSRICHTEN }, jump: RELEASE_BOOST, goals, rnd });
      let first = null;
      for (let i = 0; i < 600 / DT; i++) {
        step(DT);
        if (first === null && bot.tries === 2) first = bot.bestScore; // Ergebnis des ersten Versuchs
      }
      reached += bot.reachedAt.length;
      if (bot.bestScore > first) improved++;
    }
    expect(reached).toBeGreaterThanOrEqual(2);
    expect(improved).toBeGreaterThanOrEqual(3); // lernt: bei mindestens der Haelfte wird der beste Weg besser als der erste
  });
});

describe('Schnellster Weg (Task 103)', () => {
  // Sechs Bots mit gemeinsamem Wissen und den Zufallswerten von scripts/bot-routes.mjs, Strecke 1, bis zur ersten Verbesserung (spaetestens 600 Versuche)
  it('nach dem ersten Durchkommen ersetzt nur ein schnellerer Versuch den festgehaltenen Weg', { timeout: 600000 }, () => {
    const near = createGrid(buildings);
    const poles = [...polePositions(buildings, near), ...towerPoles];
    const goals = createGoals(buildings, startPoint());
    const storage = memoryStorage();
    const pool = loadPool(storage, ROUTES[0].id);
    const stops = ROUTES[0].stops.length;
    const complete = () => pool.legs.at(-1)?.score >= stops * 1000;
    const kept = []; // Zeit ans letzte Ziel bei jeder Aenderung des ganzen Wegs
    let saved = null; // der Weg nach der letzten Aenderung
    pool.changed = () => {
      savePool(pool, storage);
      // changed() meldet auch persoenliche Bestwerte eines Bots: nur ein anderer Weg zaehlt
      if (!complete() || saved?.every((l, i) => l === pool.legs[i])) return;
      kept.push(pool.legs.at(-1).time);
      saved = pool.legs.slice();
    };
    const bots = Array.from({ length: 6 }, (_, i) => createBot({ start: startPoint(), near, poles, tune: { swing: SWING_PUSH, ...OHNE_AUSRICHTEN },
      jump: RELEASE_BOOST, goals, route: ROUTES[0], pool, rnd: seeded(i * 18 + 5) }));
    let tries = 6;
    let unchanged = 0; // beendete Versuche nach dem ersten Durchkommen, die den Weg stehen liessen
    while (tries <= 600 && !(kept.length > 1 && unchanged > 2)) {
      for (const g of bots) {
        const before = g.bot.tries;
        const changes = kept.length;
        g.step(DT);
        if (g.bot.tries === before) continue;
        tries++;
        if (saved && kept.length === changes) {
          unchanged++;
          expect(pool.legs.every((l, i) => l === saved[i]) && pool.legs.length === saved.length).toBe(true);
        }
      }
    }
    expect(kept.length).toBeGreaterThan(1); // mindestens einmal verbessert
    for (let i = 1; i < kept.length; i++) expect(kept[i]).toBeLessThan(kept[i - 1]);
    expect(unchanged).toBeGreaterThan(2); // langsamere und gescheiterte Versuche
    expect(loadPool(storage, ROUTES[0].id).legs.at(-1).time).toBe(kept.at(-1)); // gespeichert ist der schnellste
  });
});

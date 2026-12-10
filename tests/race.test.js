// Zeitrennen: Uhr ab dem Verlassen des Starts, nur das naechste Ziel zaehlt, nur bessere Zeiten werden gespeichert.
import { describe, it, expect } from 'vitest';
import { buildings, startPoint } from '../src/world/city.js';
import { createGoals, raceGoals, FREE_RINGS } from '../src/game/goals.js';
import { createRace, loadBest, saveBest, raceTime, ROUTES, TOURS, stopLabel } from '../src/game/race.js';

const start = startPoint();
const goals = raceGoals(createGoals(buildings, start)); // Strecken nehmen Ziele und freie Ringe
const memory = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) };
};
const at = (g, d = 0) => ({ x: g.x, y: g.y, z: g.z, [g.axis ?? 'x']: g[g.axis ?? 'x'] + d }); // d: in Richtung der Ring-Oeffnung

const byId = (id) => ROUTES.find((r) => r.id === id);

// eine ganze Strecke durchfliegen, jeder Schritt zaehlt dt
function fly(race, dt) {
  while (!race.done) {
    const g = goals[race.target];
    if (g.through) race.step(at(g, -1), dt);
    race.step(at(g, g.through ? 1 : 0), dt);
  }
}

describe('Zeitrennen', () => {
  it('Strecke besteht aus vorhandenen Zielen in fester Reihenfolge', () => {
    const race = createRace(byId('midtown'), goals, start, memory());
    expect(race.stops.map((i) => goals[i]?.name)).toEqual(['Empire State Building', 'Chrysler Building', 'One Vanderbilt', 'Rockefeller Center']);
  });

  it('Uhr steht auf dem Startplatz und laeuft nach dem Verlassen; Neustart setzt sie zurueck', () => {
    const race = createRace(byId('midtown'), goals, start, memory());
    race.step(start, 1);
    race.step({ ...start, x: start.x + 1 }, 1);
    expect(race.time).toBe(0);
    race.step({ ...start, x: start.x + 10 }, 0.5);
    race.step(start, 0.5); // zurueck auf den Platz haelt die Uhr nicht an
    expect(race.time).toBe(1);
    race.step({ ...start, restarted: true }, 0.5);
    expect(race.time).toBe(0);
    expect(race.passed).toBe(0);
  });

  it('falsches Ziel zaehlt nicht; Neustart beginnt wieder beim ersten', () => {
    const race = createRace(byId('midtown'), goals, start, memory());
    const [esb, chrysler] = race.stops.map((i) => goals[i]);
    race.step(at(chrysler), 1);
    expect(race.passed).toBe(0);
    race.step(at(esb, 1), 1); // von Chrysler (oestlich) vor den Ring
    expect(race.step(at(esb, -1), 1)).toBe(true);
    expect(race.target).toBe(race.stops[1]);
    expect(race.step({ ...start, restarted: true }, 1)).toBe(true);
    expect(race.target).toBe(race.stops[0]);
  });

  it('im Ziel bleibt die Zeit stehen; nur eine bessere wird gespeichert', () => {
    const storage = memory();
    const race = createRace(byId('midtown'), goals, start, storage);
    expect(race.best).toBeNull();
    fly(race, 2);
    const first = race.time;
    expect(race.best).toBe(first);
    race.step(start, 5);
    expect(race.time).toBe(first);
    race.reset();
    fly(race, 3); // langsamer
    expect(race.best).toBe(first);
    race.reset();
    fly(race, 1); // schneller
    expect(race.best).toBeLessThan(first);
    expect(loadBest('midtown', storage)).toBe(race.best);
  });

  it('kaputte Daten gelten als keine Bestzeit und werden ueberschrieben', () => {
    for (const bad of ['{kaputt', '"12"', '-3', '0', 'null', '[1]']) {
      const storage = { ...memory(), getItem: () => bad };
      expect(loadBest('midtown', storage)).toBeNull();
    }
    const storage = memory();
    storage.setItem('netzschwinger.best.midtown', 'kaputt');
    expect(saveBest('midtown', 42, storage)).toBe(42);
    expect(loadBest('midtown', storage)).toBe(42);
  });

  it('jede Strecke hat nur vorhandene Ziele, eigenen Namen und eigene Bestzeit', () => {
    expect(new Set(ROUTES.map((r) => r.id)).size).toBe(ROUTES.length);
    const storage = memory();
    ROUTES.forEach((r, k) => {
      expect(r.name).toBeTruthy();
      const race = createRace(r, goals, start, storage);
      expect(race.stops.every((i) => i >= 0), r.id).toBe(true);
      expect(race.best, r.id).toBeNull(); // die Zeiten der anderen Strecken zaehlen hier nicht
      fly(race, k + 1);
      expect(loadBest(r.id, storage)).toBe(race.time);
    });
  });

  it('Bruecken-Strecke (Task 191): Ringe an allen drei Bruecken, von Nord nach Sued, mit Menue-Namen', () => {
    const r = byId('bruecken');
    expect(r.name).toBe('Brücken');
    const race = createRace(r, goals, start, memory());
    const named = race.stops.map((i) => goals[i]);
    expect(named.every((g) => FREE_RINGS.includes(g))).toBe(true);
    expect(named.filter((g) => g.name.includes('Bridge')).map((g) => g.name.split(' ')[2])).toEqual(['Williamsburg', 'Manhattan', 'Brooklyn']);
    const zs = named.map((g) => g.z);
    expect(zs).toEqual([...zs].sort((a, b) => a - b));
  });

  it('Zeit als Minuten:Sekunden,Zehntel', () => {
    expect(raceTime(0)).toBe('0:00,0');
    expect(raceTime(65.49)).toBe('1:05,4');
  });
});

describe('Sightseeing-Tour (Task 192)', () => {
  const tour = TOURS[0];
  const dir = (g) => { // Himmelsrichtung vom ESB in 90-Grad-Sektoren: 0 N, 1 O, 2 S, 3 W
    const a = (Math.atan2(g.x - start.x, -(g.z - start.z)) * 180 / Math.PI + 360 + 45) % 360;
    return Math.floor(a / 90);
  };

  it('ist keine Zeitstrecke: nicht in ROUTES, damit Bots, Bestzeiten und Geist sie nicht kennen', () => {
    expect(ROUTES.some((r) => r.id === tour.id)).toBe(false);
    expect(tour.tour).toBe(true);
  });

  it('hat mindestens sechs vorhandene Ziele in allen vier Himmelsrichtungen und einen freien Ring', () => {
    const race = createRace(tour, goals, start, memory());
    expect(race.stops.length).toBeGreaterThanOrEqual(6);
    expect(race.stops.every((i) => i >= 0)).toBe(true);
    expect(new Set(race.stops).size).toBe(race.stops.length);
    expect(new Set(race.stops.map((i) => dir(goals[i])))).toEqual(new Set([0, 1, 2, 3]));
    expect(race.stops.some((i) => FREE_RINGS.includes(goals[i]))).toBe(true);
    tour.stops.forEach((s) => expect(stopLabel(s)).toBeTruthy());
  });

  it('keine Uhr, keine Bestzeit; das naechste Ziel folgt nach dem Durchfliegen; am Ende ist die Tour geschafft', () => {
    const storage = memory();
    const race = createRace(tour, goals, start, storage);
    race.step({ ...start, x: start.x + 50 }, 1); // losgelaufen
    expect(race.time).toBe(0);
    fly(race, 2);
    expect(race.done).toBe(true);
    expect(race.time).toBe(0);
    expect(race.best).toBeNull();
    expect(loadBest(tour.id, storage)).toBeNull();
    expect(storage.getItem('netzschwinger.best.' + tour.id)).toBeNull();
  });
});

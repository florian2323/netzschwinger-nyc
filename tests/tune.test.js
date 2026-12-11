// Task 93: die gewählte Mischung gilt ohne Schalter, die alten Fassungen bleiben per Schalter.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { tuneFrom } from '../src/player/movement.js';
import { SWING_PUSH } from '../src/physics/rope.js';
import { G } from '../src/physics/gravity.js';
import { TUNE } from './fixtures/tune.js';

const tune = (query = {}) => tuneFrom((name) => query[name] ?? null, { swing: 5, gravity: 16 });

describe('Standard-Steuerung (Task 93)', () => {
  it('ohne Schalter: kein Ausrichten, kein Abbiegen, Seil um Kanten, Kissen c', () => {
    expect(tune()).toMatchObject({ flow: false, carry: false, seil: 'b', kissen: 'c', swing: 5, gravity: 16 });
  });
  it('verworfene Schalter wirken nicht mehr (Task 231), ?luft=b bleibt', () => {
    const old = { kreuzung: 'b', kurve: 'b', seil: 'a', kissen: 'a', abprall: 'a', wand: 'b', ecke: 'b', schweben: 'b' };
    expect(tune(old)).toEqual(tune());
    expect(tune({ luft: 'b' }).luft).toBe('b');
  });
});

describe('Bot-Tests fliegen wie das Spiel (Task 197)', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

  it('die Test-Einstellung ist der Standard des Spiels: Kissen c, ohne Ausrichten, Seil um Kanten', () => {
    expect(TUNE).toEqual(tuneFrom(() => null, { swing: SWING_PUSH, gravity: G }));
    expect(TUNE).toMatchObject({ flow: false, seil: 'b', kissen: 'c' });
  });
  it('main.js baut seine Einstellung mit tuneFrom, die Bot-Fluege nehmen die Test-Einstellung', () => {
    expect(read('../src/main.js')).toMatch(/const TUNE = tuneFrom\(/);
    expect(read('../src/main.js')).toMatch(/createBot\(\{[^}]*tune: TUNE\b/);
    for (const file of ['./fixtures/route-bots.js', './bot.test.js', './speicher.test.js']) {
      expect(read(file), file).toContain("tune.js';");
      expect(read(file), file).not.toMatch(/tune: \{ swing/);
    }
  });
  it('auch das Mess-Skript scripts/bot-routes.mjs fliegt den Standard, die alte Steuerung nur mit TUNE=alt (Task 199)', () => {
    const script = read('../scripts/bot-routes.mjs');
    expect(script).toContain("process.env.TUNE === 'alt' ? { swing: SWING_PUSH } : (await load('/tests/fixtures/tune.js')).TUNE");
    expect(script).not.toMatch(/bounce|kissen|seil:/); // kein eigener Satz Schalter
  });
});

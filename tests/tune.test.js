// Task 93: die gewählte Mischung gilt ohne Schalter, die alten Fassungen bleiben per Schalter.
import { describe, it, expect } from 'vitest';
import { tuneFrom } from '../src/player/movement.js';

const tune = (query = {}) => tuneFrom((name) => query[name] ?? null, { swing: 5, gravity: 16 });

describe('Standard-Steuerung (Task 93)', () => {
  it('ohne Schalter: kein Ausrichten, kein Abbiegen, Seil um Kanten, Kissen c', () => {
    expect(tune()).toMatchObject({ flow: false, carry: false, seil: 'b', kissen: 'c', swing: 5, gravity: 16 });
  });
  it('Ausrichten und Abbiegen (Task 68), Weiterdrehen (Task 83), gerades Seil (Task 92) bleiben per Schalter', () => {
    expect(tune({ kreuzung: 'b' }).flow).toBe(true);
    expect(tune({ kurve: 'b' }).carry).toBe(true);
    expect(tune({ seil: 'a' }).seil).toBeUndefined();
  });
});

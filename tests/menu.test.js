// Streckenwahl im Menue (Task 59): freies Schwingen ist Standard, „Weiter“ ohne neue Wahl startet nichts neu.
import { describe, it, expect } from 'vitest';
import { createChoice, FREE } from '../src/ui/menu.js';

describe('Streckenwahl', () => {
  it('Standard ist freies Schwingen: Spielen ohne Wahl startet kein Rennen', () => {
    const choice = createChoice();
    expect(choice.picked).toBe(FREE);
    expect(choice.take()).toBeNull();
  });

  it('meldet eine neue Wahl genau einmal', () => {
    const choice = createChoice();
    choice.pick('kurz');
    expect(choice.take()).toBe('kurz');
    expect(choice.take()).toBeNull(); // Maus nicht gefangen, nochmal „Weiter“
  });

  it('Pause zeigt, was laeuft; dieselbe Strecke laeuft weiter, eine andere oder frei wird gemeldet', () => {
    const choice = createChoice();
    choice.sync('midtown'); // mit T gestartet
    expect(choice.picked).toBe('midtown');
    choice.pick('kurz');
    choice.pick('midtown');
    expect(choice.take()).toBeNull();
    choice.pick(FREE);
    expect(choice.take()).toBe(FREE);
  });
});

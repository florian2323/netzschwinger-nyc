// Task 197: Die Bots der Tests fliegen mit der Standard-Steuerung des Spiels (wie src/main.js ohne Schalter, Grundsatz 9).
import { tuneFrom } from '../../src/player/movement.js';
import { SWING_PUSH } from '../../src/physics/rope.js';
import { G } from '../../src/physics/gravity.js';

export const TUNE = tuneFrom(() => null, { swing: SWING_PUSH, gravity: G });

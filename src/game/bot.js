// Bot zum Zuschauen (Florian: abgucken, welche Wege er waehlt). Schwingt mit derselben Physik und denselben Hilfen wie die
// Figur: haelt eine Richtung, zielt im Fallen schraeg nach vorn oben (automatischer Anker), laesst los, wenn er am Ankerpunkt
// vorbei ist und wieder steigt. Landet er auf der Strasse, beginnt er auf einem anderen hohen Dach neu.
import { update, top } from '../player/movement.js';
import { autoPole, pivot } from '../player/web.js';
import { releaseBoost } from '../physics/rope.js';

const STILL = { forward: 0, right: 0, yaw: 0 };
const EYE = 1.8; // m
const AIM_UP = 0.65; // Anteil nach oben in der Zielrichtung (etwa 40 Grad)
const RETRY = 0.15; // s bis zum naechsten Versuch, wenn kein Mast passt
const FALL_BEFORE_SHOT = 0.25; // s freier Fall nach dem Loslassen, bevor er wieder schiesst
const MIN_HOLD = 0.5; // s am Seil, bevor er loslassen darf
const MAX_HOLD = 4; // s, spaetestens dann laesst er los
const DRIFT = 0.25; // rad, so stark aendert er seine Richtung je Schwung hoechstens
const SPAWN_MIN_HEIGHT = 120; // m, Startdaecher
const JUMP_UP = 6; // m/s beim Start, wie der Absprung an der Dachkante
const JUMP_SPEED = 12; // m/s
const MAX_LANDINGS = 3; // so oft hintereinander ohne Schwung gelandet: woanders neu beginnen
const SEARCH = 160; // m, Gebaeude in diesem Umkreis zaehlen fuer die Sicht auf Masten

// near(x, z, r): Gebaeude in der Naehe (grid.js); tune wie bei update(); jump: Sprung beim Loslassen in m/s
export function createBot({ buildings, near, poles, tune = {}, jump = 0, rnd = Math.random }) {
  // Nur Einzelhaeuser: auf der Stufe eines gestapelten Gebaeudes sprang er gegen den Turm darueber (Teile heissen <id>-<n>)
  const roofs = buildings.filter((b) => top(b) >= SPAWN_MIN_HEIGHT && (b.base ?? 0) === 0 && !/-\d+$/.test(b.id));
  const bot = { state: null, rope: null, heading: 0, wait: 0, held: 0, swings: 0, start: null, landings: 0 };

  function spawn() {
    const b = roofs[Math.floor(rnd() * roofs.length)];
    bot.heading = rnd() * Math.PI * 2;
    bot.start = { x: b.x, y: top(b), z: b.z, vx: 0, vy: 0, vz: 0 };
    bot.state = { ...bot.start, vx: Math.cos(bot.heading) * JUMP_SPEED, vy: JUMP_UP, vz: Math.sin(bot.heading) * JUMP_SPEED };
    bot.rope = null;
    bot.wait = FALL_BEFORE_SHOT;
    bot.landings = 0;
  }

  function shoot() {
    const s = bot.state;
    const h = Math.hypot(1, AIM_UP);
    const dir = { x: Math.cos(bot.heading) / h, y: AIM_UP / h, z: Math.sin(bot.heading) / h };
    const hit = autoPole({ x: s.x, y: s.y + EYE, z: s.z }, dir, near(s.x, s.z, SEARCH), poles);
    if (!hit) { bot.wait = RETRY; return; }
    const p = pivot(hit);
    bot.rope = { ...p, hit, length: Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) };
    bot.held = 0;
    bot.swings++;
    bot.landings = 0;
  }

  function release() {
    bot.state = releaseBoost(bot.state, jump);
    bot.rope = null;
    bot.wait = FALL_BEFORE_SHOT;
    bot.heading += (rnd() - 0.5) * 2 * DRIFT;
  }

  function step(dt) {
    const s = bot.state;
    if (!bot.rope) {
      bot.wait -= dt;
      if (bot.wait <= 0 && s.vy < 0) shoot();
    } else {
      bot.held += dt;
      const ahead = (s.x - bot.rope.x) * Math.cos(bot.heading) + (s.z - bot.rope.z) * Math.sin(bot.heading);
      if ((bot.held > MIN_HOLD && s.vy > 0 && ahead > 0) || bot.held > MAX_HOLD) release();
    }
    bot.state = update(bot.state, STILL, dt, near(bot.state.x, bot.state.z, 10), bot.start, bot.rope, tune);
    if (bot.state.restarted) spawn();
    else if (bot.state.vy === 0 && !bot.rope) { // auf einem Dach gelandet: weiter in Flugrichtung abspringen
      if (++bot.landings > MAX_LANDINGS) { spawn(); return; }
      bot.state = { ...bot.state, vx: Math.cos(bot.heading) * JUMP_SPEED, vy: JUMP_UP, vz: Math.sin(bot.heading) * JUMP_SPEED };
    }
  }

  spawn();
  return { bot, step };
}

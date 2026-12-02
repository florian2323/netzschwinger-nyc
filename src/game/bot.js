// Bot zum Zuschauen (Florian: abgucken, welche Wege er waehlt). Schwingt mit derselben Physik und denselben Hilfen wie die
// Figur und startet wie sie oben auf dem Empire State Building. Er lernt durch Ausprobieren: Jedes Leben ist ein Versuch mit
// leicht veraenderten Einstellungen; kommt er weiter als bisher, behaelt er sie.
// So fliegt er: haelt seine Richtung, zielt im Fallen schraeg nach vorn oben (automatischer Anker), laesst los, wenn er am
// Ankerpunkt vorbei ist und wieder steigt.
// Mit Zielen fliegt er auf das naechste noch offene Ziel zu; gelernt wird dann nur die Abweichung davon (heading).
// Bewertung: jedes erreichte Ziel (goals.js) zaehlt so viel wie GOAL_POINTS Meter Weite, die Weite entscheidet bei Gleichstand.
import { createTracker } from './goals.js';
import { update } from '../player/movement.js';
import { autoPole, pivot } from '../player/web.js';
import { releaseBoost, takeUp } from '../physics/rope.js';

const STILL = { forward: 0, right: 0, yaw: 0 };
const EYE = 1.8; // m
const RETRY = 0.15; // s bis zum naechsten Versuch, wenn kein Mast passt
const MAX_HOLD = 4; // s, spaetestens dann laesst er los
const MAX_LANDINGS = 3; // so oft hintereinander ohne Schwung gelandet: Versuch zu Ende
const MAX_WALK = 8; // s, laenger laeuft er auf einem Zieldach nicht (40 m bei Laufgeschwindigkeit dauern deutlich weniger)
const JUMP_UP = 6; // m/s beim Absprung, wie an der Dachkante
const JUMP_SPEED = 12; // m/s
const GOAL_POINTS = 1000; // m Weite je erreichtem Ziel
const APPROACH = 40; // m waagerecht: so nah am Ziel und darueber laesst er los und faellt drauf
const SEARCH = 160; // m, Gebaeude in diesem Umkreis zaehlen fuer die Sicht auf Masten

// Einstellungen, die er lernt, mit ihren Grenzen
const RANGES = {
  heading: [-Infinity, Infinity], // rad, Flugrichtung beim Absprung (mit Zielen: Abweichung von der Richtung zum Ziel)
  aimUp: [0.3, 1.3], // Anteil nach oben in der Zielrichtung
  fall: [0.05, 0.8], // s freier Fall nach dem Loslassen, bevor er schiesst
  hold: [0.3, 1.5], // s mindestens am Seil
  drift: [0, 0.5], // rad, so stark darf er seine Richtung je Schwung zufaellig aendern
};
const clamp = (k, v) => Math.max(RANGES[k][0], Math.min(RANGES[k][1], v));

// start: Startpunkt { x, y, z } (Fuesse); near(x, z, r): Gebaeude in der Naehe (grid.js); tune wie bei update();
// jump: Sprung beim Loslassen in m/s; goals: Ziele aus createGoals (optional)
export function createBot({ start, near, poles, tune = {}, jump = 0, goals = [], rnd = Math.random }) {
  const tracker = createTracker(goals);
  const bot = {
    state: null, rope: null, heading: 0, wait: 0, held: 0, swings: 0, landings: 0,
    start: { ...start, vx: 0, vy: 0, vz: 0 },
    tries: 0, trial: null, best: null, bestScore: 0, score: 0, far: 0, // Lernen: Versuche, Einstellungen, Bewertung, Weite in m
    goals: 0, bestGoals: 0, // erreichte Ziele im aktuellen und im besten Versuch
    time: 0, reachedAt: [], // Sekunden seit dem Start; reachedAt[k]: wann er zum ersten Mal k + 1 Ziele in einem Versuch hatte
  };

  const flat = (g) => { const s = bot.state ?? bot.start; return Math.hypot(g.x - s.x, g.z - s.z); };
  const nextGoal = () => { // naechstes offenes Ziel, null ohne Ziele
    let best = null;
    goals.forEach((g, i) => { if (tracker.armed[i] && !tracker.reached.has(i) && (!best || flat(g) < flat(best))) best = g; });
    return best;
  };
  const course = () => {
    const g = nextGoal();
    if (!g) return bot.trial.heading;
    const s = bot.state ?? bot.start;
    return Math.atan2(g.z - s.z, g.x - s.x) + (flat(g) < APPROACH ? 0 : bot.trial.heading); // im Anflug genau drauf zu
  };
  // Im Anflug steuert er wie ein Spieler mit WASD aufs Ziel zu (in der Luft verschieben, auf dem Dach laufen)
  function steer() {
    const g = nextGoal();
    if (!g || flat(g) >= APPROACH || flat(g) < 1 || bot.state.y < g.y - 3) return STILL;
    return { forward: 1, right: 0, yaw: Math.atan2(-(g.x - bot.state.x), -(g.z - bot.state.z)) };
  }
  const onGoalRoof = () => { const g = nextGoal(); return g && flat(g) < APPROACH && Math.abs(bot.state.y - g.y) < 3; };
  const over = () => { const g = nextGoal(); return g && flat(g) < APPROACH && bot.state.y > g.y; }; // ueber dem Ziel: fallen lassen
  const fresh = () => ({ heading: goals.length ? (rnd() - 0.5) * 1.2 : rnd() * Math.PI * 2, aimUp: 0.5 + rnd() * 0.5, fall: 0.1 + rnd() * 0.4, hold: 0.4 + rnd() * 0.6, drift: rnd() * 0.3 });
  function mutate(p) {
    if (rnd() < 0.15) return fresh(); // ab und zu etwas ganz Neues probieren
    return {
      heading: goals.length ? Math.max(-1, Math.min(1, p.heading + (rnd() - 0.5) * 0.4)) : p.heading + (rnd() - 0.5) * 0.6,
      aimUp: clamp('aimUp', p.aimUp * (0.8 + rnd() * 0.4)),
      fall: clamp('fall', p.fall + (rnd() - 0.5) * 0.15),
      hold: clamp('hold', p.hold + (rnd() - 0.5) * 0.3),
      drift: clamp('drift', p.drift + (rnd() - 0.5) * 0.1),
    };
  }

  function spawn() {
    if (bot.trial && bot.score > bot.bestScore) { bot.best = bot.trial; bot.bestScore = bot.score; bot.bestGoals = bot.goals; }
    bot.tries++;
    bot.trial = bot.best ? mutate(bot.best) : fresh();
    bot.score = 0;
    bot.far = 0;
    bot.goals = 0;
    tracker.reset();
    bot.state = null;
    bot.heading = course();
    bot.state = { ...bot.start, vx: Math.cos(bot.heading) * JUMP_SPEED, vy: JUMP_UP, vz: Math.sin(bot.heading) * JUMP_SPEED };
    bot.rope = null;
    bot.wait = bot.trial.fall;
    bot.landings = 0;
  }

  function shoot() {
    const s = bot.state;
    const up = bot.trial.aimUp;
    const h = Math.hypot(1, up);
    const dir = { x: Math.cos(bot.heading) / h, y: up / h, z: Math.sin(bot.heading) / h };
    const hit = autoPole({ x: s.x, y: s.y + EYE, z: s.z }, dir, near(s.x, s.z, SEARCH), poles);
    if (!hit) { bot.wait = RETRY; return; }
    const p = pivot(hit);
    bot.rope = { ...p, hit, length: Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) };
    bot.held = 0;
    bot.swings++;
    bot.landings = 0;
  }

  function release() {
    bot.state = releaseBoost(bot.state, jump, bot.rope);
    bot.rope = null;
    bot.wait = bot.trial.fall;
    bot.heading = (goals.length ? course() : bot.heading) + (rnd() - 0.5) * 2 * bot.trial.drift;
  }

  function step(dt) {
    bot.time += dt;
    const s = bot.state;
    if (!bot.rope) {
      bot.wait -= dt;
      if (bot.wait <= 0 && s.vy < 0 && !over()) shoot();
    } else {
      bot.held += dt;
      const ahead = (s.x - bot.rope.x) * Math.cos(bot.heading) + (s.z - bot.rope.z) * Math.sin(bot.heading);
      if ((bot.held > bot.trial.hold && s.vy > 0 && ahead > 0) || bot.held > MAX_HOLD || over()) release();
    }
    if (bot.rope) bot.rope = takeUp(bot.state, bot.rope);
    bot.state = update(bot.state, steer(), dt, near(bot.state.x, bot.state.z, 10), bot.start, bot.rope, tune);
    if (bot.state.restarted) { spawn(); return; }
    bot.far = Math.max(bot.far, Math.hypot(bot.state.x - bot.start.x, bot.state.z - bot.start.z));
    tracker.check(bot.state);
    bot.goals = tracker.reached.size;
    while (bot.reachedAt.length < bot.goals) bot.reachedAt.push(bot.time);
    bot.score = bot.goals * GOAL_POINTS + bot.far;
    const walking = bot.state.vy === 0 && !bot.rope && onGoalRoof();
    bot.walked = walking ? (bot.walked ?? 0) + dt : 0;
    if (bot.walked > MAX_WALK) { spawn(); return; } // laeuft er auf dem Zieldach gegen eine Wand: Versuch zu Ende
    if (bot.state.vy === 0 && !bot.rope && !walking) { // auf einem Dach gelandet: weiter in Flugrichtung abspringen
      if (++bot.landings > MAX_LANDINGS) { spawn(); return; }
      if (goals.length) bot.heading = course();
      bot.state = { ...bot.state, vx: Math.cos(bot.heading) * JUMP_SPEED, vy: JUMP_UP, vz: Math.sin(bot.heading) * JUMP_SPEED };
    }
  }

  spawn();
  return { bot, step };
}

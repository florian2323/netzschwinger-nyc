// Bot zum Zuschauen (Florian: abgucken, welche Wege er waehlt). Schwingt mit derselben Physik und denselben Hilfen wie die
// Figur und startet wie sie oben auf dem Empire State Building. Er lernt durch Ausprobieren: Jedes Leben ist ein Versuch mit
// leicht veraenderten Einstellungen; kommt er weiter als bisher, behaelt er sie.
// So fliegt er: haelt seine Richtung, zielt im Fallen schraeg nach vorn oben (automatischer Anker), laesst los, wenn er am
// Ankerpunkt vorbei ist und wieder steigt.
// Mit Zielen fliegt er auf das naechste noch offene Ziel zu; gelernt wird dann nur die Abweichung davon (heading).
// Bewertung: jedes erreichte Ziel (goals.js) zaehlt so viel wie GOAL_POINTS Meter Weite, dazu Weite und Neugier (neu besuchte
// Zellen). Ideenreicher ohne Vorgaben (Florian, Task 46): Den ersten Schuss nach dem Absprung lernt er eigens (Richtung,
// auch nach hinten, und wie lange er vorher faellt); so kann er z. B. das Haus nutzen, von dem er springt. Im Stehen auf der
// Spitze geht kein Schuss: Masten muessen hoeher haengen als das Auge (web.js AUTO_MIN_RISE). Er tauscht beste
// Einstellungen mit anderen Bots (pool) und probiert nach laengerem Stillstand etwas ganz Neues.
import { createTracker } from './goals.js';
import { createRace } from './race.js';
import { update } from '../player/movement.js';
import { autoPole, pivot } from '../player/web.js';
import { align, releaseBoost, takeUp } from '../physics/rope.js';
import { wrapStep } from '../physics/wrap.js';

const STILL = { forward: 0, right: 0, yaw: 0 };
const EYE = 1.8; // m
const RETRY = 0.15; // s bis zum naechsten Versuch, wenn kein Mast passt
const MAX_HOLD = 4; // s, spaetestens dann laesst er los
const MAX_LANDINGS = 3; // so oft hintereinander ohne Schwung gelandet: Versuch zu Ende
const STUCK = 3; // s fast regungslos (unter 1 m/s): neuer Versuch (haengt z. B. nach einem Wandtreffer still am Seil)
const MAX_WALK = 8; // s, laenger laeuft er auf einem Zieldach nicht (40 m bei Laufgeschwindigkeit dauern deutlich weniger)
const JUMP_UP = 6; // m/s beim Absprung, wie an der Dachkante
const JUMP_SPEED = 12; // m/s
const GOAL_POINTS = 1000; // m Weite je erreichtem Ziel
const APPROACH = 40; // m waagerecht: so nah am Ziel und darueber laesst er los und faellt drauf
const NOVELTY = 3; // m Weite je neu besuchter Zelle
const CELL = 40; // m Kantenlaenge einer Zelle fuer die Neugier
const STALE = 6; // Versuche ohne Verbesserung, danach etwas ganz Neues
const SHARE = 0.1; // Anteil der Versuche, die mit dem Besten eines anderen Bots starten
const CLIMB_AIM = 100; // m waagerecht: so nah an einem hoeheren Streckenziel schiesst er genau darauf
const DIRECT_AFTER = 15; // Versuche am selben Abschnitt, danach probiert er den direkten Schuss
// Lange Abschnitte (Task 98): Zwischenstaende, sonst muessten 3,7 km in einem einzigen guten Versuch gelingen
const LONG_LEG = 2000; // m: erst ab dieser Laenge (nur Flatiron - One WTC; die uebrigen Strecken bleiben, wie sie waren)
const MARK_STEP = 200; // m naeher am Ziel als der letzte Stand: neuer Zwischenstand
const MARK_HEIGHT = 60; // m: darunter nicht, von dort geht es selten weiter
const DEAD_END = 100; // Versuche ohne neuen Stand: den letzten Zwischenstand verwerfen
const COUNTER_MAX = 12; // m, groesste gelernte Duldung neben der Linie beim Gegenlenken
const SEARCH = 160; // m, Gebaeude in diesem Umkreis zaehlen fuer die Sicht auf Masten
// Umsehen (Task 164, lookAround): so lange im Fallen ohne Mast, dann auch zur Seite und nach hinten
const LOOK_AFTER = 1; // s
const LOOK = [Math.PI / 2, -Math.PI / 2, (3 * Math.PI) / 4, (-3 * Math.PI) / 4, Math.PI]; // rad gegen die Zielrichtung

// Gespeichertes Wissen (Task 70)
const KEY = 'netzschwinger.bots';
const VERSION = 1; // erhoehen, wenn sich die Bedeutung der Einstellungen aendert: dann lernen die Bots frisch
const MAX_SAVED = 8; // Eintraege, so viele wie hoechstens Bots (?bots)
const MAX_DRIFTS = 200; // gemerkte Zufallswerte je Eintrag (einer je Loslassen)
// Strecken-Wissen (Task 100): festgehaltene Abschnitte, je Strecke ein eigener Schluessel
const ROUTE_KEY = 'netzschwinger.bots.route.';
const ROUTE_VERSION = 1;
const MAX_LEGS = 60; // Abschnitte und Zwischenstaende je Strecke (laengste Strecke: rund 20)
const MAX_LEG_DRIFTS = 500; // Zufallswerte je Abschnitt
// Schnellster Weg (Task 103): Anteil der Versuche, die eine ganz geschaffte Strecke abwandeln. Der Rest fliegt sie nach,
// damit im Zeitrennen weiter Bots ankommen
const IMPROVE = 0.5;
// Neulernen (Task 104): Anteil der Versuche, die am offenen Abschnitt die verworfene Fassung abwandeln
const FROM_OLD = 0.5;

// Einstellungen, die er lernt, mit ihren Grenzen
const RANGES = {
  heading: [-Infinity, Infinity], // rad, Flugrichtung beim Absprung (mit Zielen: Abweichung von der Richtung zum Ziel)
  aimUp: [0.3, 1.3], // Anteil nach oben in der Zielrichtung
  fall: [0.05, 0.8], // s freier Fall nach dem Loslassen, bevor er schiesst
  hold: [0.3, 1.5], // s mindestens am Seil
  drift: [0, 0.5], // rad, so stark darf er seine Richtung je Schwung zufaellig aendern
  firstYaw: [-Math.PI, Math.PI], // rad, Richtung des ersten Schusses gegen die Flugrichtung (pi: nach hinten)
  firstFall: [0.05, 4], // s freier Fall vor dem ersten Schuss
  climb: [0, 2], // so viel steiler zielt er, wenn er unter dem naechsten Ziel ist (hangelt sich hoch)
  letGo: [0, 12], // m/s: laesst im Aufschwung erst los, wenn er nur noch so schnell steigt (0 = ganz oben)
};
const clamp = (k, v) => Math.max(RANGES[k][0], Math.min(RANGES[k][1], v));

const usableDrifts = (d, max) => Array.isArray(d) && d.length <= max && d.every((v) => v >= 0 && v <= 1);
const usableTrial = (t) => Object.entries(RANGES).every(([k, [min, max]]) => Number.isFinite(t?.[k]) && t[k] >= min && t[k] <= max);
const usable = (e) => Number.isFinite(e?.score) && e.score >= 0 && usableDrifts(e.drifts, MAX_DRIFTS) && usableTrial(e.trial);
const usableLeg = (l) => Number.isFinite(l?.score) && l.score >= 0 && usableDrifts(l.drifts, MAX_LEG_DRIFTS) && usableTrial(l.trial) &&
  (l.mark === undefined || (Number.isFinite(l.mark) && l.mark >= 0)) &&
  (l.time === undefined || (Number.isFinite(l.time) && l.time >= 0));

function read(storage, key) {
  try {
    return JSON.parse(storage?.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function write(storage, key, value) {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch { /* voll oder gesperrt: dann gilt das Wissen nur fuer diese Sitzung */ }
}

// Pool mit dem Wissen frueherer Sitzungen (memory: [{ trial, score, drifts }], bestes zuerst). Fehlende, kaputte oder alte Daten und
// gesperrter Speicher ergeben einen leeren Pool: frisches Lernen.
// routeId: Pool fuer eine Strecke, mit ihren festgehaltenen Abschnitten (legs) statt des Wissens der freien Ziele
export function loadPool(storage = globalThis.localStorage, routeId = null) {
  if (routeId) {
    const data = read(storage, ROUTE_KEY + routeId);
    const ok = data?.version === ROUTE_VERSION && Array.isArray(data.legs) && data.legs.length <= MAX_LEGS && data.legs.every(usableLeg);
    // loaded: noch nicht nachgeflogen; fuehrt der Abschnitt nicht mehr ans Ziel, wird er verworfen
    return { bests: [], memory: [], route: routeId, legs: ok ? data.legs.map((l) => ({ ...l, loaded: true })) : [] };
  }
  const data = read(storage, KEY);
  const ok = data?.version === VERSION && Array.isArray(data.bests) && data.bests.length <= MAX_SAVED && data.bests.every(usable);
  return { bests: [], memory: ok ? data.bests : [] };
}

// Beste Einstellungen aller Bots; was in dieser Sitzung kein Bot uebernommen hat (weniger Bots), bleibt erhalten.
// Strecken-Pool: nur die Abschnitte (bis zum ersten zu grossen; der Anfang bleibt fuer sich gueltig)
export function savePool(pool, storage = globalThis.localStorage) {
  if (pool.route) {
    const all = pool.legs.slice(0, MAX_LEGS);
    const big = all.findIndex((l) => l.drifts.length > MAX_LEG_DRIFTS);
    const legs = (big < 0 ? all : all.slice(0, big)).map(({ trial, drifts, score, mark, time }) => ({ trial, drifts, score, mark, time }));
    write(storage, ROUTE_KEY + pool.route, { version: ROUTE_VERSION, legs });
    return;
  }
  const bests = [...pool.bests.filter((o) => o.trial), ...(pool.memory ?? []).slice(pool.bests.length)]
    .map(({ trial, score, drifts }) => ({ trial, score, drifts }))
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_SAVED);
  write(storage, KEY, { version: VERSION, bests });
}

// start: Startpunkt { x, y, z } (Fuesse); near(x, z, r): Gebaeude in der Naehe (grid.js); tune wie bei update();
// jump: Sprung beim Loslassen in m/s; goals: Ziele aus createGoals (optional)
// pool: gemeinsames Objekt mehrerer Bots ({ bests: [] } oder loadPool()), um beste Einstellungen zu tauschen (optional);
// route: Strecke aus race.js statt der freien Ziele, mit den Regeln des Zeitrennens (Task 71); braucht eigenen
// (loadPool(storage, route.id)) oder keinen Pool, weil sich die Bewertungen nicht mit denen der freien Ziele vergleichen lassen
// Auf einer Strecke lernt er abschnittsweise (Task 97): Wie er ein Ziel zum ersten Mal erreicht hat, wird festgehalten (pool.legs,
// fuer alle Bots) und danach genau nachgeflogen; veraendert wird nur der offene Abschnitt. Sonst zerstoert jede Aenderung auch
// den gelungenen Anfang (Midtown: nur 3 von 600 Versuchen kamen wieder durch den ersten Ring). Auf sehr langen Abschnitten haelt er
// auch Zwischenstaende fest (Task 98, LONG_LEG) und verwirft den letzten wieder, wenn es von dort nicht weitergeht.
// Ist die ganze Strecke geschafft, wandelt ein Teil der Versuche einen Abschnitt ab (Task 103). Kommt so ein Versuch schneller
// ans letzte Ziel, ersetzt er den festgehaltenen Weg ab diesem Abschnitt. Nur bis ans Ende zaehlt: ein schnellerer Abschnitt
// in der Mitte endet woanders, und die folgenden passten nicht mehr
// roofRelease: Seil auf dem Dach loesen (Task 140, Standard seit Task 198); abschaltbar zum Gegenmessen, siehe step()
// lookAround: Umsehen, siehe shoot(); Standard aus, an auf Strecken, die es verlangen (race.js, Task 196)
// mit pool.memory beginnt der erste Versuch mit gespeicherten Einstellungen, pool.changed() meldet jede Verbesserung
export function createBot({ start, near, poles, tune = {}, jump = 0, goals = [], rnd = Math.random, pool = null, route = null, improve: improveShare = IMPROVE, roofRelease = true, lookAround = route?.lookAround ?? false }) {
  const tracker = createTracker(goals);
  const race = route && createRace(route, goals, { ...start }, null); // ohne Speicher: Bots setzen keine Bestzeit des Spielers
  const bot = {
    state: null, rope: null, heading: 0, wait: 0, held: 0, swings: 0, landings: 0,
    start: { ...start, vx: 0, vy: 0, vz: 0 },
    tries: 0, trial: null, best: null, bestScore: 0, score: 0, far: 0, // Lernen: Versuche, Einstellungen, Bewertung, Weite in m
    goals: 0, bestGoals: 0, // erreichte Ziele im aktuellen und im besten Versuch
    time: 0, reachedAt: [], // Sekunden seit dem Start; reachedAt[k]: wann er zum ersten Mal k + 1 Ziele in einem Versuch hatte
    arrivals: 0, // Versuche, die die ganze Strecke geschafft haben
    routeTime: null, // schnellste Zeit ueber die ganze Strecke (s)
    cells: new Set(), stale: 0, backShots: 0, first: true, // Neugier: Zellen im Versuch; Versuche ohne Besserung; Schuesse nach hinten; erster Schuss steht aus
  };
  // Wissen aus einer frueheren Sitzung: Einstellungen samt den Zufallswerten (drift) des besten Versuchs, damit er wieder
  // denselben Weg fliegt. Die Punktzahl wird neu erflogen: Nach Aenderungen an Welt oder Physik bleibt nichts Unerreichbares stehen
  const memory = pool?.memory?.length ? pool.memory[pool.bests.length % pool.memory.length] : null;
  const me = { trial: memory?.trial ?? null, drifts: memory?.drifts ?? [], score: 0 };
  let drifts = [], replay = []; // Zufallswerte des laufenden Versuchs; die gespeicherten, die er wiederholt
  let leg = null; // Strecke: laufender Abschnitt { passed, from: Abstand zum Ziel am Anfang, best: groesste Annaeherung }
  // Auf einer Strecke zaehlt statt Weite und Neugier, wie nah er dem naechsten Ziel kommt (raeumlich: Hoehe zaehlt mit), als
  // Anteil des Abschnitts: so ist ein erreichtes Ziel immer mehr wert als jede Annaeherung
  const routeScore = () => {
    if (race.done) return race.passed * GOAL_POINTS;
    const g = goals[race.target], s = bot.state;
    const d = Math.hypot(g.x - s.x, g.y - s.y, g.z - s.z);
    if (leg?.passed !== race.passed) leg = { passed: race.passed, from: d, best: 0 };
    leg.best = Math.max(leg.best, leg.from - d);
    return (race.passed + leg.best / leg.from) * GOAL_POINTS;
  };
  pool?.bests.push(me);
  // Strecke: festgehaltene Abschnitte { trial, drifts, score, mark }; mark: Zwischenstand auf langem Abschnitt, sein Abstand zum Ziel
  const legs = pool ? (pool.legs ??= []) : [];
  let locked = [], legFrom = 0; // Abschnitte, die dieser Versuch nachfliegt; erster Zufallswert des laufenden Abschnitts
  let section = 0; // laufender Abschnitt (Index in locked, dahinter der offene)
  let open = null; // Einstellungen fuer den offenen Abschnitt
  let known = null; // letzter festgehaltener Abschnitt, als er zuletzt lernte
  let since = 0; // Versuch, seit dem er am offenen Abschnitt lernt
  let variant = null; // abgewandelter Abschnitt dieses Versuchs { at, trial, drifts: so viele Zufallswerte uebernommen er }
  const old = pool ? (pool.old ??= []) : []; // verworfene geladene Abschnitte (je Index), Vorlage zum Neulernen (Task 104)
  let guess = null; // abgewandelte verworfene Fassung, die dieser Versuch am offenen Abschnitt fliegt { at, trial, drifts }
  let flown = []; // was dieser Versuch ab dem abgewandelten Abschnitt geflogen ist (je Index in locked)

  const flat = (g) => { const s = bot.state ?? bot.start; return Math.hypot(g.x - s.x, g.z - s.z); };
  const nextGoal = () => { // naechstes offenes Ziel, null ohne Ziele
    if (race) return race.target === null ? null : goals[race.target]; // nur das naechste der Strecke zaehlt
    let best = null;
    // Ring zum Durchfliegen nur, wenn er darunter ist (hinaufschwingen); von oben faellt man nur vorbei
    const open = (g) => !g.through || (bot.state ?? bot.start).y < g.y;
    goals.forEach((g, i) => { if (open(g) && !tracker.reached.has(i) && (!best || flat(g) < flat(best))) best = g; });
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
    if (!g || flat(g) >= APPROACH || flat(g) < 1 || bot.state.y < g.y - (g.through ? 10 : 3)) return correct();
    return { forward: 1, right: 0, yaw: Math.atan2(-(g.x - bot.state.x), -(g.z - bot.state.z)) };
  }
  // Ohne Ausrichten zieht der Faden seitlich zum Mast. Dann haelt er in der Luft wie ein Spieler W in seine Richtung und
  // lenkt mit A oder D auf die Linie zurueck, die dort begann, wo er zuletzt geschossen hat (Task 182)
  function correct() {
    const s = bot.state;
    if (tune.flow !== false || s.vy === 0) return STILL; // auf dem Dach wuerden die Tasten laufen
    const cos = Math.cos(bot.heading), sin = Math.sin(bot.heading);
    const off = bot.from ? (s.z - bot.from.z) * cos - (s.x - bot.from.x) * sin : 0; // m, > 0: rechts der Linie
    const right = Math.abs(off) > (bot.trial.counter ?? COUNTER_MAX / 2) ? -Math.sign(off) : 0;
    return { forward: 1, right, yaw: Math.atan2(-cos, -sin) };
  }
  const onGoalRoof = () => { const g = nextGoal(); return g && !g.through && flat(g) < APPROACH && Math.abs(bot.state.y - g.y) < 3; };
  const over = () => { const g = nextGoal(); return g && !g.through && flat(g) < APPROACH && bot.state.y > g.y; }; // ueber dem Ziel: fallen lassen
  const fresh = () => ({
    heading: goals.length ? (rnd() - 0.5) * 1.2 : rnd() * Math.PI * 2, aimUp: 0.5 + rnd() * 0.5, fall: 0.1 + rnd() * 0.4,
    hold: 0.4 + rnd() * 0.6, drift: rnd() * 0.3, firstYaw: (rnd() - 0.5) * 2 * Math.PI, firstFall: 0.1 + rnd() * 3, climb: rnd() * 2, letGo: rnd() * 12,
    ...direct(),
    ...counter(),
  });
  // Nur auf Strecken: sonst bleibt die Zufallsfolge der freien Ziele unveraendert
  const direct = (before) => race && bot.tries - since > DIRECT_AFTER ? { direct: before === undefined || rnd() < 0.15 ? rnd() < 0.5 : before } : {};
  // Gegenlenken (Task 182), nur ohne Ausrichten (sonst bleibt die Zufallsfolge unveraendert): ab so vielen Metern neben
  // seiner Linie drueckt er A oder D
  const counter = (before) => tune.flow !== false ? {} : { counter: before === undefined ? rnd() * COUNTER_MAX
    : Math.max(0, Math.min(COUNTER_MAX, before + (rnd() - 0.5) * 3)) };
  function mutate(p) {
    if (rnd() < 0.15) return fresh(); // ab und zu etwas ganz Neues probieren
    return {
      ...direct(p.direct),
      ...counter(p.counter),
      heading: goals.length ? Math.max(-1, Math.min(1, p.heading + (rnd() - 0.5) * 0.4)) : p.heading + (rnd() - 0.5) * 0.6,
      aimUp: clamp('aimUp', p.aimUp * (0.8 + rnd() * 0.4)),
      fall: clamp('fall', p.fall + (rnd() - 0.5) * 0.15),
      hold: clamp('hold', p.hold + (rnd() - 0.5) * 0.3),
      drift: clamp('drift', p.drift + (rnd() - 0.5) * 0.1),
      firstYaw: clamp('firstYaw', p.firstYaw + (rnd() - 0.5) * 0.8),
      firstFall: clamp('firstFall', p.firstFall + (rnd() - 0.5) * 0.6),
      climb: clamp('climb', (p.climb ?? 0) + (rnd() - 0.5) * 0.4),
      letGo: clamp('letGo', (p.letGo ?? 12) + (rnd() - 0.5) * 2),
    };
  }

  // Neuer offener Abschnitt: was fuer die frueheren gut war, zaehlt hier nicht als Bestes. from: Vorlage fuer den laufenden Versuch
  function advance(from) {
    known = legs.at(-1) ?? null;
    since = bot.tries;
    bot.best = null; bot.bestScore = known?.score ?? 0; bot.stale = 0;
    open = mutate(from);
  }

  // Offenen Abschnitt festhalten (nicht, wenn inzwischen ein anderer Bot einen anderen Weg festgehalten hat)
  function lock(entry) {
    if (section !== locked.length || legs.length !== locked.length || legs.at(-1) !== locked.at(-1)) return;
    legs.push({ trial: bot.trial, drifts: drifts.slice(legFrom), ...entry });
    locked = legs.slice();
    advance(bot.trial);
    pool?.changed?.();
  }

  // Abschnitt zu Ende (Ziel oder Zwischenstand): weiter mit dem naechsten festgehaltenen, sonst mit dem offenen
  function next() {
    if (locked[section]) delete locked[section].loaded; // nachgeflogen: gilt
    section++;
    legFrom = drifts.length;
    bot.trial = trialOf(section);
  }

  const trialOf = (i) => (i === variant?.at ? variant.trial : locked[i]?.trial ?? open);

  // Zufallswert des naechsten Loslassens: aus dem festgehaltenen Abschnitt, sonst neu
  function noiseNow() {
    if (!race) return replay[drifts.length] ?? rnd();
    const i = drifts.length - legFrom;
    const kept = section === variant?.at ? variant.drifts : section === guess?.at ? guess.drifts : locked[section]?.drifts;
    return kept?.[i] ?? rnd();
  }

  // Abwandlung eines frueheren Abschnitts: dieselben Einstellungen und ab irgendeinem Schwung neue Zufallswerte, oder
  // andere Einstellungen mit den Zufallswerten others
  const changed = ({ trial, drifts: kept }, others) =>
    rnd() < 0.5 ? { trial, drifts: kept.slice(0, Math.floor(rnd() * kept.length)) } : { trial: mutate(trial), drifts: others };

  // Ganze Strecke festgehalten und nachgeflogen: Soll dieser Versuch einen Abschnitt abwandeln? Nur Abschnitte von Ziel zu
  // Ziel, Zwischenstaende haengen an der genauen Zahl der Schwuenge. Entweder dieselben Einstellungen und ab irgendeinem
  // Schwung neue Zufallswerte, oder andere Einstellungen
  function vary() {
    const done = race && locked.at(-1)?.score >= race.stops.length * GOAL_POINTS;
    if (!done || bot.tries === 1 || locked.some((l) => l.loaded) || locked.at(-1).time === undefined || rnd() >= improveShare) return null;
    const free = locked.map((l, i) => i).filter((i) => locked[i].mark === undefined && (i === 0 || locked[i - 1].mark === undefined));
    if (!free.length) return null;
    const at = free[Math.floor(rnd() * free.length)];
    return { at, ...changed(locked[at], []) };
  }

  // Abgewandelter Versuch am letzten Ziel: war er schneller und gilt der Weg noch, den er abgewandelt hat, ersetzt er ihn
  function improve() {
    const same = legs.length === locked.length && locked.every((l, i) => legs[i] === l);
    if (!same || race.time >= locked.at(-1).time || flown.some((l) => l.drifts.length > MAX_LEG_DRIFTS)) return;
    locked.forEach((l, i) => { if (flown[i]) legs[i] = flown[i]; });
    pool?.changed?.();
  }

  // Gerade ein Ziel der Strecke erreicht; war es neu, wird der Weg dorthin festgehalten
  function passed(k) {
    const done = locked[section];
    if (!done) lock({ score: k * GOAL_POINTS, time: race.time }); // auch den letzten: die naechste Sitzung fliegt die ganze Strecke (Task 100)
    else if (!variant || section < variant.at) done.time = race.time;
    else {
      flown[section] = { trial: bot.trial, drifts: drifts.slice(legFrom), score: done.score, time: race.time };
      if (race.done) improve();
    }
    next();
  }

  // Beim Loslassen: Zwischenstand eines festgehaltenen Wegs erreicht, oder auf langem Abschnitt weit genug fuer einen neuen
  function mark() {
    const done = locked[section];
    if (done) {
      if (done.mark === undefined || drifts.length - legFrom !== done.drifts.length) return;
      // geladener Zwischenstand: nach so vielen Schwuengen auch wirklich so weit? Sonst nicht weiterzaehlen (spawn verwirft ihn)
      if (done.loaded) {
        const g = goals[race.target], s = bot.state;
        if (Math.hypot(g.x - s.x, g.y - s.y, g.z - s.z) > done.mark + MARK_STEP / 2) return;
      }
      next();
      return;
    }
    if (!leg || leg.passed !== race.passed || leg.from < LONG_LEG || bot.state.y < MARK_HEIGHT) return;
    const g = goals[race.target], s = bot.state;
    const d = Math.hypot(g.x - s.x, g.y - s.y, g.z - s.z);
    if (d > (locked.at(-1)?.mark ?? leg.from) - MARK_STEP) return;
    const before = locked.length;
    lock({ score: routeScore(), mark: d });
    if (locked.length > before) next();
  }

  function spawn() {
    if (bot.trial && bot.score > bot.bestScore) {
      bot.best = bot.trial; bot.bestScore = bot.score; bot.bestGoals = bot.goals; bot.stale = 0;
      me.trial = bot.best; me.score = bot.bestScore; me.drifts = drifts;
      pool?.changed?.();
    } else if (bot.trial) bot.stale++;
    bot.tries++;
    if (legs.at(-1)?.mark !== undefined && legs.at(-1) === known && bot.tries - since > DEAD_END) { // Sackgasse
      legs.pop();
      advance(known.trial);
      pool?.changed?.();
    }
    // Geladener Abschnitt fuehrte nicht ans Ziel (z. B. Physik geaendert): ihn und alle danach verwerfen (Task 100)
    if (bot.trial && locked[section]?.loaded && legs[section] === locked[section]) {
      legs.slice(section).forEach((l, i) => { old[section + i] = l; });
      legs.length = section;
      pool.changed?.();
    }
    if ((legs.at(-1) ?? null) !== known) advance(legs.at(-1)?.trial ?? bot.trial); // ein Bot ist weiter gekommen (oder zurueck)
    const other = pool && rnd() < SHARE ? pool.bests.filter((o) => o !== me && o.score > bot.bestScore).sort((a, b) => b.score - a.score)[0] : null;
    if (bot.tries === 1 && memory) bot.trial = memory.trial;
    else if (bot.stale >= STALE) { bot.trial = fresh(); bot.stale = 0; } // festgefahren: etwas ganz Neues
    else bot.trial = other ? mutate(other.trial) : bot.best ? mutate(bot.best) : fresh();
    locked = legs.slice();
    section = 0;
    open = bot.trial;
    variant = vary();
    const before = old[locked.length];
    guess = before && rnd() < FROM_OLD ? { at: locked.length, ...changed(before, before.drifts) } : null;
    if (guess) open = guess.trial;
    flown = [];
    bot.trial = trialOf(0);
    replay = bot.tries === 1 && memory ? memory.drifts : [];
    drifts = [];
    legFrom = 0;
    bot.cells.clear();
    bot.still = 0;
    bot.score = 0;
    bot.far = 0;
    bot.goals = 0;
    tracker.reset();
    race?.reset();
    leg = null;
    bot.state = null;
    bot.heading = course();
    bot.state = { ...bot.start, vx: Math.cos(bot.heading) * JUMP_SPEED, vy: JUMP_UP, vz: Math.sin(bot.heading) * JUMP_SPEED };
    bot.rope = null;
    bot.from = null;
    bot.wait = bot.trial.firstFall;
    bot.landings = 0;
    bot.first = true;
    bot.missed = 0; // s Fehlschuesse seit dem letzten Seil oder Dach
  }

  function shoot() {
    const s = bot.state;
    const goal = nextGoal();
    const up = bot.trial.aimUp + (goal && s.y < goal.y ? bot.trial.climb : 0);
    const yaw = bot.heading + (bot.first ? bot.trial.firstYaw : 0);
    let h = Math.hypot(1, up);
    let dir = { x: Math.cos(yaw) / h, y: up / h, z: Math.sin(yaw) / h };
    // Strecke, nah am Ziel und darunter: genau aufs Ziel schiessen und so am Turm hochschwingen (Task 97; sonst prallte er am
    // Chrysler Building in 100 bis 160 m Hoehe gegen die Wand, das Ziel liegt auf 282 m). Er probiert das erst,
    // wenn er an einem Abschnitt laenger haengt (trial.direct): auf der kurzen Strecke stoert es
    if (bot.trial.direct && goal && !goal.through && s.y < goal.y && flat(goal) < CLIMB_AIM) {
      const d = { x: goal.x - s.x, y: goal.y - s.y, z: goal.z - s.z };
      h = Math.hypot(d.x, d.y, d.z);
      dir = { x: d.x / h, y: d.y / h, z: d.z / h };
    }
    const eye = { x: s.x, y: s.y + EYE, z: s.z };
    const houses = near(s.x, s.z, SEARCH);
    let hit = autoPole(eye, dir, houses, poles);
    if (!hit && lookAround && (bot.missed += RETRY) > LOOK_AFTER) {
      h = Math.hypot(1, up);
      for (const a of LOOK) {
        dir = { x: Math.cos(yaw + a) / h, y: up / h, z: Math.sin(yaw + a) / h };
        if ((hit = autoPole(eye, dir, houses, poles))) break;
      }
    }
    if (!hit) { bot.wait = RETRY; return; }
    bot.missed = 0;
    const p = tune.flow === false ? pivot(hit) : align(s, pivot(hit), dir); // dieselbe Regel wie beim Spieler (Task 68)
    bot.rope = { ...p, hit, length: Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) };
    bot.from = { x: s.x, z: s.z };
    bot.held = 0;
    bot.swings++;
    if (bot.first && Math.cos(bot.trial.firstYaw) < 0) bot.backShots++;
    const g = nextGoal();
    if (g?.through && flat(g) < APPROACH) bot.ringTries = (bot.ringTries ?? 0) + 1; // Schwung zum Ring hin
    bot.first = false;
    bot.landings = 0;
  }

  function release() {
    bot.state = releaseBoost(bot.state, jump, bot.rope);
    bot.rope = null;
    bot.wait = bot.trial.fall;
    const noise = noiseNow();
    if (race || drifts.length < MAX_DRIFTS) drifts.push(noise); // Strecke: jeder Wert zaehlt zum Nachfliegen, nichts davon wird gespeichert
    bot.heading = (goals.length ? course() : bot.heading) + (noise - 0.5) * 2 * bot.trial.drift;
    if (race) mark();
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
      const rising = s.vy > 0 && s.vy <= bot.trial.letGo; // im Aufschwung, oben angekommen
      if ((bot.held > bot.trial.hold && rising && ahead > 0) || bot.held > MAX_HOLD || over()) release();
    }
    if (bot.rope) bot.rope = takeUp(bot.state, bot.rope);
    const prev = bot.state;
    bot.state = update(bot.state, steer(), dt, near(bot.state.x, bot.state.z, 10), bot.start, bot.rope, tune);
    if (bot.state.restarted) { spawn(); return; }
    if (bot.state.cut) { bot.rope = null; bot.wait = bot.trial.fall; } // Seil durchs Haus (?schweben=b)
    if (tune.seil === 'b' && bot.rope) ({ state: bot.state, rope: bot.rope } = wrapStep(near, prev, bot.state, bot.rope));
    const moving = Math.hypot(bot.state.vx, bot.state.vy, bot.state.vz) > 1;
    bot.still = moving || (bot.state.vy === 0 && !bot.rope) ? 0 : (bot.still ?? 0) + dt; // auf dem Dach regeln Landung und Laufen
    if (bot.still > STUCK) { spawn(); return; }
    bot.far = Math.max(bot.far, Math.hypot(bot.state.x - bot.start.x, bot.state.z - bot.start.z));
    if (!race) tracker.check(bot.state);
    else if (race.step(bot.state, dt)) passed(race.passed);
    bot.goals = race ? race.passed : tracker.reached.size;
    while (bot.reachedAt.length < bot.goals) bot.reachedAt.push(bot.time);
    bot.cells.add(`${Math.floor(bot.state.x / CELL)},${Math.floor(bot.state.z / CELL)}`);
    bot.score = race ? routeScore() : bot.goals * GOAL_POINTS + bot.far + bot.cells.size * NOVELTY;
    if (variant && !race.done && race.time >= locked.at(-1).time) { spawn(); return; } // kann nicht mehr schneller werden
    if (race?.done) { // Strecke geschafft: Zeit merken, naechster Versuch
      bot.arrivals++;
      bot.routeTime = Math.min(bot.routeTime ?? Infinity, race.time);
      spawn();
      return;
    }
    const walking = bot.state.vy === 0 && !bot.rope && onGoalRoof();
    bot.walked = walking ? (bot.walked ?? 0) + dt : 0;
    if (bot.walked > MAX_WALK) { spawn(); return; } // laeuft er auf dem Zieldach gegen eine Wand: Versuch zu Ende
    // Task 198: auf einem Dach mit noch gespanntem Seil loslassen wie ein Spieler, dann springt er ab (sonst beendet STUCK den Versuch vor MAX_HOLD)
    if (roofRelease && bot.state.vy === 0 && bot.rope && !walking) { bot.rope = null; bot.wait = bot.trial.fall; bot.still = 0; }
    if (bot.state.vy === 0 && !bot.rope && !walking) { // auf einem Dach gelandet: weiter in Flugrichtung abspringen
      if (++bot.landings > MAX_LANDINGS) { spawn(); return; }
      bot.missed = 0;
      if (goals.length) bot.heading = course();
      bot.state = { ...bot.state, vx: Math.cos(bot.heading) * JUMP_SPEED, vy: JUMP_UP, vz: Math.sin(bot.heading) * JUMP_SPEED };
    }
  }

  spawn();
  return { bot, step };
}

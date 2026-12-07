// Rundblick vom Empire State Building (Task 109, Ziel 2 "Unverkennbar New York"): welche Wahrzeichen liegen je Himmelsrichtung im Blick?
// Nord = -z, Ost = +x, Sued = +z, West = -x (Spielraster), vier 90-Grad-Sektoren um die Antennenspitze.
// Im Blick heisst: nicht von Bloecken verdeckt, gross genug und nicht im Dunst versunken (Task 114).
import { describe, it, expect } from 'vitest';
import { buildings, bridges, startPoint } from '../src/world/city.js';
import { FLATIRON, HUDSON_YARDS, MSG, UNO, ROCKEFELLER, DAILY_NEWS, MET_LIFE, NY_LIFE, BOA, NEW_YORKER, SPIRAL } from '../src/world/landmarks.js';
import { PARK_WATER } from '../src/world/park.js';
import { top } from '../src/player/movement.js';
import { fogRange } from '../src/world/sky.js';

// Grenzwert: ein Daumennagel am ausgestreckten Arm misst rund 1,5 Grad; auf dem Bild (60 Grad Blickfeld) ist das ein Fuenfundzwanzigstel
// der Breite. Wir verlangen die Haelfte: 0,75 Grad, damit auch ein schmaler Turm noch zaehlt.
const MIN_DEGREES = 0.75;
const eye = startPoint();
// Dunst wie im Spiel (main.js: createSky(scene, 4000)): linear von near bis far, Anteil 0 bis 1
const FOG = fogRange(4000);
// Grenze 0,67: Queensboro (59 %) ist auf dem Ostbild aus 111/113 noch als Fachwerk zu erkennen, Williamsburg (79 %), Central Park (94 %) und Brooklyn Bridge (98 %) verschwimmen zu Dunstgrau
const MAX_FOG = 0.67;
const fogShare = (d) => Math.min(1, Math.max(0, (d - FOG.near) / (FOG.far - FOG.near)));

const parts = (prefix) => buildings.filter((b) => b.id.startsWith(prefix));
const peak = (list) => list.reduce((a, b) => (top(b) > top(a) ? b : a));
// Ziel: Spitze eines Wahrzeichens und seine groesste Ausdehnung (Hoehe, bei Bruecken auch Laenge)
function tower(name, prefix) {
  const p = peak(parts(prefix));
  return { name, x: p.x, y: top(p), z: p.z, size: top(p), skip: prefix };
}
function bridge(b) {
  const t = b.towers[0] ?? { ...b.deck[Math.floor(b.deck.length / 2)], top: b.deck[1].y + 14 };
  const a = b.deck[0];
  const e = b.deck.at(-1);
  return { name: b.name, x: t.x, y: t.top, z: t.z, size: Math.max(t.top, Math.hypot(e.x - a.x, e.z - a.z) / 4), skip: null };
}
const landmarks = [
  tower('Chrysler Building', 'chrysler-'),
  tower('One World Trade Center', 'one-wtc-'),
  tower('Freiheitsstatue', 'liberty-'),
  tower('Flatiron Building', FLATIRON),
  tower('Hudson Yards', `${HUDSON_YARDS}-`),
  tower('Madison Square Garden', `${MSG}-`),
  tower('UNO-Hauptquartier', `${UNO}-`),
  tower('Rockefeller Center', `${ROCKEFELLER}-`),
  tower('Daily News Building', `${DAILY_NEWS}-`),
  tower('Metropolitan Life Tower', `${MET_LIFE}-`),
  tower('New York Life Building', `${NY_LIFE}-`),
  tower('Bank of America Tower', `${BOA}-`),
  tower('New Yorker Hotel', `${NEW_YORKER}-`),
  tower('The Spiral', `${SPIRAL}-`),
  // Central Park: Ziel ist das Reservoir am Boden, Größe = Breite des Parks (rund 800 m)
  { name: 'Central Park', x: PARK_WATER[0].x, y: 0, z: PARK_WATER[0].z, size: 800, skip: null },
  ...bridges.map(bridge),
];

// Strecke Auge -> Ziel schneidet einen Quader? (Slab-Test)
function hits(b, p) {
  let t0 = 0;
  let t1 = 1;
  const axes = [['x', b.x - b.width / 2, b.x + b.width / 2], ['y', b.base ?? 0, top(b)], ['z', b.z - b.depth / 2, b.z + b.depth / 2]];
  for (const [k, lo, hi] of axes) {
    const d = p[k] - eye[k];
    if (Math.abs(d) < 1e-9) { if (eye[k] < lo || eye[k] > hi) return false; continue; }
    let a = (lo - eye[k]) / d;
    let c = (hi - eye[k]) / d;
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a);
    t1 = Math.min(t1, c);
    if (t0 > t1) return false;
  }
  return true;
}
const isEsb = (b) => b.id.startsWith('osm34633854');
// Quader, in dem das Ziel selbst steckt (Turmspitze in ihrem eigenen Turm, Brueckenpfeiler): verdeckt nicht
const holds = (b, p) => Math.abs(p.x - b.x) <= b.width / 2 + 2 && Math.abs(p.z - b.z) <= b.depth / 2 + 2 && p.y >= (b.base ?? 0) - 2 && p.y <= top(b) + 2;
const direction = (l) => { const dx = l.x - eye.x; const dz = l.z - eye.z; return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'Ost' : 'West') : (dz > 0 ? 'Sued' : 'Nord'); };

function seen(l) {
  const degrees = (Math.atan2(l.size, Math.hypot(l.x - eye.x, l.z - eye.z)) * 180) / Math.PI;
  const blocker = buildings.find((b) => !isEsb(b) && !(l.skip && b.id.startsWith(l.skip)) && !holds(b, l) && hits(b, l));
  const distance = Math.hypot(l.x - eye.x, l.y - eye.y, l.z - eye.z);
  const fog = fogShare(distance);
  return { degrees, big: degrees >= MIN_DEGREES, blocker: blocker?.id ?? null, distance, fog, clear: fog <= MAX_FOG };
}

const byDirection = { Nord: [], Ost: [], Sued: [], West: [] };
for (const l of landmarks) {
  const s = seen(l);
  if (process.env.RUNDBLICK_LISTE) console.log(direction(l), l.name, `${Math.round(s.distance)} m`, `Dunst ${Math.round(s.fog * 100)} %`, s.big && !s.blocker ? (s.clear ? 'zaehlt' : 'im Dunst') : `nicht im Blick (${s.blocker ?? 'zu klein'})`);
  if (s.big && !s.blocker && s.clear) byDirection[direction(l)].push(l.name);
}

// Untergrenze je Richtung: die heutige Zahl mit Dunst, darf nur steigen (Task 114, siehe docs/ansicht/72-rundblick.md; Liste: RUNDBLICK_LISTE=1 npx vitest run tests/rundblick.test.js)
const MINIMUM = { Nord: 3, Ost: 3, Sued: 3, West: 4 };

describe('Rundblick vom Empire State Building', () => {
  it('insgesamt mindestens sechs Wahrzeichen im Blick', () => {
    expect(Object.values(byDirection).flat().length).toBeGreaterThanOrEqual(6);
  });

  it('keine Richtung faellt unter ihre Untergrenze', () => {
    for (const [dir, min] of Object.entries(MINIMUM)) expect(byDirection[dir].length, dir).toBeGreaterThanOrEqual(min);
  });
});

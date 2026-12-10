// Skizze „Ausweichen am Seil“ (3D, zum Drehen): vom ESB-Startpunkt abspringen, nach einer Weile Seil an das ESB (Blick zum
// Gebaeudemittelpunkt, wie scripts/esb-kreisen.mjs), dann A oder D halten. Die Fluege rechnet der echte Spielcode mit den
// Standard-Einstellungen; die Fassungen G, H, F sind hier als Umbau um update() herum nachgebaut (nicht im Spiel).
// Aufruf: node scripts/ausweichen-skizze.mjs  ->  docs/ansicht/ausweichen-skizze.html (Vorlage scripts/ausweichen-skizze.html; 7 MB, nicht im Git) (eine Datei, ohne Server)
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'error' });
const load = (p) => server.ssrLoadModule(p);
const { buildings, startPoint } = await load('/src/world/city.js');
const { createGrid } = await load('/src/world/grid.js');
const { update, standing, tuneFrom, PHYSICS_DT: DT } = await load('/src/player/movement.js');
const { findAnchor, pivot, MAX_WEB_DISTANCE } = await load('/src/player/web.js');
const { takeUp, SWING_PUSH } = await load('/src/physics/rope.js');
const { G } = await load('/src/physics/gravity.js');
const { wrapStep } = await load('/src/physics/wrap.js');

const near = createGrid(buildings);
const START = startPoint();
const TUNE = tuneFrom(() => null, { swing: SWING_PUSH, gravity: G }); // wie das Spiel ohne URL-Schalter
const EYE = 1.8;
const AFTER = 9; // s nach dem Schuss
const KEY_DELAY = 0.5; // s nach dem Schuss: „oh mist“, Taste druecken
const DIRS = { Norden: 0, Osten: 90, Süden: 180, Westen: 270 };
const SHOTS = [6, 7, 8]; // s Fall bis zum Schuss (Florian: erst einmal stark nach unten fallen)
const KEYS = { keine: 0, A: -1, D: 1 };
const VARIANTS = ['heute', 'heute-haus', 'heute-flug', 'a', 'b', 'c', 'los', 'locker', 'wand'];
// Vorschlaege A-C des Agenten: A Obergrenze fuers Seitwaerts, B einmaliger Stoss je Seil, C Schwung drehen statt schieben
const A_LIMIT = 6; // m/s seitlich, ab da schiebt A/D nicht mehr
const B_KICK = 10; // m/s Stoss zur Seite
const C_MAX = (30 * Math.PI) / 180; // rad hoechstens gedreht
const C_RATE = (60 * Math.PI) / 180; // rad/s
const EDGE_AIM = 4; // m vor der rechten Kante zielen
const SAMPLE = 6; // jeden 6. Schritt speichern (20 je s)
const FALLS = { W: true, frei: false }; // beim Fallen W gehalten oder einfach fallen

// naechste Wand: Quader, an dessen Seitenflaeche die Figur auf ihrer Hoehe naeher als max m ist
function wallNear(s, max) {
  let best = null;
  for (const b of near(s.x, s.z, 10)) {
    const lo = b.base ?? 0, hi = lo + b.height;
    if (s.y + 1.9 < lo || s.y > hi) continue;
    const dx = Math.abs(s.x - b.x) - b.width / 2, dz = Math.abs(s.z - b.z) - b.depth / 2;
    if (dx > max || dz > max) continue;
    // die Seite, vor der man steht: die mit dem groesseren Abstand (der andere ist <= 0, wenn man vor der Flaeche ist)
    const n = dx > dz ? { x: Math.sign(s.x - b.x), z: 0 } : { x: 0, z: Math.sign(s.z - b.z) };
    const d = Math.max(dx, dz);
    if (!best || d < best.d) best = { b, n, d };
  }
  return best;
}

// Liegt waagerecht in Richtung dir (Einheitsvektor x/z) bis max m ein Haus vor der Figur (auf ihrer Hoehe)?
function wallAhead(s, dir, max) {
  const y = s.y + 1;
  return near(s.x, s.z, max).some((b) => {
    const lo = b.base ?? 0;
    if (y < lo || y > lo + b.height) return false;
    let t0 = 0, t1 = max;
    for (const [o, d, mn, mx] of [[s.x, dir.x, b.x - b.width / 2, b.x + b.width / 2], [s.z, dir.z, b.z - b.depth / 2, b.z + b.depth / 2]]) {
      if (d === 0) { if (o < mn || o > mx) return false; continue; }
      let a = (mn - o) / d, c = (mx - o) / d; if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false;
    }
    return true;
  });
}

function run(variant, dirDeg, shootAt, key, fallW) {
  let s = { ...START };
  let rope = null;
  let yaw = (-dirDeg * Math.PI) / 180; // yaw 0 = Blick nach -z (Norden)
  let input = { forward: 1, right: 0, yaw };
  let jumped = null, shotT = null, runWall = null, face = null, kicked = false, turned = 0;
  const out = [];
  for (let i = 0, t = 0; t < 30; i++, t = i * DT) {
    const air = !standing(near(s.x, s.z, 10), s);
    if (air && jumped === null) { jumped = t; if (!fallW) input = { ...input, forward: 0 }; } // fallW: beim Fallen W gehalten (weiter vom Haus weg)
    if (jumped !== null && shotT === null && t - jumped >= shootAt) {
      shotT = t;
      const look = Math.atan2(START.x - s.x, -(START.z - s.z));
      const eye = { x: s.x, y: s.y + EYE, z: s.z };
      let hit = null;
      for (const u of [0.15, 0, -0.3, -0.6]) { // erst wie zur Hausmitte zielen: welche Wand liegt vor einem?
        const dir = { x: Math.sin(look) * Math.cos(u), y: Math.sin(u), z: -Math.cos(look) * Math.cos(u) };
        hit = findAnchor(eye, dir, near(s.x, s.z, 300), MAX_WEB_DISTANCE, [], false);
        if (hit) break;
      }
      // dann gezielt EDGE_AIM m vor die rechte Kante dieser Wand (Florian: man schiesst an eine gute Stelle nah an der Kante)
      const wall = hit && wallNear({ x: hit.x + hit.normal.x * 0.2, y: hit.y - 1, z: hit.z + hit.normal.z * 0.2 }, 0.6);
      if (wall) {
        const right = { x: Math.cos(-look), z: -Math.sin(-look) };
        let tx = -wall.n.z, tz = wall.n.x;
        if (tx * right.x + tz * right.z < 0) { tx = -tx; tz = -tz; }
        const { b } = wall, edge = tx !== 0 ? b.x + tx * b.width / 2 : b.z + tz * b.depth / 2; // Koordinate der rechten Kante
        const at = tx !== 0 ? { x: edge - tx * EDGE_AIM, y: hit.y, z: hit.z } : { x: hit.x, y: hit.y, z: edge - tz * EDGE_AIM };
        const d = Math.hypot(at.x - eye.x, at.y - eye.y, at.z - eye.z);
        const aimed = findAnchor(eye, { x: (at.x - eye.x) / d, y: (at.y - eye.y) / d, z: (at.z - eye.z) / d }, near(s.x, s.z, 300), MAX_WEB_DISTANCE, [], false);
        if (aimed) hit = aimed;
      }
      const p = hit && pivot(hit);
      if (!p) return null;
      rope = { ...p, length: Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) };
      face = wallNear({ x: hit.x + hit.normal.x * 0.2, y: hit.y - 1, z: hit.z + hit.normal.z * 0.2 }, 0.6); // Wand mit dem Anker (fuer G)
      yaw = -look;
      input = { forward: 0, right: 0, yaw };
    }
    // Blick im Spiel = Maus. heute-haus: man behaelt das Haus im Blick; heute-flug: man schaut, wohin man fliegt
    if (shotT !== null && variant === 'heute-haus') yaw = -Math.atan2(START.x - s.x, -(START.z - s.z));
    if (shotT !== null && variant === 'heute-flug' && Math.hypot(s.vx, s.vz) > 1) yaw = -Math.atan2(s.vx, -s.vz);
    const held = shotT !== null && t - shotT >= KEY_DELAY && key !== 0;
    if (shotT !== null) input = { forward: 0, right: held ? key : 0, yaw };
    if (shotT !== null && t - shotT > AFTER) break;
    if (i % SAMPLE === 0 && jumped !== null) {
      out.push([+(t - jumped).toFixed(2), +s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2), held ? 1 : 0,
        ...(rope ? [+rope.x.toFixed(2), +rope.y.toFixed(2), +rope.z.toFixed(2)] : [])]);
    }
    if (runWall) { // F: an der Wand entlang laufen, bis sie zu Ende ist
      s = { ...s, x: s.x + s.vx * DT, z: s.z + s.vz * DT, y: s.y + s.vy * DT, vy: Math.max(-4, s.vy - 0.3 * G * DT) };
      const w = wallNear(s, 1.2);
      if (!w || w.n.x !== runWall.x || w.n.z !== runWall.z) runWall = null; // Wand zu Ende: frei weiter
      continue;
    }
    const prev = s;
    if (rope) rope = takeUp(s, rope);
    if (variant === 'locker' && rope && held) rope = { ...rope, length: Math.hypot(s.x - rope.x, s.y - rope.y, s.z - rope.z) + 2 };
    let shift = variant === 'wand' ? { ...input, right: 0 } : input; // F: kein Verschieben, D heisst „an der Wand nach rechts“
    const right = { x: Math.cos(yaw) * key, z: -Math.sin(yaw) * key }; // rechts (D) bzw. links (A) vom Blick
    if (variant === 'a' && held && s.vx * right.x + s.vz * right.z >= A_LIMIT) shift = { ...input, right: 0 };
    if (variant === 'b') {
      shift = { ...input, right: 0 };
      if (held && !kicked) { s = { ...s, vx: s.vx + right.x * B_KICK, vz: s.vz + right.z * B_KICK }; kicked = true; }
    }
    if (variant === 'c') {
      shift = { ...input, right: 0 };
      if (held && turned < C_MAX) {
        const a = Math.min(C_RATE * DT, C_MAX - turned) * key; turned += Math.abs(a);
        s = { ...s, vx: s.vx * Math.cos(a) - s.vz * Math.sin(a), vz: s.vx * Math.sin(a) + s.vz * Math.cos(a) };
      }
    }
    s = update(s, shift, DT, near(s.x, s.z, 10), START, rope, TUNE);
    if (s.restarted) break;
    if (s.cut) rope = null;
    if (rope && TUNE.seil === 'b') {
      const before = rope;
      ({ state: s, rope } = wrapStep(near, prev, s, rope));
      if (variant === 'los' && held && rope !== before) rope = null; // G: Seil an der Kante, also vorbei: los
    }
    // G: vorbei an der Kante = waagerecht zur Wand mit dem Anker hin ist kein Haus mehr: los
    if (variant === 'los' && held && rope && face && !wallAhead(s, { x: -face.n.x, z: -face.n.z }, 200)) rope = null;
    if (variant === 'wand' && held && !standing(near(s.x, s.z, 10), s)) {
      const w = wallNear(s, 1.0);
      if (w) {
        const sp = Math.max(12, Math.hypot(s.vx, s.vy, s.vz));
        // rechts/links von der Flugrichtung (beim Schwingen schaut man dorthin, wohin man fliegt)
        const fl = Math.hypot(s.vx, s.vz) || 1, side = { x: (-s.vz / fl) * key, z: (s.vx / fl) * key };
        let tx = -w.n.z, tz = w.n.x; // entlang der Wand
        if (tx * side.x + tz * side.z < 0) { tx = -tx; tz = -tz; }
        s = { ...s, vx: tx * sp, vz: tz * sp, vy: 0 };
        runWall = w.n;
        rope = null;
      }
    }
  }
  return out;
}

const runs = {};
let count = 0;
for (const [fn, fw] of Object.entries(FALLS)) for (const [dn, dd] of Object.entries(DIRS)) for (const shot of SHOTS) for (const [kn, kv] of Object.entries(KEYS)) for (const v of VARIANTS) {
  const r = run(v, dd, shot, kv, fw);
  if (r) { runs[`${fn}|${dn}|${shot}|${kn}|${v}`] = r; count++; }
}
await server.close();

// Quader des ESB und der Nachbarn bis 120 m um den Startpunkt, fuer die Zeichnung
const boxes = buildings
  .filter((b) => Math.abs(b.x - START.x) < 120 && Math.abs(b.z - START.z) < 120 && (b.base ?? 0) + b.height > 60)
  .map((b) => [b.id.startsWith('osm34633854') ? 1 : 0, +b.x.toFixed(2), +b.z.toFixed(2), b.width, b.depth, b.base ?? 0, +b.height.toFixed(2)]);

const page = readFileSync('scripts/ausweichen-skizze.html', 'utf8')
  .replace('/*DATA*/', () => `const START = ${JSON.stringify({ x: START.x, y: START.y, z: START.z })};\nconst BOXES = ${JSON.stringify(boxes)};\nconst RUNS = ${JSON.stringify(runs)};\nconst KEY_DELAY = ${KEY_DELAY};`);
writeFileSync('docs/ansicht/ausweichen-skizze.html', page);
console.log(`docs/ansicht/ausweichen-skizze.html: ${count} Fluege, ${boxes.length} Quader`);

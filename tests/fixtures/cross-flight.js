// Fester Testflug ueber eine Strasse (Task 68, weitere Strassen Task 81): W gehalten, Faden automatisch (schiessen im Fallen, loslassen im
// Steigen hinter dem Anker), Blick immer in die Wunschrichtung. Physik und Reihenfolge wie src/main.js.
import { update, PHYSICS_DT as DT } from '../../src/player/movement.js';
import { findAnchor, pivot, MAX_WEB_DISTANCE } from '../../src/player/web.js';
import { releaseBoost, takeUp, align, turn, SWING_PUSH, RELEASE_BOOST } from '../../src/physics/rope.js';
import { wrapStep } from '../../src/physics/wrap.js';

export const AVENUE_X = 80; // m, Mitte der 5th Avenue; Fahrt nach Norden (-z)
// start.dir: Anfangsrichtung wie look (rad von Norden), ohne Angabe Norden
const EYE = 1.8;

// plan(s, t) -> { look: Blickrichtung als Winkel von Norden (rad, positiv = nach Osten), side: -1 | 0 | 1 }
// Ergebnis: Liste der Lagen { x, y, z, vx, vz, t }, endet bei Absturz oder wenn done(s) wahr ist
export function fly({ near, poles }, { start, plan, done, up = 0.8, release = 0.5, speed = 20, kreuzung, kurve, wand, ecke, schweben, bounce, seil, seconds = 40 }) {
  const dir0 = start.dir ?? 0;
  let s = { x: start.x, y: start.y, z: start.z, vx: speed * Math.sin(dir0), vy: 0, vz: -speed * Math.cos(dir0) };
  let rope = null;
  let wait = 0;
  const track = [];
  for (let t = 0; t < seconds; t += DT) {
    const { look, side } = plan(s, t);
    const yaw = -look; // yaw 0 = Blick nach -z, positiv = nach links
    wait -= DT;
    if (!rope && wait <= 0 && s.vy < 0) {
      const dir = { x: Math.sin(look) * Math.cos(up), y: Math.sin(up), z: -Math.cos(look) * Math.cos(up) };
      const eye = { x: s.x, y: s.y + EYE, z: s.z };
      let hit = null;
      for (const u of [up, 0.5, 0.3, 1.1]) { // kein Treffer: wie ein Spieler etwas hoeher oder tiefer zielen
        dir.y = Math.sin(u); dir.x = Math.sin(look) * Math.cos(u); dir.z = -Math.cos(look) * Math.cos(u);
        hit = findAnchor(eye, dir, near(s.x, s.z, 200), MAX_WEB_DISTANCE, poles, true);
        if (hit && hit.y > eye.y) break;
      }
      let p = hit && pivot(hit);
      if (p && kreuzung !== 'a') p = align(s, p, dir);
      rope = p ? { ...p, length: Math.hypot(p.x - s.x, p.y - s.y, p.z - s.z) } : null;
      wait = 0.2;
    }
    if (rope) rope = takeUp(s, rope);
    if (kreuzung !== 'a') ({ state: s, rope } = turn(s, rope, side, DT, kurve !== 'a'));
    if (rope) {
      const ahead = (s.x - rope.x) * s.vx + (s.z - rope.z) * s.vz; // > 0: am Anker vorbei
      const flat = Math.hypot(s.x - rope.x, s.z - rope.z);
      // loslassen hinter dem Anker im Steigen, am Umkehrpunkt oder sobald der Bogen zurueckschwingt
      const back = s.vx * Math.sin(look) - s.vz * Math.cos(look) < 2;
      if ((ahead > 0 && (Math.atan2(flat, rope.y - s.y) > release || s.vy < 0.5 && s.y > rope.y - 0.7 * rope.length)) || (back && s.vy >= 0)) {
        s = releaseBoost(s, RELEASE_BOOST, rope);
        rope = null;
        wait = 0.2;
      }
    }
    const prev = s;
    s = update(s, { forward: 1, right: side, yaw }, DT, near(s.x, s.z, 10), start, rope, { swing: SWING_PUSH, wand, ecke, schweben, bounce });
    if (s.restarted) break;
    if (s.cut) rope = null;
    if (seil === 'b' && rope) ({ state: s, rope } = wrapStep(near, prev, s, rope));
    track.push({ x: s.x, y: s.y, z: s.z, vx: s.vx, vy: s.vy, vz: s.vz, t, r: rope && { x: rope.x, y: rope.y, z: rope.z, length: rope.length } });
    if (done(s)) break;
  }
  return track;
}

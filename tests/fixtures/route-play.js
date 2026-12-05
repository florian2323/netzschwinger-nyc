// Spielt eine aufgezeichnete Spielereingabe mit der Physik und in der Reihenfolge von src/main.js ab. Genutzt vom Test
// tests/race-route.test.js und von der Messung scripts/bench.mjs. Eingaben: siehe Kopf des Tests.
import { update, jump, reelIn, PHYSICS_DT } from '../../src/player/movement.js';
import { pivot } from '../../src/player/web.js';
import { reelPress, takeUp, align, releaseBoost, REEL_STEP, SWING_PUSH, RELEASE_BOOST } from '../../src/physics/rope.js';

export const MACRO = 48; // Physikschritte je Eingabe (0,4 s)
export const EYE = 1.8; // m
const REEL_TIME = 0.2; // s, wie in main.js

// Eine Eingabe abspielen; world: { near, start, anchor(eye, dir, player) }; state: { player, rope, reelLeft }; onStep(player) nach jedem Physikschritt
export function play(world, state, action, target, onStep) {
  const { near, start, anchor } = world;
  let { player, rope, reelLeft } = state;
  const bearing = Math.atan2(target.z - player.z, target.x - player.x);
  const key = action.replace('w', '');
  let jumpWanted = false;
  if (key[0] === 's') {
    const [turn, up] = key.slice(1).split(',').map((v) => (Number(v) * Math.PI) / 180);
    const dir = { x: Math.cos(bearing + turn) * Math.cos(up), y: Math.sin(up), z: Math.sin(bearing + turn) * Math.cos(up) };
    const eye = { x: player.x, y: player.y + EYE, z: player.z };
    const hit = anchor(eye, dir, player);
    const p = hit && align(player, pivot(hit), dir);
    rope = hit ? { ...p, length: Math.hypot(p.x - player.x, p.y - player.y, p.z - player.z) } : null;
    reelLeft = 1;
  } else if (key === 'r' && rope) {
    player = releaseBoost(player, RELEASE_BOOST, rope);
    rope = null;
    reelLeft = 1;
  } else if (key === 'e') {
    if (rope) reelLeft *= reelPress(rope.length * reelLeft);
    else jumpWanted = true;
  }
  const input = { forward: action.endsWith('w') ? 1 : 0, right: 0, yaw: Math.atan2(-Math.cos(bearing), -Math.sin(bearing)) };
  for (let i = 0; i < MACRO; i++) {
    if (rope && reelLeft < 1) {
      const f = Math.max(reelLeft, REEL_STEP ** (PHYSICS_DT / REEL_TIME));
      ({ state: player, rope } = reelIn(near(player.x, player.z, 10), player, rope, f));
      reelLeft /= f;
    }
    if (jumpWanted) { player = jump(player, near(player.x, player.z, 10)); jumpWanted = false; }
    if (rope) rope = takeUp(player, rope);
    player = update(player, input, PHYSICS_DT, near(player.x, player.z, 10), start, rope, { swing: SWING_PUSH });
    if (player.restarted) { rope = null; reelLeft = 1; }
    onStep?.(player);
    if (player.restarted) break;
  }
  return { player, rope, reelLeft };
}

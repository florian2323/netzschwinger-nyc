// Seil um Hauskanten (Task 91): reine Funktion, kennt keine Szene.
// Ein Seil ist { x, y, z, length }: Drehpunkt und Laenge bis zur Figur. Legt es sich um eine senkrechte Hauskante, ist die
// Kante der neue Drehpunkt mit der Restlaenge: { x, y, z, length, parent (Seil davor), span (Stueck parent -> Knick),
// side (Drehsinn des Knicks von oben) }. update() in movement.js schwingt damit wie mit jedem Seil.
// Der Knick sitzt dort, wo die gerade Strecke die Kante beruehrt hat: Der Weg bleibt gleich lang, der Drehpunkt springt
// nicht, es entsteht keine Energie. Er rutscht danach nicht mehr an der Kante. Dachkanten fehlen noch.
export const KNOT_GAP = 0.1; // m, so weit sitzt der Knick vor der Kante
const SHRINK = 0.05; // m: ein Streifen an der Wand zaehlt nicht als „durchs Haus“
const SLACK = 0.5; // m: so weit darf die Kante schon vor dem letzten Schritt hinter dem Seil gelegen haben (Knick sitzt vor der Wand)
const MIN_REST = 0.5; // m Seil muessen nach dem Knick uebrig bleiben
const MAX_NEW = 4; // so viele Knicke hoechstens in einem Schritt

const topOf = (b) => (b.base ?? 0) + b.height;
const houseOf = (b) => b.id.replace(/-\d+$/, ''); // Teile eines Gebaeudes heissen <gebaeude>-<n>
const cross = (ax, az, bx, bz) => ax * bz - az * bx;

// Laeuft die Strecke p -> q durch den Quader?
export function crosses(p, q, b) {
  // erst billig: liegt der Quader abseits der Strecke? (spart beim langen Seil den groessten Teil der Zeit)
  const w = b.width / 2, d2 = b.depth / 2;
  if ((p.x < b.x - w && q.x < b.x - w) || (p.x > b.x + w && q.x > b.x + w)
    || (p.z < b.z - d2 && q.z < b.z - d2) || (p.z > b.z + d2 && q.z > b.z + d2)) return false;
  let t0 = 0;
  let t1 = 1;
  for (let k = 0; k < 3; k++) {
    const o = k === 0 ? p.x : k === 1 ? p.y : p.z;
    const d = (k === 0 ? q.x : k === 1 ? q.y : q.z) - o;
    const lo = (k === 0 ? b.x - b.width / 2 : k === 1 ? b.base ?? 0 : b.z - b.depth / 2) + SHRINK;
    const hi = (k === 0 ? b.x + b.width / 2 : k === 1 ? topOf(b) : b.z + b.depth / 2) - SHRINK;
    if (d === 0) {
      if (o <= lo || o >= hi) return false;
      continue;
    }
    const a = (lo - o) / d;
    const c = (hi - o) / d;
    t0 = Math.max(t0, Math.min(a, c));
    t1 = Math.min(t1, Math.max(a, c));
    if (t0 >= t1) return false;
  }
  return true;
}

// Aeussere Ecken eines Hauses von oben (konvexe Huelle): Treppenstufen innen oder auf einer Linie fallen weg
function outerCorners(boxes) {
  const points = [];
  for (const b of boxes) {
    for (const x of [b.x - b.width / 2 - KNOT_GAP, b.x + b.width / 2 + KNOT_GAP]) {
      for (const z of [b.z - b.depth / 2 - KNOT_GAP, b.z + b.depth / 2 + KNOT_GAP]) points.push({ x, z });
    }
  }
  points.sort((a, b) => a.x - b.x || a.z - b.z);
  const half = (list) => {
    const hull = [];
    for (const p of list) {
      while (hull.length > 1) {
        const [a, b] = hull.slice(-2);
        if (cross(b.x - a.x, b.z - a.z, p.x - a.x, p.z - a.z) > 1e-6) break;
        hull.pop();
      }
      hull.push(p);
    }
    return hull.slice(0, -1);
  };
  return [...half(points), ...half([...points].reverse())];
}

// Kante, an die sich das Seil zuerst legt, wenn die Figur von prev nach next schwingt; null, wenn keine
function edge(corners, rope, prev, next) {
  const ax = prev.x - rope.x, az = prev.z - rope.z;
  const bx = next.x - rope.x, bz = next.z - rope.z;
  const side = Math.sign(cross(ax, az, bx, bz));
  const before = Math.hypot(ax, az);
  const after = Math.hypot(bx, bz);
  if (side === 0 || before === 0) return null;
  let best = null;
  let bestAngle = Infinity;
  for (const c of corners) {
    const cx = c.x - rope.x, cz = c.z - rope.z;
    const along = (cx * bx + cz * bz) / (after * after);
    if (along <= 0 || along >= 1) continue; // nicht zwischen Drehpunkt und Figur
    if ((cross(bx, bz, cx, cz) * side) >= 0) continue; // das Seil ist noch nicht ueber die Ecke hinweg
    if ((cross(ax, az, cx, cz) * side) / before < -SLACK) continue; // lag schon vorher auf der anderen Seite
    const angle = Math.atan2(cross(ax, az, cx, cz) * side, ax * cx + az * cz);
    if (angle < bestAngle) { best = c; bestAngle = angle; }
  }
  return best && { ...best, side };
}

// Ist die Figur wieder auf der Geraden durch Drehpunkt davor und Knick zurueck?
function straightened(rope, next) {
  const kx = rope.x - rope.parent.x, kz = rope.z - rope.parent.z;
  const qx = next.x - rope.x, qz = next.z - rope.z;
  return cross(kx, kz, qx, qz) * rope.side < 0 && kx * qx + kz * qz > 0;
}

// near(x, z, radius) = Nachbarsuche (src/world/grid.js); prev/next = Figur vor und nach dem Schritt.
// Ergebnis: das Seil fuer den naechsten Schritt (dasselbe Objekt, wenn sich nichts aendert).
export function wrap(near, prev, next, rope) {
  while (rope.parent && straightened(rope, next)) {
    rope = { ...rope.parent, length: rope.length + rope.span };
  }
  for (let n = 0; n < MAX_NEW; n++) {
    const reach = Math.max(Math.abs(next.x - rope.x), Math.abs(next.z - rope.z)) / 2 + 1;
    const boxes = near((rope.x + next.x) / 2, (rope.z + next.z) / 2, reach);
    const hit = boxes.find((b) => crosses(rope, next, b));
    if (!hit) break;
    // Lief das Seil schon vorher durch ein Haus (z. B. ueber eine Dachkante), legt sich nichts um eine Kante
    if (n === 0 && boxes.some((b) => crosses(rope, prev, b))) break;
    const low = Math.min(rope.y, next.y), high = Math.max(rope.y, next.y);
    const house = houseOf(hit);
    const corner = edge(outerCorners(boxes.filter((b) => houseOf(b) === house && topOf(b) > low && (b.base ?? 0) < high)), rope, prev, next);
    if (!corner) break;
    const first = Math.hypot(corner.x - rope.x, corner.z - rope.z);
    const second = Math.hypot(next.x - corner.x, next.z - corner.z);
    const y = rope.y + ((next.y - rope.y) * first) / (first + second);
    const span = Math.hypot(first, y - rope.y);
    if (rope.length - span < MIN_REST) break;
    rope = { x: corner.x, y, z: corner.z, length: rope.length - span, parent: rope, span, side: corner.side };
  }
  return rope;
}

// Ein Schritt im Spiel und bei den Bots (?seil=b, Task 92), nach update(): state ist das Ergebnis, prev die Figur davor.
// Entsteht oder loest sich ein Knick, zieht ropeAt mit: sonst hielte update() ihn fuer ein neues Seil und vergaesse das
// Bremsmass wallStop (Schwung-Zug nach Hauskontakt).
export function wrapStep(near, prev, state, rope) {
  const wrapped = wrap(near, prev, state, rope);
  if (wrapped === rope) return { state, rope };
  return { state: { ...state, ropeAt: { x: wrapped.x, y: wrapped.y, z: wrapped.z } }, rope: wrapped };
}

// Punkte, ueber die der Faden von der Figur aus gezeichnet wird: die Knicke, zuletzt der Treffer
export function ropePath(rope) {
  const points = [];
  let r = rope;
  for (; r.parent; r = r.parent) points.push(r);
  points.push(r.hit ?? r);
  return points;
}

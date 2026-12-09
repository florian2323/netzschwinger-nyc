// Laufen, Fallen, Schwingen, Kollision und Neustart als reine Funktion. Kennt die Szene nicht, nur die Gebaeudedaten.
// Zustand: { x, y, z, vx, vy, vz } mit y = Hoehe der Fuesse.
// Eingabe: { forward, right } je -1..1, yaw = Blickrichtung (rad, 0 = Blick nach -z).
// rope: { x, y, z, length } solange ein Faden haengt, sonst null.
// tune: { swing, gravity, bounce } zum Abstimmen: Schwung-Zug in m/s^2 (src/physics/rope.js, 0 = aus), Schwerkraft in m/s^2
// bounce: 'a' = erste Abprallregel (?abprall=a), 'b' = die aus Task 67 (?abprall=b),
// 'd' = fester kleiner Stoss ohne Winkelregeln (?abprall=d, Task 90);
// wand: 'b' = Polster ohne Extraschub (?wand=b); ecke: 'b' = an knapp gestreiften Hausecken seitlich vorbei (?ecke=b);
// schweben: 'b' = ein Seil durch ein Haus loest sich, wenn man an ihm fast steht (?schweben=b); dann traegt das Ergebnis
// cut: true (der Aufrufer loest den Faden).
// kissen: 'b' = allein die Form des Polsters entscheidet (?kissen=b, Task 153), siehe KISSEN_FRONTAL.
// kissen: 'c' = wie b, Polster als Achteck, Luecken bis KISSEN_GAP gefuellt (tune.gap in m)
// Beim Neustart traegt das Ergebnis restarted: true (dann muss der Faden geloest werden).
import { step as gravityStep } from '../physics/gravity.js';
import { constrain, reel, swingPush } from '../physics/rope.js';

export const WALK_SPEED = 10; // m/s (Florian: 6 war zu langsam)
export const AIR_SHIFT = 12; // m/s (Florian: 6 zu schwach): in der Luft verschiebt WASD die Figur, solange die Taste gedrueckt ist, ohne Schwung zu erzeugen
// ?luft=b (Task 189): am Seil und schneller als ROPE_SHIFT_SPEED wirkt das Verschieben nur zu diesem Anteil (0,1). Sonst schiebt es
// den Pendelbogen seitlich weg und aus dem Fallen am Haus wird ein Kreisen um das Haus (docs/ansicht/189-kreisen.md)
export const ROPE_SHIFT_SHARE = 0.1;
export const ROPE_SHIFT_SPEED = 10; // m/s waagerecht
// (Florian: einer Kante ausweichen wie beim Schaukeln; als Schub war es erst zu traege, dann sollte es nur eine Korrektur sein)
export const RADIUS = 0.3; // m, Abstand der Figur zu Waenden
export const HEAD = 1.9; // m, Koerperhoehe: das Auge (1,8 m, src/main.js) liegt darunter, so bleibt die Kamera draussen
const EPSILON = 0.01; // m, Toleranz beim Stehen auf einem Dach
export const EDGE_JUMP_UP = 6; // m/s: wer ueber eine Dachkante laeuft, springt ab (Florian: langsames Hinueberlaufen sah komisch aus)
export const EDGE_JUMP_SPEED = 12; // m/s waagerecht beim Absprung, schneller als Laufen: gibt Schwung fuer den ersten Faden
const EDGE_DROP = 1; // m: erst bei so viel Tiefe dahinter ist es eine Kante, kleine Stufen geht man einfach hinunter
export const PUSH_OFF = 2; // m/s, Notfall: beruehrt man in der Luft doch eine Wand, loest man sich so schnell von ihr
const PUSH_ANGLE = Math.tan((15 * Math.PI) / 180); // der Abstoss dreht die Flugrichtung hoechstens so weit von der Wand weg
// 15 statt 25 Grad: schraege Fassaden sind Treppen, abgestossen wird von der Stufe, dazu kommen bis 14 Grad Schraege (Task 80)
export const PUSH_STAND = 0.5; // m/s: so loest man sich, wenn entlang der Wand nichts uebrig ist (frontal, Hauskante; Task 80)
const PUSH_ANGLE_67 = Math.tan((25 * Math.PI) / 180); // ?abprall=b
const PUSH_ALONG_MIN = 0.5; // m/s: darunter steht man entlang der Wand praktisch, dann zaehlt keine Richtung
export const CUSHION = 6; // m, so weit vor einer Wand beginnt das Polster
const WALL_STOP = 0.25; // Anteil des Tempos, den Haeuser an einem Seil wegbremsen duerfen, bevor der Schwung-Zug fuer dieses Seil endet
const WALL_STOP_MIN_SPEED = 5; // m/s: langsamer zaehlt das Bremsen wie bei diesem Tempo (sonst zaehlte jede Beruehrung im Stand voll)
const KEEP_FULL = 0.7; // Anteil entlang der Wand am Tempo (etwa 45 Grad), ab dem das Polster das Tempo ganz erhaelt
const KEEP_FROM = 0.2; // darunter (fast frontal, ab etwa 78 Grad) bremst es nur
const STEER = 25; // 1/s, wie kraeftig das Polster direkt an der Wand umlenkt (nach aussen hin weniger)
// Nie schweben (?schweben=b, Task 88): Laeuft das Seil durch ein Haus, zieht es einen an die Wand und man haengt dort fest.
// STALL_SPEED ist die Grenze, ab der das Testflug-Paket (Task 85) „Schweben“ zaehlt (dort laenger als 1 s; die Lage misst
// 0,5 bis 1 m/s). STALL_TIME ist halb so lang: geloest wird vorher, aber nicht beim kurzen Stillstand im Umkehrpunkt.
export const STALL_SPEED = 2; // m/s
export const STALL_TIME = 0.5; // s so langsam, dann loest sich das Seil
// ?kissen=b (Florian, Task 153): frontal gibt es keine Hilfe, streifend kostet es nichts, ohne jeden Abstoss.
// Winkel zwischen Anflug und Wandnormale: bis KISSEN_FRONTAL wirkt kein Polster, an der Wand bleibt man stehen; ab
// KISSEN_FULL wird mit vollem Tempo umgelenkt; dazwischen faellt nur der Anteil zur Wand hin weg, ab KISSEN_RISE
// ansteigend bis zum vollen Tempo. Dazu das Achteck fuer knapp gestreifte Ecken (cornerPass).
const sinDeg = (deg) => Math.sin((deg * Math.PI) / 180);
const KISSEN_FRONTAL = sinDeg(20.5); // 20 Grad zaehlt noch als frontal
const KISSEN_RISE = sinDeg(45);
const KISSEN_FULL = sinDeg(69.5);
const KISSEN_STOP = Math.tan((20.5 * Math.PI) / 180);
const KISSEN_HEAD_ON = sinDeg(5); // ?kissen=c: bis 5 Grad zur Wandnormalen gibt es keine Richtung zum Umlenken
const kissenKeep = (sin) => (sin <= KISSEN_FRONTAL ? -1 : Math.max(0, Math.min(1, (sin - KISSEN_RISE) / (KISSEN_FULL - KISSEN_RISE))));
export const PHYSICS_DT = 1 / 120; // s, feste Schrittweite: gleiches Ergebnis bei jeder Bildrate

export const top = (b) => (b.base ?? 0) + b.height;
const buildingKey = (b) => b.id.replace(/-\d+$/, ''); // Teile eines Gebaeudes heissen <gebaeude>-<n>
const over = (b, x, z) => Math.abs(x - b.x) <= b.width / 2 + RADIUS && Math.abs(z - b.z) <= b.depth / 2 + RADIUS;

// Hoechstes Dach unter (x, z), das nicht ueber den Fuessen liegt; sonst der Boden (0).
export function supportHeight(buildings, x, z, feetY) {
  let best = 0;
  for (const b of buildings) {
    if (over(b, x, z) && top(b) <= feetY + EPSILON && top(b) > best) best = top(b);
  }
  return best;
}

// Steckt die Figur an (x, z) mit den Fuessen auf feetY in einem Gebaeude? Geprueft wird der ganze Koerper bis zum Kopf,
// sonst rutscht der Kopf unter Vorspruengen und Stufen hindurch ins Gebaeude.
export function blocked(buildings, x, z, feetY) {
  return buildings.some((b) => over(b, x, z) && feetY < top(b) - EPSILON && feetY + HEAD > (b.base ?? 0) + EPSILON);
}

// ?kissen=c (Florian, Variante B): Die Haeuser bleiben Quader, nur das Polster hat eine eigene Form, ohne Rundung und ohne
// Zacken. Es wird ueber je zwei Quader gespannt, die hoechstens KISSEN_GAP auseinanderliegen (konvexe Huelle, wie ein
// gespanntes Tuch): Luecken schliessen sich, Stufen werden zu flachen Rampen. Breitere Luecken bleiben offen (Florian: nur
// dort soll man hineinfliegen koennen). An freien Ecken ist das Polster schraeg abgeschnitten, an rechtwinkligen bis
// KISSEN_CORNER vor die Hausecke, an flachen Knicken kaum. Ersetzt cornerPass und stepPass.
// KISSEN_CORNER: so weit reicht das Polster vor einer freien rechtwinkligen Hausecke (Florian: an Kreuzungen deutlich
// mehr abschneiden, aber die Ecke darf nicht herausragen; 6,3 m = der runde Bogen von heute)
export const KISSEN_CORNER = 3; // m
// Staerke bei ?kissen=c: ueberall voll, nur auf dem aeussersten KISSEN_EDGE ansteigend (Florian: aussen zu schwach, an
// Ecken haengen bleiben). Wer schraeg hineinfliegt, fliegt so mit Abstand parallel zur Wand weiter.
export const KISSEN_EDGE = 1; // m
export const KISSEN_GAP = 5; // m (Florian)
const atLevel = (b, y) => y < top(b) - EPSILON && y + HEAD > (b.base ?? 0) + EPSILON;
const inBox = (b, x, z) => Math.abs(x - b.x) < b.width / 2 && Math.abs(z - b.z) < b.depth / 2;
const corners4 = (b) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([kx, kz]) => [b.x + (kx * b.width) / 2, b.z + (kz * b.depth) / 2]);
const rectGap = (a, b) => Math.hypot(Math.max(0, Math.abs(a.x - b.x) - (a.width + b.width) / 2), Math.max(0, Math.abs(a.z - b.z) - (a.depth + b.depth) / 2));
function hull(pts) { // konvexe Huelle (monotone Kette)
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const h = [];
    for (const q of list) {
      while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 1e-9) h.pop();
      h.push(q);
    }
    h.pop();
    return h;
  };
  return [...half(p), ...half([...p].reverse())];
}
// Kanten eines konvexen Vielecks (Halbebenen: Abstand = n.p - c) und seine Ecken mit Winkelhalbierender nach aussen
function shapeOf(pts, level) {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const edges = pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    let nx = (q[1] - p[1]) / len;
    let nz = -(q[0] - p[0]) / len;
    if (nx * (cx - p[0]) + nz * (cz - p[1]) > 0) { nx = -nx; nz = -nz; }
    return { nx, nz, c: nx * p[0] + nz * p[1] };
  });
  const free = (x, z) => !level.some((o) => inBox(o, x, z));
  const e = 0.2;
  const corners = [];
  pts.forEach((v, i) => {
    const n1 = edges[(i + pts.length - 1) % pts.length];
    const n2 = edges[i];
    const dot = n1.nx * n2.nx + n1.nz * n2.nz;
    if (dot > 0.98) return; // fast gerade
    const bl = Math.hypot(n1.nx + n2.nx, n1.nz + n2.nz);
    const bx = (n1.nx + n2.nx) / bl;
    const bz = (n1.nz + n2.nz) / bl;
    const open = free(v[0] + bx * e, v[1] + bz * e) && free(v[0] + (n1.nx - n2.nx) * e, v[1] + (n1.nz - n2.nz) * e)
      && free(v[0] + (n2.nx - n1.nx) * e, v[1] + (n2.nz - n1.nz) * e);
    corners.push({ x: v[0], z: v[1], bx, bz, dot, open });
  });
  return { edges, corners };
}
const CORNER_NEAR = 20; // m: weiter entfernte Ecken spielen fuer ein Teil keine Rolle
// Polsterstuecke auf Hoehe y: jeder Quader und je zwei Quader mit hoechstens gap Abstand (Huelle). b = umgebendes Rechteck.
// Schraegen: Die Schraege einer freien Ecke gilt fuer jedes Teil, das ganz hinter dieser Ecke liegt (in Richtung der
// Winkelhalbierenden). Sonst schraegte jedes Teil eines gestaffelten Hauses an anderer Stelle ab, und Teile ragten ueber
// die Schraege des Nachbarn (Zacken). Ein Teil, das weiter hinausreicht, behaelt seine eigene Ecke samt 3 m Polster.
export function cushionParts(buildings, y, gap = KISSEN_GAP, corner = KISSEN_CORNER) {
  const level = buildings.filter((b) => atLevel(b, y));
  const raw = level.map((b) => ({ b, pts: corners4(b) }));
  for (let i = 0; i < level.length; i++) {
    for (let j = i + 1; j < level.length; j++) {
      const a = level[i];
      const c = level[j];
      if (rectGap(a, c) > gap) continue;
      const base = Math.max(a.base ?? 0, c.base ?? 0);
      const height = Math.min(top(a), top(c)) - base;
      if (height <= 0) continue;
      const pts = hull([...corners4(a), ...corners4(c)]);
      const xs = pts.map((p) => p[0]);
      const zs = pts.map((p) => p[1]);
      const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      raw.push({ b: { id: `huelle:${a.id}|${c.id}`, x: (x0 + x1) / 2, z: (z0 + z1) / 2, width: x1 - x0, depth: z1 - z0, height, base, fill: true }, pts });
    }
  }
  const shapes = raw.map((r) => ({ ...r, ...shapeOf(r.pts, level) }));
  const open = shapes.flatMap((s) => s.corners.filter((k) => k.open));
  return shapes.map(({ b, pts, edges }) => {
    const planes = [...edges];
    for (const w of open) {
      if (Math.abs(w.x - b.x) > b.width / 2 + CORNER_NEAR || Math.abs(w.z - b.z) > b.depth / 2 + CORNER_NEAR) continue;
      if (pts.some(([x, z]) => w.bx * (x - w.x) + w.bz * (z - w.z) > 1e-6)) continue; // Teil reicht ueber die Ecke hinaus
      const reach = corner + (CUSHION + RADIUS - corner) * Math.max(0, w.dot); // rechtwinklig: corner, flach: volles Polster
      planes.push({ nx: w.bx, nz: w.bz, c: w.bx * w.x + w.bz * w.z - CUSHION - RADIUS + reach });
    }
    return { b, planes, pts };
  });
}
// Abstand zum Polsterstueck (negativ: innen) und Richtung nach aussen
export function octDist(planes, x, z) {
  let best = { d: -Infinity, nx: 0, nz: 0 };
  for (const p of planes) {
    const d = p.nx * x + p.nz * z - p.c;
    if (d > best.d) best = { d, nx: p.nx, nz: p.nz };
  }
  return best;
}

// Einholen mit Kollision (Task 95): reel() setzt die Figur direkt auf die kuerzere Laenge. Fuehrt dieser Weg in ein Haus
// (Dachkante, Ecke), wird in diesem Schritt nicht eingeholt: sonst steckte man im Quader fest und schwebte.
const REEL_SAMPLE = 0.2; // m, Abstand der Pruefpunkte auf dem Weg
export function reelIn(buildings, state, rope, factor, g) {
  const pulled = reel(state, rope, factor, g);
  const { x, y, z } = pulled.state;
  const n = Math.ceil(Math.hypot(x - state.x, y - state.y, z - state.z) / REEL_SAMPLE);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (blocked(buildings, state.x + (x - state.x) * t, state.z + (z - state.z) * t, state.y + (y - state.y) * t)) {
      return { state, rope };
    }
  }
  return pulled;
}

// Polster vor den Waenden (Florians Idee): In der Luft wird die Bewegung auf eine Wand zu nach und nach in Bewegung
// an ihr entlang umgelenkt, das waagerechte Tempo bleibt. An Ecken zeigt die Richtung schraeg, man gleitet um sie herum.
// Ausnahme: Laeuft das Seil durch genau dieses Haus, wird nur gebremst. Sonst hielt das Seil einen an der Wand und lenkte
// das umgelenkte Tempo nach oben (Florian: Kollision mit einer Kante schiesst einen hoch; gemessen bis 61 m hoeher als ohne
// Haus). Immer nur zu bremsen kostete beim Schwingen in Haeuserreihen zu viel Tempo (Florian).
// Der Anflugwinkel (keep) wird beim Eintritt ins Polster festgehalten (s.cushionKeep) und gilt, bis man es verlaesst: neu
// je Schritt berechnet, machte jedes bisschen Umlenkung den Anflug schraeger, bis aus frontal ein voller Seitwaertsflug
// wurde (Florian, Task 54: „bleibt kurz stehen und bewegt sich dann zur Seite nach oben“; gemessen 5 -> 15 m/s quer).
// Ein Gebaeude aus vielen Quadern (schraege Fassaden sind Treppen) zaehlt als eine Wand: Richtung gemittelt ueber seine
// nahen Quader, das Polster wirkt je Gebaeude einmal. An jeder Treppenstufe einzeln traf man frontal auf und wurde
// gebremst (Florian, Task 55; gemessen 30 Grad an einer 45-Grad-Treppe: 25 -> 17 m/s).
// plain (?wand=b, Task 86): kein Extraschub. Nur der Anteil zur Wand hin wird weggenommen, entlang bleibt, was ohnehin
// entlang ging; Anflugwinkel und Seil durchs Haus spielen dann keine Rolle.
// fill >= 0 (?kissen=c): Polster als Achteck mit Lueckenfuellern bis fill m (cushionParts, octDist), siehe KISSEN_GAP.
export function cushion(buildings, s, dt, rope = null, plain = false, skip = null, shaped = false, fill = -1, corner = KISSEN_CORNER) {
  let { vx, vz } = s;
  let acted = false;
  let entryKeep = Infinity;
  let hit = 0; // Tempo auf die Wand zu (m/s), nur fuer den Ton
  const walls = new Map(); // Gebaeude -> { sx, sz (gewichtete Richtung), gap (kleinster Abstand), boxes }
  const reach = CUSHION + RADIUS + Math.max(fill, 0); // weiter weg liegt weder Polster noch Lueckenfueller in Reichweite
  const parts = fill >= 0
    ? cushionParts(buildings.filter((b) => Math.abs(s.x - b.x) <= b.width / 2 + reach && Math.abs(s.z - b.z) <= b.depth / 2 + reach), s.y, fill, corner)
    : buildings.map((b) => ({ b, planes: null }));
  for (const { b, planes } of parts) {
    if (s.y >= top(b) - EPSILON || s.y + HEAD <= (b.base ?? 0)) continue; // Koerper nicht auf Hoehe dieses Quaders
    let d;
    let dx;
    let dz;
    if (planes) {
      ({ d, nx: dx, nz: dz } = octDist(planes, s.x, s.z));
    } else {
      const cx = Math.max(b.x - b.width / 2, Math.min(s.x, b.x + b.width / 2)); // naechster Punkt des Quaders
      const cz = Math.max(b.z - b.depth / 2, Math.min(s.z, b.z + b.depth / 2));
      d = Math.hypot(s.x - cx, s.z - cz);
      dx = (s.x - cx) / d;
      dz = (s.z - cz) / d;
    }
    const gap = d - RADIUS;
    if (d <= 0 || gap >= CUSHION) continue;
    const key = buildingKey(b);
    if (skip?.has(key)) continue; // an dieser Ecke wird vorbeigeschoben (cornerPass)
    const w = (1 - Math.max(gap, 0) / CUSHION) ** 2; // nahe Quader zaehlen mehr
    const wall = walls.get(key) ?? { sx: 0, sz: 0, gap: Infinity, boxes: [] };
    wall.sx += dx * w;
    wall.sz += dz * w;
    wall.gap = Math.min(wall.gap, gap);
    wall.boxes.push(b);
    walls.set(key, wall);
  }
  for (const wall of walls.values()) {
    const len = Math.hypot(wall.sx, wall.sz);
    if (len === 0) continue;
    const nx = wall.sx / len;
    const nz = wall.sz / len;
    const { gap } = wall;
    const vn = vx * nx + vz * nz;
    if (vn >= 0) continue; // bewegt sich nicht auf die Wand zu
    // Nur wenn die Flugbahn das Gebaeude auch trifft: Wer parallel an einer Hausreihe entlangfliegt, kommt der naechsten
    // Blockecke nahe, ohne sie zu beruehren. Das Polster lenkte dort ueber die schraege Eckrichtung quer ueber die Strasse
    // (Florian, Task 43: man wechselt aus Versehen die Richtung; gemessen 8,5 m/s quer bei 3,6 m Abstand zur Wandflucht)
    if (gap > 0 && !wall.boxes.some((b) => pathHits(s.x, s.z, vx, vz, b))) continue;
    const strength = fill >= 0 ? Math.min(1, (CUSHION - gap) / KISSEN_EDGE) : 1 - Math.max(gap, 0) / CUSHION;
    const k = Math.min(1, STEER * strength * dt);
    const speed = Math.hypot(vx, vz);
    const tx = vx - vn * nx;
    const tz = vz - vn * nz;
    const t = Math.hypot(tx, tz);
    const left = vn * (1 - k); // verbleibender Anteil zur Wand hin
    const through = rope !== null && wall.boxes.some((b) => !b.fill && segmentHitsBox(s, rope, b)); // Seil laeuft durch dieses Haus: nur bremsen
    // Tempo nur bei schraegem Anflug erhalten (Haeuserreihe); je frontaler, desto mehr wird nur gebremst. Sonst blies das
    // Polster einen winzigen Rest entlang der Wand auf volles Tempo auf, und das Seil lenkte es nach oben (Florian: fast
    // senkrecht auf eine Wand, dann nach oben geflogen; gemessen bis 22 m hoeher als ohne Wand)
    // ?kissen=c: umlenken statt bremsen (Florian), volles Tempo bei jedem Winkel ausser fast frontal (KISSEN_HEAD_ON)
    const angleKeep = fill >= 0 ? (t / speed <= KISSEN_HEAD_ON ? -1 : 1) : shaped ? kissenKeep(t / speed) : Math.max(0, Math.min(1, (t / speed - KEEP_FROM) / (KEEP_FULL - KEEP_FROM)));
    entryKeep = Math.min(entryKeep, angleKeep);
    acted = true;
    hit = Math.max(hit, -vn);
    // ?kissen=c: Winkel je Schritt, nicht beim Eintritt festgehalten (Florian: frontal auf die Wandmitte ist Pech, frontal auf
    // eine Ecke lenkt die Schraege um). Man tritt an einer Ecke meist ueber die gerade Seite ein, das hielt sonst "frontal" fest.
    // Das Hochkriechen aus Task 54 kann nicht entstehen: frontal wirkt hier gar nichts, sonst volles Tempo.
    const latched = fill >= 0 ? angleKeep : s.cushionKeep ?? angleKeep;
    if (shaped && latched < 0) continue; // frontal: keine Hilfe
    const keep = plain || through ? 0 : latched;
    const full = t > 1e-6 ? Math.sqrt(Math.max(speed * speed - left * left, 0)) / t : 1;
    const f = 1 + (full - 1) * keep; // Rest geht entlang der Wand
    vx = left * nx + tx * f;
    vz = left * nz + tz * f;
  }
  return { ...s, vx, vz, cushionKeep: acted ? (s.cushionKeep ?? entryKeep) : undefined, cushionHit: acted ? hit : undefined };
}

// Eckenkorrektur (?ecke=b, Florians Idee, Task 87): Von oben ist das Polster ein Achteck. Streift die Flugbahn ein Haus nur
// knapp (Mitte der Figur hoechstens CORNER_CUT hinter der Hausflucht), wird die Figur quer zur Flugrichtung an der Ecke
// vorbeigeschoben; das Tempo bleibt unveraendert. Gemessen wird quer ueber alle nahen Quader des Gebaeudes, so zaehlt an
// Treppenfassaden die Ecke des Hauses, nicht jeder Stufe. Wer tiefer drin ist, trifft die Wand.
export const CORNER_CUT = 1.5; // m
const CORNER_AHEAD = 8; // m vor der Ecke beginnt das Schieben (etwas vor dem Polster)
const CORNER_DONE = 0.5; // m vor der Ecke ist man ganz daneben
const CORNER_SPARE = 0.02; // m Luft neben der Ecke
// Ergebnis: { x, z } verschoben und passing = Gebaeude, an denen das Polster nicht wirken soll
export function cornerPass(buildings, s, dt) {
  const passing = new Set();
  let { x, z } = s;
  const speed = Math.hypot(s.vx, s.vz);
  if (speed === 0) return { x, z, passing };
  const ux = s.vx / speed;
  const uz = s.vz / speed;
  const px = -uz; // quer zur Flugrichtung
  const pz = ux;
  const houses = new Map(); // Gebaeude -> { lo, hi (Ausdehnung quer zur Flugbahn), dist (bis zum ersten Treffer) }
  for (const b of buildings) {
    if (s.y >= top(b) - EPSILON || s.y + HEAD <= (b.base ?? 0)) continue;
    const mid = (b.x - s.x) * px + (b.z - s.z) * pz;
    const half = (b.width / 2 + RADIUS) * Math.abs(px) + (b.depth / 2 + RADIUS) * Math.abs(pz);
    const key = buildingKey(b);
    const house = houses.get(key) ?? { lo: Infinity, hi: -Infinity, dist: Infinity };
    house.lo = Math.min(house.lo, mid - half);
    house.hi = Math.max(house.hi, mid + half);
    house.dist = Math.min(house.dist, pathEntry(s.x, s.z, ux, uz, b, LOOK_AHEAD));
    houses.set(key, house);
  }
  for (const [key, { lo, hi, dist }] of houses) {
    if (dist === Infinity) continue; // die Flugbahn trifft das Haus nicht
    const side = hi < -lo ? hi + CORNER_SPARE : lo - CORNER_SPARE; // kuerzerer Weg vorbei
    if (Math.abs(side) > CORNER_CUT + RADIUS + 2 * CORNER_SPARE) continue;
    // nur wenn neben der Ecke wirklich Platz ist (kein Nachbarhaus)
    if (blocked(buildings, s.x + ux * dist + px * side, s.z + uz * dist + pz * side, s.y)) continue;
    passing.add(key);
    if (dist > CORNER_AHEAD) continue;
    const way = speed * dt;
    const share = way / Math.max(dist - CORNER_DONE, way);
    const nx = x + px * side * share;
    const nz = z + pz * side * share;
    if (!blocked(buildings, nx, nz, s.y)) { x = nx; z = nz; }
  }
  return { x, z, passing };
}

// Versetzte Hauskanten mitten im Block (?kissen=b, Task 154): Wer an einer Fassade entlangfliegt (hoechstens 20 Grad zur
// Wand) und auf die Seitenflaeche eines bis STEP_MAX vorspringenden Hauses zufliegt, wird wie an einer Ecke daran vorbei
// geschoben, bei gleichem Tempo. Mitten im Block heisst: vor der Stufe steht die zurueckgesetzte Wand. An Kreuzungen ist
// dort Strasse, es bleibt bei CORNER_CUT. Gerechnet je Quader, die Quader liegen alle achsparallel.
export const STEP_MAX = 3; // m Versatz
export function stepPass(buildings, s, dt) {
  const passing = new Set();
  const [u, w] = Math.abs(s.vx) >= Math.abs(s.vz) ? ['x', 'z'] : ['z', 'x']; // u = Flugachse, w = quer
  const speed = u === 'x' ? s.vx : s.vz;
  const slope = (w === 'x' ? s.vx : s.vz) / Math.abs(speed || 1); // Querweg je Meter Flug
  if (speed === 0 || Math.abs(slope) > KISSEN_STOP) return { x: s.x, z: s.z, passing };
  const dir = Math.sign(speed);
  const at = (along, across) => (u === 'x' ? [along, across] : [across, along]);
  let shift = 0;
  let near = Infinity;
  for (const b of buildings) {
    if (s.y >= top(b) - EPSILON || s.y + HEAD <= (b.base ?? 0)) continue;
    const halfU = (u === 'x' ? b.width : b.depth) / 2;
    const halfW = (u === 'x' ? b.depth : b.width) / 2;
    const face = b[u] - dir * halfU; // Seitenflaeche der Stufe
    const dist = dir * (face - s[u]) - RADIUS; // bis zur Beruehrung; -RADIUS = Mitte auf Hoehe der Kante
    if (dist < -RADIUS || dist > LOOK_AHEAD) continue;
    const there = s[w] + slope * Math.max(dist, 0); // Querlage beim Erreichen der Stufe
    for (const side of [1, -1]) {
      const edge = b[w] + side * halfW;
      const target = edge + side * (RADIUS + CORNER_SPARE);
      const need = side * (target - there); // so weit muss man noch zur Seite, negativ: schon daneben
      if (need > STEP_MAX + RADIUS || need < -CUSHION) continue;
      if (!blocked(buildings, ...at(face - dir * 0.6, edge - side * (STEP_MAX + 0.2)), s.y)) continue; // keine Wand davor
      if (blocked(buildings, ...at(face, target), s.y)) continue; // kein Platz daneben
      passing.add(buildingKey(b)); // das Polster der Stufe haelt still, auch wenn man knapp daneben fliegt
      if (need > 0 && dist >= 0 && dist <= CORNER_AHEAD && dist < near) { near = dist; shift = side * need; }
      break;
    }
  }
  const out = { x: s.x, z: s.z, passing };
  if (shift !== 0) {
    const way = Math.abs(speed) * dt;
    const moved = { x: s.x, z: s.z };
    moved[w] += shift * (way / Math.max(near - CORNER_DONE, way));
    if (!blocked(buildings, moved.x, moved.z, s.y)) { out.x = moved.x; out.z = moved.z; }
  }
  return out;
}

// Weg in m, bis der Strahl ab (x, z) in Richtung (ux, uz, Laenge 1) den um RADIUS vergroesserten Grundriss trifft,
// hoechstens max; sonst Infinity
function pathEntry(x, z, ux, uz, b, max) {
  let t0 = 0;
  let t1 = max;
  for (const [p, v, lo, hi] of [[x, ux, b.x - b.width / 2 - RADIUS, b.x + b.width / 2 + RADIUS], [z, uz, b.z - b.depth / 2 - RADIUS, b.z + b.depth / 2 + RADIUS]]) {
    if (v === 0) { if (p < lo || p > hi) return Infinity; continue; }
    const a = (lo - p) / v;
    const c = (hi - p) / v;
    t0 = Math.max(t0, Math.min(a, c));
    t1 = Math.min(t1, Math.max(a, c));
    if (t0 > t1) return Infinity;
  }
  return t0;
}

// Trifft der Strahl ab (x, z) in Richtung (vx, vz) den um RADIUS vergroesserten Grundriss innerhalb von LOOK_AHEAD?
// (lang genug fuer flache Anfluege: bei 30 Grad liegt die Wand in 6 m Abstand 12 m voraus)
const LOOK_AHEAD = 30; // m
function pathHits(x, z, vx, vz, b) {
  const speed = Math.hypot(vx, vz);
  return speed > 0 && pathEntry(x, z, vx / speed, vz / speed, b, LOOK_AHEAD) !== Infinity;
}

// Schneidet die Strecke p -> q das Innere des Quaders (etwas verkleinert, Streifen an der Kante zaehlt nicht)?
function segmentHitsBox(p, q, b) {
  const m = 0.05;
  const lo = [b.x - b.width / 2 + m, (b.base ?? 0) + m, b.z - b.depth / 2 + m];
  const hi = [b.x + b.width / 2 - m, top(b) - m, b.z + b.depth / 2 - m];
  const o = [p.x, p.y, p.z];
  const d = [q.x - p.x, q.y - p.y, q.z - p.z];
  let t0 = 0;
  let t1 = 1;
  for (let k = 0; k < 3; k++) {
    if (d[k] === 0) {
      if (o[k] <= lo[k] || o[k] >= hi[k]) return false;
      continue;
    }
    const a = (lo[k] - o[k]) / d[k];
    const c = (hi[k] - o[k]) / d[k];
    t0 = Math.max(t0, Math.min(a, c));
    t1 = Math.min(t1, Math.max(a, c));
    if (t0 >= t1) return false;
  }
  return true;
}

// Steht die Figur auf einem Dach (nicht in der Luft)?
export const standing = (buildings, s) => s.vy === 0 && Math.abs(s.y - supportHeight(buildings, s.x, s.z, s.y)) <= EPSILON;

// Sprung mit der Leertaste auf dem Dach (Florian); das Lauftempo nimmt man mit. In der Luft: nichts.
export const JUMP_UP = 7; // m/s, etwa 2,5 m hoch
export function jump(state, buildings) {
  return standing(buildings, state) ? { ...state, vy: JUMP_UP } : state;
}

export function update(state, input, dt, buildings, start, rope = null, tune = {}) {
  const { swing = 0, gravity, bounce } = tune;
  const shaped = tune.kissen === 'b' || tune.kissen === 'c'; // c = b mit abgeschnittenen Ecken statt cornerPass
  const fill = tune.kissen === 'c' ? tune.gap ?? KISSEN_GAP : -1;
  const grounded = standing(buildings, state);
  let { vx, vz } = state;
  // Eingabe als Richtung in der Ebene, schraeg nicht staerker als geradeaus
  const len = Math.hypot(input.forward, input.right) || 1;
  const f = input.forward / len;
  const r = input.right / len;
  const sin = Math.sin(input.yaw);
  const cos = Math.cos(input.yaw);
  const ix = -sin * f + cos * r;
  const iz = -cos * f - sin * r;
  let shiftX = 0;
  let shiftZ = 0;
  if (grounded) {
    vx = ix * WALK_SPEED || 0; // auf dem Dach bestimmt die Eingabe die Geschwindigkeit (|| 0: ohne Taste +0 statt -0)
    vz = iz * WALK_SPEED || 0;
  } else {
    // in der Luft nur verschieben, die Geschwindigkeit bleibt; ?luft=b: am Seil im Schwung nur ein Zehntel (Task 189)
    const k = tune.luft === 'b' && rope && Math.hypot(vx, vz) > ROPE_SHIFT_SPEED ? ROPE_SHIFT_SHARE : 1;
    shiftX = ix * AIR_SHIFT * k * dt;
    shiftZ = iz * AIR_SHIFT * k * dt;
  }

  // Frei bewegen, dann den Faden wirken lassen
  const fallen = gravityStep({ y: state.y, vy: state.vy }, dt, gravity);
  let next = { x: state.x + vx * dt + shiftX, y: fallen.y, z: state.z + vz * dt + shiftZ, vx, vy: fallen.vy, vz };
  // Absprung: laeuft man ueber die Kante, springt man in Laufrichtung ab, statt langsam hinueberzukippen.
  // Nur ins Freie: vor der Wand eines hoeheren Nachbarn fehlt auch ein Dach unter dem naechsten Schritt, dort warf der
  // Absprung einen senkrecht nach oben (Florian: Kollision mit einer Kante schiesst einen hoch)
  if (grounded && (vx !== 0 || vz !== 0) && supportHeight(buildings, next.x, next.z, state.y) < state.y - EDGE_DROP
    && !blocked(buildings, next.x, next.z, state.y)) {
    const k = EDGE_JUMP_SPEED / Math.hypot(vx, vz);
    next = { ...next, y: state.y, vx: vx * k, vy: EDGE_JUMP_UP, vz: vz * k };
  }
  if (rope) next = constrain(next, rope);
  // Schwung-Zug in m/s^2, 0 = aus. Nicht mehr, wenn ein Hauskontakt einen an diesem Seil weitgehend abgebremst hat: sonst
  // pumpte er die winzige Restbewegung nach dem Stopp auf und hob einen seitlich hoch (Florian, Task 54: „bleibt kurz stehen
  // und bewegt sich dann unlogisch zur Seite nach oben“; gemessen 17 bis 18 m in 5 s aus dem Stand)
  // gilt je Seil: neuer Einhaengepunkt, neues Spiel (das Seil-Objekt selbst wird beim Nachgreifen jeden Schritt neu erzeugt)
  const sameRope = rope && state.ropeAt && state.ropeAt.x === rope.x && state.ropeAt.y === rope.y && state.ropeAt.z === rope.z;
  const wallStop = sameRope && state.wallStop;
  if (rope && swing > 0 && !wallStop) next = swingPush(next, rope, dt, swing, undefined, gravity);
  const hBefore = Math.hypot(next.vx, next.vz);
  if (!grounded) {
    let passing = new Set();
    if (tune.ecke === 'b' || tune.kissen === 'b') {
      const corner = cornerPass(buildings, next, dt);
      next = { ...next, x: corner.x, z: corner.z };
      passing = corner.passing;
    }
    if (tune.kissen === 'b') {
      const step = stepPass(buildings, next, dt);
      next = { ...next, x: step.x, z: step.z };
      for (const key of step.passing) passing.add(key);
    }
    next = cushion(buildings, { ...next, cushionKeep: state.cushionKeep }, dt, rope, tune.wand === 'b' && !shaped, passing, shaped, fill, tune.schraege ?? KISSEN_CORNER);
  }

  // Decke: beim Aufsteigen stoesst der Kopf an die Unterseite eines Gebaeudeteils
  if (next.y > state.y && blocked(buildings, state.x, state.z, next.y) && !blocked(buildings, state.x, state.z, state.y)) {
    next = { ...next, y: state.y, vy: 0 };
  }

  // Waende: je Achse einzeln pruefen, so gleitet man an einer Wand entlang, statt haengen zu bleiben.
  // In der Luft loest man sich leicht von ihr, statt zu kleben (das Polster oben verhindert die meisten Beruehrungen)
  // Abgestossen wird gegen die versuchte Bewegung: nach dem Tempo gerichtet, drehte der zweite Schritt (WASD drueckt weiter in
  // die Wand) den Abstoss wieder hinein, und das Polster machte daraus Tempo (gemessen 12 -> 16 m/s). Bei wenig Tempo entlang
  // der Wand warf der feste Abstoss einen quer weg (gemessen 44 Grad), deshalb ist er an dieses Tempo gebunden (Task 67).
  // An Hauskanten und schraegen Fassaden reichte das nicht (Task 80), daher PUSH_ANGLE und PUSH_STAND
  const away = (v, moved, along) => {
    if (grounded || shaped) return 0;
    if (bounce === 'a') return -Math.sign(v) * PUSH_OFF;
    if (bounce === 'd') return -Math.sign(moved) * PUSH_STAND; // immer gleich, egal wie schnell man entlang der Wand ist
    const old = bounce === 'b'; // Regel aus Task 67: im Stand 2 m/s, sonst bis 25 Grad
    const speed = Math.abs(along) < PUSH_ALONG_MIN ? (old ? PUSH_OFF : PUSH_STAND)
      : Math.min(PUSH_OFF, Math.abs(along) * (old ? PUSH_ANGLE_67 : PUSH_ANGLE));
    return -Math.sign(moved) * speed;
  };
  // ?kissen=b: wer frontal aufschlaegt, verliert auch das Tempo entlang der Wand, sonst kaeme eine neue Richtung heraus
  const stopTan = tune.kissen === 'c' ? Math.tan(Math.asin(KISSEN_HEAD_ON)) : KISSEN_STOP;
  const dead = (into, along) => shaped && !grounded && Math.abs(along) <= Math.abs(into) * stopTan;
  if (blocked(buildings, next.x, state.z, state.y)) {
    next = dead(next.vx, next.vz) ? { ...next, x: state.x, z: state.z, vx: 0, vz: 0 } : { ...next, x: state.x, vx: away(next.vx, next.x - state.x, next.vz) };
  }
  if (blocked(buildings, next.x, next.z, state.y)) {
    next = dead(next.vz, next.vx) ? { ...next, x: state.x, z: state.z, vx: 0, vz: 0 } : { ...next, z: state.z, vz: away(next.vz, next.z - state.z, next.vx) };
  }
  // Abbremsen durch Haeuser am Seil aufsummieren (Anteil des Tempos); ohne Seil vergessen
  const braked = rope ? (sameRope ? state.braked ?? 0 : 0) + Math.max(0, hBefore - Math.hypot(next.vx, next.vz)) / Math.max(hBefore, WALL_STOP_MIN_SPEED) : 0;
  next = { ...next, turning: state.turning, braked, wallStop: rope ? wallStop || braked > WALL_STOP : false, ropeAt: rope ? { x: rope.x, y: rope.y, z: rope.z } : null };

  if (tune.schweben === 'b' && rope && !grounded) {
    const stalled = Math.hypot(next.vx, next.vy, next.vz) < STALL_SPEED && buildings.some((b) => segmentHitsBox(next, rope, b));
    const stall = stalled ? (state.stall ?? 0) + dt : 0;
    next = { ...next, stall, cut: stall >= STALL_TIME };
  }

  const support = supportHeight(buildings, next.x, next.z, state.y);
  if (next.y <= support) {
    if (support <= 0) return { ...start, restarted: true }; // auf der Strasse angekommen: Neustart
    // Landung aus der Luft stoppt den Schwung; wer auf dem Dach laeuft, behaelt sein Lauftempo (fuer den Sprung)
    return { x: next.x, y: support, z: next.z, vx: grounded ? vx : 0, vy: 0, vz: grounded ? vz : 0 };
  }
  return next;
}

// Einstellungen des Spiels aus den URL-Schaltern (get(name) liefert den Wert oder null). Standard seit Task 93 (Florian):
// ohne Ausrichten und Abbiegen (?kreuzung=b schaltet es ein, ?kurve=b dazu das Weiterdrehen), Seil um Hauskanten (?seil=a aus),
// Kissen c (?kissen=a das alte Polster).
export function tuneFrom(get, { swing, gravity }) {
  return {
    swing, gravity, bounce: get('abprall'), flow: get('kreuzung') === 'b', carry: get('kurve') === 'b',
    wand: get('wand'), ecke: get('ecke'), schweben: get('schweben'), seil: get('seil') === 'a' ? undefined : 'b',
    kissen: get('kissen') === 'a' ? undefined : get('kissen') ?? 'c', luft: get('luft'),
  };
}

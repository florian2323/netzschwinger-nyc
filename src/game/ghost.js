// Geist der Bestzeit (Task 65): Der Flugweg eines Zeitrennens wird 10-mal je Sekunde Rennzeit mitgeschrieben; bei neuer
// Bestzeit wird er je Strecke gespeichert und beim naechsten Versuch nachgeflogen. Gezeichnet wird er in main.js, ohne Kollision.
export const SAMPLE = 0.1; // s Rennzeit zwischen zwei Lagen
export const MAX_SAMPLES = 6000; // 10 Minuten; laengere Laeufe bekommen keinen Geist (Speicher ist begrenzt)
const KEY = 'netzschwinger.ghost.';
const VERSION = 1;

// Weg = { time, points: [x, y, z, x, y, z, ...] }: Lage k gilt bei k * SAMPLE, die letzte bei time (Zieleinlauf)
function valid(g) {
  if (!g || g.version !== VERSION || !Number.isFinite(g.time) || g.time <= 0 || !Array.isArray(g.points)) return false;
  const n = g.points.length / 3;
  if (!Number.isInteger(n) || n < 2 || n > MAX_SAMPLES) return false;
  // so viele Lagen, wie zur Zeit passen (eine Lage Spiel fuer Rundung)
  return Math.abs(n - (Math.ceil(g.time / SAMPLE) + 1)) <= 1 && g.points.every(Number.isFinite);
}

export function loadGhost(id, storage = globalThis.localStorage) {
  try {
    const g = JSON.parse(storage?.getItem(KEY + id) ?? 'null');
    return valid(g) ? { time: g.time, points: g.points } : null;
  } catch {
    return null; // kaputte Daten oder gesperrter Speicher: kein Geist
  }
}

// Ersetzt den gespeicherten Weg; path null (zu lang) oder voller Speicher: der alte, langsamere Weg verschwindet
function storeGhost(id, path, storage) {
  try {
    if (path) storage?.setItem(KEY + id, JSON.stringify({ version: VERSION, ...path }));
    else storage?.removeItem(KEY + id);
  } catch {
    try { storage?.removeItem(KEY + id); } catch { /* gesperrt: dann gibt es auch nichts zu lesen */ }
  }
}

// Lage zur Rennzeit t samt Tempo (fuer die Haltung der Figur); null ohne Weg oder nach seinem Ende
export function ghostPose(path, t) {
  if (!path || t > path.time) return null;
  const { points, time } = path;
  const last = points.length / 3 - 1;
  const k = Math.max(0, Math.min(last - 1, Math.floor(t / SAMPLE + 1e-6)));
  const span = (k + 1 === last ? time - k * SAMPLE : SAMPLE) || SAMPLE;
  const f = Math.max(0, Math.min(1, (t - k * SAMPLE) / span));
  const a = points.slice(k * 3, k * 3 + 3), b = points.slice(k * 3 + 3, k * 3 + 6);
  const [x, y, z] = a.map((v, i) => v + (b[i] - v) * f);
  const [vx, vy, vz] = a.map((v, i) => (b[i] - v) / span);
  return { x, y, z, vx, vy, vz };
}

const cm = (v) => Math.round(v * 100) / 100;

// Begleitet ein Rennen (createRace): step nach jedem race.step aufrufen. ghost ist der Weg, gegen den man gerade fliegt.
export function createGhostRun(id, race, storage = globalThis.localStorage) {
  let points, bestBefore, prev, saved;
  const run = {
    ghost: loadGhost(id, storage),
    step(s) {
      const t = race.time;
      if (t === 0) { // noch auf dem Startplatz oder neu gestartet
        points = [cm(s.x), cm(s.y), cm(s.z)];
        bestBefore = race.best;
        prev = { t, x: s.x, y: s.y, z: s.z };
        saved = false;
        return;
      }
      if (saved || !points) return;
      // Lagen genau zu den Vielfachen von SAMPLE, zwischen den letzten beiden Physikschritten
      for (let next = (points.length / 3) * SAMPLE; next < t - 1e-6 && points.length / 3 <= MAX_SAMPLES; next = (points.length / 3) * SAMPLE) {
        const f = t > prev.t ? Math.max(0, Math.min(1, (next - prev.t) / (t - prev.t))) : 1;
        points.push(cm(prev.x + (s.x - prev.x) * f), cm(prev.y + (s.y - prev.y) * f), cm(prev.z + (s.z - prev.z) * f));
      }
      prev = { t, x: s.x, y: s.y, z: s.z };
      if (!race.done) return;
      saved = true;
      if (bestBefore !== null && t >= bestBefore) return; // keine neue Bestzeit: alter Weg bleibt
      points.push(cm(s.x), cm(s.y), cm(s.z));
      const path = points.length / 3 <= MAX_SAMPLES ? { time: t, points } : null;
      storeGhost(id, path, storage);
    },
  };
  return run;
}

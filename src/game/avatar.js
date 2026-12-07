// Avatar (Florian, Task 36): eigene Figur aus einfachen Teilen, im Browser gespeichert (localStorage). Das Spiel liefert keine
// Vorlagen bekannter Figuren mit; die Bot-Designs sind fertige Avatare. Alle Werte werden beim Laden geprueft: Kaputtes oder
// Fremdes faellt Feld fuer Feld auf den Standard zurueck, damit ein alter Spielstand das Spiel nie bricht.
export const AVATAR_VERSION = 1;
export const STORAGE_KEY = 'netzschwinger.avatar';
export const PATTERNS = ['zigzag', 'stripes', 'hex', 'plain'];
export const MAX_DRAWING_CHARS = 200000; // Data-URL einer Zeichnung (PNG, bis 512x512): groessere gelten als keine
export const FACE_PARTS = { eyes: 6, brows: 5, nose: 4, mouth: 6, hair: 6, extra: 5 }; // Anzahl Formen je Teil (Task 37)

export const DEFAULT_AVATAR = {
  version: AVATAR_VERSION,
  face: { eyes: 0, brows: 0, nose: 0, mouth: 0, hair: 0, extra: 0 },
  colors: { skin: '#e2b48c', hair: '#3a2718', eyes: '#2f5a8a' },
  body: { height: 1, build: 1 }, // Faktoren: Groesse 0,85 bis 1,15, Statur 0,8 (schmal) bis 1,3 (kraeftig)
  suit: { base: '#1d3fa8', mark: '#d7262e', pattern: 'zigzag', ends: '#d7262e', visor: '#dff3ff' },
  drawing: { face: null, suit: null, back: null }, // back = Hinterkopf (Task 161); freie Zeichnungen (Task 73): PNG als Data-URL oder null = gewaehltes Gesicht bzw. Muster
};

const isColor = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const clamp = (v, lo, hi, d) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
const drawing = (v) => (typeof v === 'string' && v.length <= MAX_DRAWING_CHARS && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(v) ? v : null);
const part = (v, n, d) => (Number.isInteger(v) && v >= 0 && v < n ? v : d);

// Jeder Wert geprueft; unbekannte Felder fallen weg
export function normalizeAvatar(a) {
  const d = DEFAULT_AVATAR;
  const src = a && typeof a === 'object' ? a : {};
  const face = Object.fromEntries(Object.entries(FACE_PARTS).map(([k, n]) => [k, part(src.face?.[k], n, d.face[k])]));
  const colors = Object.fromEntries(Object.keys(d.colors).map((k) => [k, isColor(src.colors?.[k]) ? src.colors[k] : d.colors[k]]));
  const body = { height: clamp(src.body?.height, 0.85, 1.15, d.body.height), build: clamp(src.body?.build, 0.8, 1.3, d.body.build) };
  const suit = Object.fromEntries(Object.keys(d.suit).map((k) => [k, k === 'pattern'
    ? (PATTERNS.includes(src.suit?.pattern) ? src.suit.pattern : d.suit.pattern)
    : (isColor(src.suit?.[k]) ? src.suit[k] : d.suit[k])]));
  return { version: AVATAR_VERSION, face, colors, body, suit, drawing: { face: drawing(src.drawing?.face), suit: drawing(src.drawing?.suit), back: drawing(src.drawing?.back) } };
}

export function loadAvatar(storage = globalThis.localStorage) {
  try {
    return normalizeAvatar(JSON.parse(storage?.getItem(STORAGE_KEY) ?? 'null'));
  } catch {
    return normalizeAvatar(null); // kaputtes JSON
  }
}

export function saveAvatar(avatar, storage = globalThis.localStorage) {
  const clean = normalizeAvatar(avatar);
  try { storage?.setItem(STORAGE_KEY, JSON.stringify(clean)); } catch { /* voll oder gesperrt: gilt nur bis zum Neuladen */ }
  return clean;
}

// Sammlung gemalter Zeichnungen (Task 159): je Blatt eine Liste von Data-URLs, getrennt vom Avatar. Nur Speichern fuegt an;
// Auswaehlen und Weitermalen aendern die Sammlung nicht.
export const COLLECTION_KEY = 'netzschwinger.zeichnungen';

export function loadCollection(storage = globalThis.localStorage) {
  let src = null;
  try { src = JSON.parse(storage?.getItem(COLLECTION_KEY) ?? 'null'); } catch { /* kaputtes JSON: leer */ }
  const list = (v) => (Array.isArray(v) ? v.filter((u) => drawing(u)) : []);
  return { face: list(src?.face), suit: list(src?.suit), back: list(src?.back) };
}

// false = nicht gespeichert (Speicher voll oder gesperrt, oder keine gueltige Zeichnung); schon Vorhandenes zaehlt als gespeichert
export function addDrawing(kind, url, storage = globalThis.localStorage) {
  const all = loadCollection(storage);
  if (!all[kind] || !drawing(url) || !storage) return false;
  if (all[kind].includes(url)) return true;
  all[kind].push(url);
  try { storage.setItem(COLLECTION_KEY, JSON.stringify(all)); } catch { return false; }
  return true;
}

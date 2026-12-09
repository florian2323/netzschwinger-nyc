// Figur des Netzschwingers (eigene Figur, keine geschuetzte): Kopf mit Visier, Rumpf, Arme, Beine aus einfachen Koerpern,
// Muster als Canvas-Texturen. Acht Designs, je Bot eins (BOT_STYLES); ?figur=a..h setzt eins fuer alle.
import * as THREE from 'three';
import { normalizeAvatar } from '../game/avatar.js';
import { faceCanvas, masked, placeFaceDrawing, VISIBLE } from './face.js';

// Designs: Grundfarbe, Musterfarbe, Musterart, Farbe von Haenden/Fuessen, Visier, Erkennungsfarbe
const STYLES = {
  a: { base: '#1d3fa8', mark: '#d7262e', pattern: 'zigzag', ends: '#d7262e', visor: 0xdff3ff, tag: '#3d6bff' }, // Blau mit rotem Zickzack (Florian: blau-rot statt orange)
  b: { base: '#c8202a', mark: '#f4f4f4', pattern: 'stripes', ends: '#1d3fa8', visor: 0xbfe6ff, tag: '#ff3b3b' }, // Rot mit weissen Schraegstreifen, blaue Enden
  c: { base: '#15181d', mark: '#22d3c5', pattern: 'hex', ends: '#22d3c5', visor: 0x22d3c5, tag: '#22d3c5' }, // Schwarz mit leuchtenden Waben
  d: { base: '#1f8a3a', mark: '#ffd23f', pattern: 'zigzag', ends: '#ffd23f', visor: 0xfff2b0, tag: '#3ce07a' }, // Gruen mit goldenem Zickzack
  e: { base: '#f07a1a', mark: '#1d1d1d', pattern: 'hex', ends: '#1d1d1d', visor: 0xffe0c0, tag: '#ff8a1f' }, // Orange mit schwarzen Waben
  f: { base: '#6a2bb8', mark: '#ff7ad9', pattern: 'stripes', ends: '#ff7ad9', visor: 0xffc8f0, tag: '#ff7ad9' }, // Lila mit pinken Streifen
  g: { base: '#f2f2f2', mark: '#1d3fa8', pattern: 'hex', ends: '#1d3fa8', visor: 0x6fa8ff, tag: '#ffffff' }, // Weiss mit blauen Waben
  h: { base: '#ffd23f', mark: '#15181d', pattern: 'stripes', ends: '#15181d', visor: 0x15181d, tag: '#ffd23f' }, // Gelb mit schwarzen Streifen
};
export const BOT_STYLES = Object.keys(STYLES); // Bot i traegt BOT_STYLES[i % 8]
// Bot-Design als fertiger Avatar (Task 36): gleicher Anzug, Standard-Gesicht und -Koerper
export function botAvatar(key) {
  const st = STYLES[key] ?? STYLES.a;
  const visor = `#${st.visor.toString(16).padStart(6, '0')}`;
  return normalizeAvatar({ suit: { base: st.base, mark: st.mark, pattern: st.pattern, ends: st.ends, visor } });
}
export const styleMark = (key) => (STYLES[key] ?? STYLES.a).tag; // Erkennungsfarbe (kraeftig, je Design anders): Faden und Zeile auf der Tafel

export function figureStyleFromUrl() {
  const key = new URLSearchParams(globalThis.location?.search ?? '').get('figur');
  return STYLES[key] ? key : 'a';
}

function patternTexture({ base, mark, pattern }) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = mark;
  g.lineWidth = 7;
  if (pattern === 'zigzag') {
    for (let y = 16; y < 128; y += 42) {
      g.beginPath();
      for (let x = 0; x <= 128; x += 16) g.lineTo(x, y + ((x / 16) % 2 ? 12 : 0));
      g.stroke();
    }
  } else if (pattern === 'stripes') {
    for (let k = -128; k < 256; k += 44) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 128, 128); g.stroke(); }
  } else if (pattern === 'hex') {
    g.lineWidth = 3;
    const r = 14;
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 6; col++) {
        const cx = col * r * 1.75 + (row % 2) * r * 0.87, cy = row * r * 1.5;
        g.beginPath();
        for (let i = 0; i <= 6; i++) g.lineTo(cx + r * Math.cos((i * Math.PI) / 3 + Math.PI / 6), cy + r * Math.sin((i * Math.PI) / 3 + Math.PI / 6));
        g.stroke();
      }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Zeichnung (Data-URL) als Textur: das Bild laedt asynchron, bis dahin bleibt die Textur leer und `fallback` gilt
function drawingTexture(url, skin, base) { // skin: Gesichtsblatt; sonst Anzugblatt, freie Stellen in `base` (sonst waeren sie schwarz)
  const t = new THREE.Texture();
  t.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  img.onload = () => {
    if (skin) { const c = document.createElement('canvas'); c.width = 512; c.height = 256; placeFaceDrawing(c.getContext('2d'), img, skin); t.image = c; } else {
      const c = document.createElement('canvas'); c.width = img.naturalWidth || 256; c.height = img.naturalHeight || 256;
      const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); t.image = c;
    }
    t.needsUpdate = true;
  };
  img.src = url;
  return t;
}

// Hinterkopf-Blatt (Task 161): Schale knapp ueber der hinteren Kopfhaelfte, so hoch wie das Gesichtsblatt (VISIBLE, darunter
// deckt der Rumpf). Von hinten gesehen ist links im Blatt links und oben oben. Ungemalte Stellen lassen den Kopf darunter sehen.
export const backHeadGeometry = () => new THREE.SphereGeometry(0.152, 32, 24, Math.PI, Math.PI, 0, Math.PI * VISIBLE);
function backTexture(url, shell) {
  const t = new THREE.Texture();
  t.colorSpace = THREE.SRGBColorSpace;
  const img = new Image();
  img.onload = () => { t.image = img; t.needsUpdate = true; shell.visible = true; };
  img.src = url;
  return t;
}

// Sportlicher Rumpf (Task 183): Drehkoerper von der Hueft- bis zur Halsbasis, unten schmal, an der Brust breit, mit weichem
// Uebergang zu Schulter und Hals; etwas flacher als breit. Blatt wie vorher: u laeuft um den Rumpf (0,25 = vorn, +z), v von unten nach oben.
export const SHOULDER_Y = 1.4; // Schulterhoehe: hier setzen die Arme an
export const HIP_Y = 0.92; // Hueftgelenk: hier setzen die Beine an
const TORSO = [[0.0, 0.8], [0.1, 0.82], [0.14, 0.9], [0.15, 1.0], [0.155, 1.1], [0.19, 1.2], [0.24, 1.3], [0.26, 1.37], [0.23, 1.43], [0.14, 1.47], [0.07, 1.5], [0.0, 1.52]];
export function torsoGeometry() {
  const geo = new THREE.LatheGeometry(TORSO.map(([r, y]) => new THREE.Vector2(r, y)), 28, -Math.PI / 2, Math.PI * 2);
  geo.scale(1, 1, 0.72);
  return geo;
}

// Arme und Beine mit Gelenk (Task 163): Oberteil dreht an Schulter/Huefte, Unterteil haengt am Ellbogen/Knie, Hand/Fuss am Unterteil.
// Die Gruppe des Unterteils ist userData.joint. Das Muster laeuft wie auf einem Stueck: Oberteil obere, Unterteil untere Haelfte.
export const ARM_PART = 0.34; // m je Ober- und Unterarm
export const LEG_PART = 0.4; // m je Ober- und Unterschenkel
function segment(radius, len, half, material) {
  const geo = new THREE.CapsuleGeometry(radius, len, 3, 8).translate(0, -len / 2, 0);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) + half) / 2);
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  return m;
}
export function createLimbs(group, suit, ends) {
  const limb = (x, y, len, radius, end) => {
    const top = new THREE.Group();
    top.position.set(x, y, 0);
    const joint = new THREE.Group();
    joint.position.y = -len;
    top.add(segment(radius, len, 1, suit), joint);
    joint.add(segment(radius * 0.85, len, 0, suit), end);
    top.userData = { joint, end };
    group.add(top);
    return top;
  };
  const arm = (side) => {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), ends);
    hand.position.set(0, -ARM_PART, 0);
    return limb(side * 0.3, 1.42, ARM_PART, 0.072, hand);
  };
  const leg = (side) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.24), ends);
    foot.position.set(0, -LEG_PART, 0.05);
    return limb(side * 0.1, 0.86, LEG_PART, 0.078, foot);
  };
  return { armR: arm(-1), armL: arm(1), legR: leg(-1), legL: leg(1) };
}

// Gruppe mit Fusspunkt im Ursprung, Blick nach +z, etwa 1,8 m gross. Haengt sie am Seil, zeigt der rechte Arm zum Faden.
// input: Bot-Design ('a' bis 'h') oder Avatar (avatar.js); Groesse und Statur skalieren die ganze Figur.
export function createFigure(input = 'a') {
  const avatar = typeof input === 'string' ? botAvatar(input) : normalizeAvatar(input);
  const st = avatar.suit;
  const suit = new THREE.MeshStandardMaterial({ map: avatar.drawing.suit ? drawingTexture(avatar.drawing.suit, null, st.base) : patternTexture(st), roughness: 0.55 });
  const ends = new THREE.MeshStandardMaterial({ color: st.ends, roughness: 0.5 });
  const visor = new THREE.MeshStandardMaterial({ color: st.visor, emissive: st.visor, emissiveIntensity: 0.6, metalness: 0.3, roughness: 0.2 });
  const g = new THREE.Group();
  const head = []; // Kopfteile: bleiben rund, wenn die Statur den Koerper verbreitert
  const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };

  part(torsoGeometry(), suit, 0, 0, 0); // Rumpf: Schultern, Brust, schmale Hueften (Task 183)
  if (masked(avatar) && !avatar.drawing.face) { // Maske: Kopf im Anzug mit Visier (Bots, Standard)
    head.push(part(new THREE.SphereGeometry(0.15, 16, 12), suit, 0, 1.62, 0)); // Kopf
    head.push(part(new THREE.BoxGeometry(0.22, 0.07, 0.06), visor, 0, 1.64, 0.13)); // Visier
  } else { // Gesicht als Zeichnung auf dem Kopf (face.js)
    const map = avatar.drawing.face ? drawingTexture(avatar.drawing.face, avatar.colors.skin) : new THREE.CanvasTexture(faceCanvas(avatar));
    map.colorSpace = THREE.SRGBColorSpace;
    head.push(part(new THREE.SphereGeometry(0.15, 32, 24), new THREE.MeshStandardMaterial({ map, roughness: 0.7 }), 0, 1.62, 0));
  }
  if (avatar.drawing.back) {
    const material = new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.02, roughness: 0.7 });
    const shell = part(backHeadGeometry(), material, 0, 1.62, 0);
    shell.name = 'back';
    shell.visible = false; // bis das Bild geladen ist
    material.map = backTexture(avatar.drawing.back, shell);
    head.push(shell);
  }
  g.userData = createLimbs(g, suit, ends);
  // Groesse und Statur strecken den Koerper; der Kopf bleibt rund (nur mit der Groesse skaliert, Task 38)
  const { height, build } = avatar.body;
  g.scale.set(build, height, build);
  for (const m of head) { m.scale.set(height / build, 1, height / build); m.position.z *= height / build; }
  return g;
}

const tmp = new THREE.Vector3();
const bendQ = new THREE.Quaternion();
const DOWN = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);
const RIGHT = new THREE.Vector3(1, 0, 0);
const STRIDE = 3.2; // m je Doppelschritt
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// Winkel um x: positiv schwingt ein Glied nach hinten. Knie darum nur >= 0, Ellbogen nur <= 0.
function set(limb, x, joint, z = 0) {
  limb.rotation.set(x, 0, z);
  limb.userData.joint.rotation.set(joint, 0, 0);
}

// Stellt die Figur auf state (Fuesse), dreht sie in Flugrichtung; ropeHit { x, y, z } oder null
export function poseFigure(fig, state, ropeHit) {
  // Schritttakt aus dem zurueckgelegten Weg (Spruenge durch Versetzen zaehlen nicht)
  const moved = Math.hypot(state.x - fig.position.x, state.z - fig.position.z);
  fig.userData.phase = (fig.userData.phase ?? 1) + (moved < 3 ? (moved * 2 * Math.PI) / STRIDE : 0);
  fig.position.set(state.x, state.y, state.z);
  const h = Math.hypot(state.vx, state.vz);
  if (h > 0.5) fig.rotation.y = Math.atan2(state.vx, state.vz);
  const { armR, armL, legR, legL, phase } = fig.userData;
  const vy = state.vy || 0; // der Geist kennt kein Tempo
  if (ropeHit) {
    // Seilarm zeigt zum Faden, beim Hochschwingen zieht er (Ellbogen beugt, die Hand bleibt auf der Seillinie)
    const pull = 0.25 + clamp(vy / 25, 0, 0.9);
    tmp.set(ropeHit.x - state.x, ropeHit.y - state.y - 1.42, ropeHit.z - state.z).normalize();
    tmp.applyAxisAngle(UP, -fig.rotation.y);
    armR.quaternion.setFromUnitVectors(DOWN, tmp).multiply(bendQ.setFromAxisAngle(RIGHT, pull / 2));
    armR.userData.joint.rotation.set(-pull, 0, 0);
    set(armL, 0.5, -0.5, 0.5);
    // Beine pendeln: im Fallen schleppen sie nach, im Steigen schwingen sie vor
    const swing = clamp(-vy / 25, -0.9, 0.9);
    const knee = 0.25 + Math.max(0, swing) * 1.3;
    set(legR, swing + 0.2, knee + 0.3);
    set(legL, swing - 0.2, knee);
  } else if (state.vy !== 0) {
    // freier Flug: Arme leicht nach hinten, Beine angewinkelt
    set(armR, 0.8, -0.35, -0.55);
    set(armL, 0.8, -0.35, 0.55);
    set(legR, 0.5, 1.1);
    set(legL, -0.35, 0.6);
  } else if (h > 0.5) {
    // Laufen: Arme und Beine im Wechsel, das vorschwingende Bein beugt das Knie
    const s = Math.sin(phase), c = Math.cos(phase);
    set(legR, -0.7 * s, 0.15 + 1.1 * Math.max(0, c));
    set(legL, 0.7 * s, 0.15 + 1.1 * Math.max(0, -c));
    set(armR, 0.7 * s, -0.7 - 0.3 * Math.max(0, -s), -0.12);
    set(armL, -0.7 * s, -0.7 - 0.3 * Math.max(0, s), 0.12);
  } else {
    set(armR, 0, -0.15, -0.12);
    set(armL, 0, -0.15, 0.12);
    set(legR, 0, 0);
    set(legL, 0, 0);
  }
}

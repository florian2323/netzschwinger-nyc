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

  part(new THREE.CapsuleGeometry(0.2, 0.45, 4, 10), suit, 0, 1.15, 0); // Rumpf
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
  const limb = (len) => new THREE.CapsuleGeometry(0.07, len, 4, 8).translate(0, -len / 2 - 0.07, 0); // haengt am oberen Ende
  const arm = (side) => {
    const a = part(limb(0.5), suit, side * 0.27, 1.42, 0);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), ends);
    hand.position.set(0, -0.68, 0);
    a.add(hand);
    return a;
  };
  const leg = (side) => {
    const l = part(limb(0.62), suit, side * 0.11, 0.86, 0);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.24), ends);
    foot.position.set(0, -0.8, 0.05);
    l.add(foot);
    return l;
  };
  g.userData = { armR: arm(-1), armL: arm(1), legR: leg(-1), legL: leg(1) };
  // Groesse und Statur strecken den Koerper; der Kopf bleibt rund (nur mit der Groesse skaliert, Task 38)
  const { height, build } = avatar.body;
  g.scale.set(build, height, build);
  for (const m of head) { m.scale.set(height / build, 1, height / build); m.position.z *= height / build; }
  return g;
}

const tmp = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
// Stellt die Figur auf state (Fuesse), dreht sie in Flugrichtung; ropeHit { x, y, z } oder null
export function poseFigure(fig, state, ropeHit) {
  fig.position.set(state.x, state.y, state.z);
  const h = Math.hypot(state.vx, state.vz);
  if (h > 0.5) fig.rotation.y = Math.atan2(state.vx, state.vz);
  const { armR, armL, legR, legL } = fig.userData;
  if (ropeHit) {
    // rechter Arm zeigt zum Faden (Richtung in Koordinaten der Figur), linker Arm und Beine schwingen mit
    tmp.set(ropeHit.x - state.x, ropeHit.y - state.y - 1.42, ropeHit.z - state.z).normalize();
    tmp.applyAxisAngle(new THREE.Vector3(0, 1, 0), -fig.rotation.y);
    armR.quaternion.setFromUnitVectors(DOWN, tmp);
    armL.rotation.set(-0.6, 0, 0.5);
    legR.rotation.set(0.5, 0, 0);
    legL.rotation.set(-0.2, 0, 0);
  } else {
    // im Flug: Arme seitlich, Beine leicht angewinkelt; auf dem Dach: gerade
    const air = state.vy !== 0;
    armR.rotation.set(0, 0, air ? -1.1 : -0.1);
    armL.rotation.set(0, 0, air ? 1.1 : 0.1);
    legR.rotation.set(air ? 0.6 : 0, 0, 0);
    legL.rotation.set(air ? -0.3 : 0, 0, 0);
  }
}

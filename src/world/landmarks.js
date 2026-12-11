// Wahrzeichen-Details (Variante b, ?wahrzeichen=a fuer schlicht): nur Grafik ueber den Quadern aus data/landmarks/.
// Chrysler Building: Krone aus gestaffelten silbernen Boegen (Sonnenstrahl-Muster) mit Spitze bis 319 m.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function landmarkStyleFromUrl() {
  return new URLSearchParams(globalThis.location?.search ?? '').get('wahrzeichen') === 'a' ? 'a' : 'b';
}

const CROWN_FROM = 242; // m: ab hier gehoeren die Stufen zur Krone
const SPIRE_TOP = 319; // m
const ARCHES = 3; // Boegen uebereinander je Seite und Stufe

// wenig Metall: ohne Umgebungsbild spiegelt Metall nichts und wirkt schwarz; leichter Eigenglanz fuer Silber
const silver = () => new THREE.MeshStandardMaterial({ color: 0xe8ecf2, metalness: 0.35, roughness: 0.25, emissive: 0x3a3f48 });
const dark = () => new THREE.MeshStandardMaterial({ color: 0x20242c, metalness: 0.3, roughness: 0.6 });

// Halbring als flache Platte (Bogen), Mitte unten bei (0, 0), in der xy-Ebene
function arch(outer, inner) {
  const s = new THREE.Shape();
  s.absarc(0, 0, outer, 0, Math.PI, false);
  s.lineTo(-inner, 0);
  s.absarc(0, 0, inner, Math.PI, 0, true);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 16 });
}

// Faecher aus dreieckigen Fenstern im Bogen: Grundseite bei inner, Spitze nach aussen bei outer
const FAN = 7; // Fenster je Bogen
function fan(outer, inner) {
  const step = Math.PI / FAN;
  const at = (r, a) => new THREE.Vector2(r * Math.cos(a), r * Math.sin(a));
  const shapes = Array.from({ length: FAN }, (_, i) => {
    const a = (i + 0.5) * step;
    return new THREE.Shape([at(inner, a - step * 0.38), at(outer, a), at(inner, a + step * 0.38)]);
  });
  return new THREE.ExtrudeGeometry(shapes, { depth: 0.3, bevelEnabled: false });
}

// parts: Quader des Chrysler Building (chrysler-1 ...), Mitte und Stufen wie in data/landmarks/chrysler.json
export function createChryslerCrown(parts) {
  const group = new THREE.Group();
  const metal = silver();
  const windows = dark();
  const tiers = parts.filter((p) => (p.base ?? 0) >= CROWN_FROM);
  for (const p of tiers) {
    const h = p.height;
    // Stufe als silberne Huelle, etwas groesser als der Quader
    const shell = new THREE.Mesh(new THREE.BoxGeometry(p.width + 0.4, h, p.depth + 0.4), metal);
    shell.position.set(p.x, p.base + h / 2, p.z);
    group.add(shell);
    // je Seite zwei gestaffelte silberne Boegen, dazwischen ein Faecher dunkler Dreiecksfenster
    for (let side = 0; side < 4; side++) {
      const angle = (side * Math.PI) / 2;
      const half = (side % 2 ? p.width : p.depth) / 2 + 0.25;
      const across = side % 2 ? p.depth : p.width;
      for (let k = 0; k < ARCHES; k++) {
        const r = across / 2;
        const outer = r * (1 - k * 0.22);
        const rim = k % 2 ? new THREE.Mesh(fan(r * 0.81, r * 0.57), windows) : new THREE.Mesh(arch(outer, outer * 0.82), metal);
        rim.position.set(Math.sin(angle) * half, p.base + 0.2, Math.cos(angle) * half);
        rim.rotation.y = angle;
        rim.position.x += p.x;
        rim.position.z += p.z;
        group.add(rim);
      }
    }
  }
  const top = tiers.at(-1) ?? parts.at(-1);
  const from = top.base + top.height;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(top.width / 2.5, SPIRE_TOP - from, 8), metal);
  spire.position.set(top.x, from + (SPIRE_TOP - from) / 2, top.z);
  group.add(spire);
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Empire State Building: Ankermast (330-390 m) und Nadel (bis 443 m) statt gestapelter Kaesten, leuchtende oberste Stockwerke.
// parts: Quader des ESB; die Antennen-Quader (ab 330 m) bleiben fuer die Physik und den Start, werden aber nicht gezeichnet.
const ANTENNA_FROM = 330; // m
const MAST_TOP = 390; // m
const GLOW_FROM = 290; // m: ab hier leuchten die obersten Stockwerke
const GLOW_GAP = 0.06; // m Versatz je Huelle (keine deckungsgleichen Flaechen)
export const esbAntennaIds = (parts) => parts.filter((p) => (p.base ?? 0) >= ANTENNA_FROM).map((p) => p.id);

export function createEsbTop(parts) {
  const group = new THREE.Group();
  const metal = silver();
  const antenna = parts.filter((p) => (p.base ?? 0) >= ANTENNA_FROM);
  const tip = Math.max(...antenna.map((p) => p.base + p.height));
  const c = antenna.find((p) => p.base + p.height === tip) ?? antenna[0];
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 7, MAST_TOP - ANTENNA_FROM, 8), metal);
  mast.position.set(c.x, (ANTENNA_FROM + MAST_TOP) / 2, c.z);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.5, tip - MAST_TOP, 8), metal);
  needle.position.set(c.x, (MAST_TOP + tip) / 2, c.z);
  group.add(mast, needle);
  // Leuchtband: die Stufen ab 290 m als warm leuchtende Huelle, etwas groesser als die Quader. Ober- und Unterseiten je
  // Huelle um einige Zentimeter versetzt und mit Tiefenversatz nach vorn: deckungsgleich mit den Dachflaechen der Quader
  // und untereinander flackerten sie (Florian, Task 51)
  const glow = new THREE.MeshStandardMaterial({
    color: 0xffe7b0, emissive: 0xffc860, emissiveIntensity: 0.6, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
  });
  const lit = parts.filter((q) => (q.base ?? 0) < ANTENNA_FROM && (q.base ?? 0) + q.height > GLOW_FROM);
  lit.forEach((p, i) => {
    const from = Math.max(GLOW_FROM, p.base ?? 0) + GLOW_GAP * (i + 1);
    const to = (p.base ?? 0) + p.height + GLOW_GAP * (i + 1);
    const shell = new THREE.Mesh(new THREE.BoxGeometry(p.width + 0.4, to - from, p.depth + 0.4), glow);
    shell.position.set(p.x, (from + to) / 2, p.z);
    group.add(shell);
  });
  // Art deco (Task 209): je sichtbarer Stufe senkrechte Steinpfeiler vor dem Licht, dazwischen dunkle Absaetze, damit man
  // die Stufen einzeln sieht; am 86. Stock (vorletzte Stufe) die Bruestung der Aussichtsplattform als helle Kante.
  // Alles hoechstens 0,5 m ueber die Quader hinaus
  const stone = new THREE.MeshStandardMaterial({ color: 0x9a8a6c, roughness: 0.8, emissive: 0x2a2014 });
  const shadow = dark();
  const box = (material, x, y0, y1, z, width, depth) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, y1 - y0, depth), material);
    mesh.position.set(x, (y0 + y1) / 2, z);
    group.add(mesh);
  };
  const stages = [...lit].sort((a, b) => (a.base ?? 0) + a.height - ((b.base ?? 0) + b.height));
  let from = GLOW_FROM;
  stages.forEach((p, i) => {
    const to = (p.base ?? 0) + p.height;
    const deck = i === stages.length - 2;
    const foot = i === stages.length - 1 ? from + 1.8 : from + 0.5; // ueber der Bruestung ein dunkler Streifen
    if (i === stages.length - 1) box(shadow, p.x, from + 0.5, foot, p.z, p.width + 0.9, p.depth + 0.9);
    for (const s of piers({ ...p, base: foot, height: to - 1.4 - foot }, 4.5, 1.4)) {
      box(stone, s.x, s.base, s.base + s.height, s.z, s.width, s.depth);
    }
    box(deck ? metal : shadow, p.x, to - 1.4, to + 0.45, p.z, p.width + 1, p.depth + 1);
    from = to;
  });
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Glasscheibe mit hellen Sprossen; UVs in Metern (Achse 4 m, Band 8 m = zwei Stockwerke, damit man es auch von weitem sieht)
function glassMaterial(color, line) {
  if (!globalThis.document) return new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide }); // Tests ohne Browser
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 32, 64);
  g.fillStyle = line;
  g.fillRect(0, 0, 32, 7); // Geschossband
  g.fillRect(0, 0, 3, 64); // Sprosse
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / 4, 1 / 8);
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, metalness: 0.3, roughness: 0.2, emissive: 0x101a2a, side: THREE.DoubleSide, flatShading: true });
}

// gerader Stab von a nach b (Kanten des Turms)
function strut(a, b, radius, material) {
  const from = new THREE.Vector3(...a);
  const dir = new THREE.Vector3(...b).sub(from);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, dir.length(), 6), material);
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

// One World Trade Center: Sockelwuerfel (bis 57 m), darueber verjuengt sich der Turm vom Quadrat zum um 45 Grad gedrehten
// Quadrat (acht Dreiecke), Bruestung bis 429 m, Spitze bis 541 m. Die gestuften Quader (one-wtc-*) bleiben fuer die Physik
// und liegen innen; gezeichnet wird nur diese Form.
const WTC_SPIRE = 541; // m
export const oneWtcIds = (parts) => parts.map((p) => p.id);

export function createOneWtc(parts) {
  const group = new THREE.Group();
  // Dreiecke abwechselnd hell (Spitze oben) und dunkel (Spitze unten), damit die acht Flaechen sich absetzen
  const light = glassMaterial('#a9cdee', '#e8f2fb');
  const deep = glassMaterial('#4f78a8', '#9dbbd9');
  const [base] = parts;
  const { x, z } = base;
  const half = base.width / 2;
  const y0 = base.height;
  const roof = parts.at(-1).base;
  const top = roof + parts.at(-1).height;
  const r = half; // Ecken des oberen Quadrats liegen ueber den Kantenmitten des unteren
  const B = [[half, half], [-half, half], [-half, -half], [half, -half]];
  const T = [[0, r], [-r, 0], [0, -r], [r, 0]];
  const metal = silver();
  // Flaeche aus Dreiecken; u laeuft in Metern entlang der waagrechten Kante, v ist die Hoehe
  const face = (corners, edge, material) => {
    const [ex, ez] = [edge[1][0] - edge[0][0], edge[1][1] - edge[0][1]];
    const len = Math.hypot(ex, ez);
    const hull = new THREE.BufferGeometry();
    hull.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(([p, y]) => [p[0], y, p[1]]), 3));
    hull.setAttribute('uv', new THREE.Float32BufferAttribute(corners.flatMap(([p, y]) => [(p[0] * ex + p[1] * ez) / len, y]), 2));
    hull.computeVertexNormals();
    const mesh = new THREE.Mesh(hull, material);
    mesh.position.set(x, 0, z);
    group.add(mesh);
  };
  const at = (p, y) => [x + p[0], y, z + p[1]];
  for (let i = 0; i < 4; i++) {
    const n = (i + 1) % 4;
    face([[B[i], y0], [B[n], y0], [T[i], roof]], [B[i], B[n]], light); // Dreieck ueber jeder unteren Kante
    face([[B[n], y0], [T[n], roof], [T[i], roof]], [T[i], T[n]], deep); // Dreieck unter jeder oberen Kante
    group.add(strut(at(B[i], y0), at(T[i], roof), 0.7, metal), strut(at(B[n], y0), at(T[i], roof), 0.7, metal));
    group.add(strut(at(T[i], top), at(T[n], top), 0.8, metal)); // Kranz auf der Bruestung
  }
  // Sockel: heller Stein mit eng stehenden senkrechten Lamellen, dunkle Eingangshalle, Gesims
  const stone = new THREE.MeshStandardMaterial({ color: 0xcfd6dd, roughness: 0.6 });
  const shade = dark();
  const box = (w, h, d, px, y, pz, material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x + px, y, z + pz);
    group.add(mesh);
  };
  box(base.width, y0, base.depth, 0, y0 / 2, 0, shade);
  box(base.width + 1.6, 3, base.depth + 1.6, 0, y0 - 1.5, 0, stone); // Gesims
  box(base.width + 0.8, 2, base.depth + 0.8, 0, 14, 0, stone); // Dach der Eingangshalle
  const FINS = 14; // je Seite
  for (let side = 0; side < 4; side++) {
    for (let k = 0; k <= FINS; k++) {
      const along = -half + (k * base.width) / FINS;
      const out = (side < 2 ? 1 : -1) * half;
      const [px, pz] = side % 2 ? [out, along] : [along, out];
      box(1.4, y0 - 17, 1.4, px, 15 + (y0 - 17) / 2, pz, stone);
    }
  }
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(r * Math.SQRT2, top - roof, r * Math.SQRT2), deep);
  parapet.position.set(x, (roof + top) / 2, z);
  parapet.rotation.y = Math.PI / 4;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2, WTC_SPIRE - top, 8), metal);
  spire.position.set(x, (top + WTC_SPIRE) / 2, z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.5, 0.6, 6, 16).rotateX(Math.PI / 2), metal);
  ring.position.set(x, top + 25, z);
  group.add(parapet, spire, ring);
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Freiheitsstatue: Sternfort (elf Zacken), gegliederter Granitsockel, Figur aus Kupfer (gruen) mit Krone, erhobener Fackel
// und Tafel. Die Quader (liberty-*) bleiben fuer die Physik und werden nicht gezeichnet.
const COPPER = 0x5fa88f;
const TORCH_TOP = 93; // m ueber dem Boden

function star(points, outer, inner) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points;
    const r = i % 2 ? inner : outer;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return s;
}

// Task 213: gegliederter Granitsockel in zwei Steinfarben (breiter Fuss, Saeulen vor dunklen Nischen je Seite, Gesims,
// Fenstergeschoss, Aussichtsbalkon mit Bruestung). Bleibt im Quader liberty-2; je Farbe zu einem Netz zusammengefasst.
function libertyPedestal(p) {
  const granite = [];
  const shade = [];
  const box = (list, w, h, d, x, y, z) => list.push(new THREE.BoxGeometry(w, h, d).translate(p.x + x, p.base + y + h / 2, p.z + z));
  const half = p.width / 2;
  const slab = (list, r, y, h) => box(list, 2 * r, h, 2 * r, 0, y, 0);
  slab(shade, half, 0, 5); // Fuss
  slab(granite, half - 0.4, 5, 2);
  slab(granite, half - 1.8, 7, 23); // Schaft
  slab(shade, half - 0.3, 30, 1); // Gesims ueber den Saeulen
  slab(granite, half, 31, 1.5);
  slab(granite, half - 1.5, 32.5, 4); // Fenstergeschoss
  slab(shade, half, 36.5, 0.7); // Balkonplatte
  slab(granite, half, 37.2, 0.5);
  slab(granite, half * 0.55, 37.7, p.height - 37.7); // Standplatte der Figur
  // je Seite: u laeuft an der Wand entlang, v zeigt nach aussen
  for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const side = (list, u, y, v, w, h, d) => box(list, sz ? w : d, h, sz ? d : w, sz ? u : sx * v, y, sz ? sz * v : u);
    side(shade, 0, 10, half - 1.75, 11, 18, 0.3); // Nische
    for (const u of [-4.5, -1.5, 1.5, 4.5]) { // Saeulen mit Fuss und Kapitell
      side(granite, u, 10, half - 1, 1.3, 18, 1.3);
      side(granite, u, 9, half - 1, 2, 1, 1.9);
      side(granite, u, 28, half - 1, 2, 1, 1.9);
    }
    for (const u of [-4.5, 0, 4.5]) side(shade, u, 33.2, half - 1.45, 2.2, 2.6, 0.3); // Fenster
    for (let u = -half + 0.4; u <= half - 0.4; u += (p.width - 0.8) / 8) side(granite, u, 37.7, half - 0.35, 0.5, 1.7, 0.5); // Bruestung
    side(granite, 0, 39.4, half - 0.35, p.width, 0.6, 0.7); // Handlauf
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(granite, 2.4, 23, 2.4, x * (half - 1.9), 7, z * (half - 1.9)); // Eckpfeiler
  return [[granite, 0xc2ae8b], [shade, 0x7c6a56]].map(([list, color]) => {
    const mesh = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    mesh.name = 'sockel';
    return mesh;
  });
}

// Task 224: Gewand als eine Huelle statt einzelner Kegel: neun ungleich breite, schraege Faltenbahnen, am Saum gebauscht,
// darueber der Umhang von der linken Schulter (-x) mit schraeger Kante. Rillen leicht dunkler, damit sie auch im Schatten lesbar sind.
// Hoehen in m ueber dem Standplatz, Radius hoechstens 5,5 (Standplatte).
const ROBE = [[0, 5], [1.5, 5.1], [5, 4.3], [12, 3.8], [19, 3.4], [23, 3.5], [26, 3], [28.5, 1.2]]; // [Hoehe, Radius]
function robeRadius(h) {
  const i = Math.max(1, ROBE.findIndex(([y]) => y >= h));
  const [[y0, r0], [y1, r1]] = [ROBE[i - 1], ROBE[i]];
  return r0 + ((h - y0) / (y1 - y0)) * (r1 - r0);
}

function libertyRobe(material) {
  const around = 120;
  const top = ROBE.at(-1)[0];
  const pos = [];
  const color = [];
  const index = [];
  const edge = (a) => 17 + 8 * Math.cos(a); // Unterkante des Umhangs: links (a = PI) tief, unter dem Fackelarm hoch
  // ein Streifen zwischen zwei Hoehen (je Winkel), eigene Punkte, damit die Umhangkante scharf bleibt
  const band = (rows, from, to, cloakFrom, cloakTo) => {
    const first = pos.length / 3;
    for (let r = 0; r <= rows; r++) {
      for (let j = 0; j < around; j++) {
        const a = (j / around) * Math.PI * 2;
        const h = from(a) + (r / rows) * (to(a) - from(a));
        const cloak = cloakFrom + (r / rows) * (cloakTo - cloakFrom);
        const warped = a - h * (cloak ? 0.09 : 0.025) + 0.3 * Math.sin(2 * a + 1); // schraeg und ungleich breit
        const ridge = Math.abs(Math.sin(4.5 * warped)) ** 0.6; // breite Bahn, schmale Rille
        const depth = Math.min(1, (top - h) / 8) * (cloak ? 0.7 : 0.5 + 0.6 * Math.max(0, 1 - h / 14));
        const radius = robeRadius(h) + cloak * 0.6 + depth * (ridge - 0.7);
        pos.push(Math.cos(a) * radius, h, Math.sin(a) * radius);
        const shade = 1 - 0.45 * (1 - ridge) * Math.min(1, depth * 2);
        color.push(shade, shade, shade);
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let j = 0; j < around; j++) {
        const [p, q] = [first + r * around + j, first + r * around + ((j + 1) % around)];
        index.push(p, p + around, q, q, p + around, q + around);
      }
    }
  };
  band(32, () => 0, edge, 0, 0); // Kleid
  band(1, edge, edge, 0, 1); // Kante des Umhangs
  band(16, edge, () => top, 1, 1); // Umhang
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const robe = material.clone();
  robe.vertexColors = true;
  const mesh = new THREE.Mesh(geometry, robe);
  mesh.name = 'gewand';
  return mesh;
}

export function createLiberty(parts) {
  const group = new THREE.Group();
  const pedestal = parts.find((p) => p.id === 'liberty-2');
  const core = parts.find((p) => p.id === 'liberty-3');
  // Sternfort: Streifen liberty-101 ... (Physik, Task 49); fuer die Zeichnung zaehlt die groesste Ausdehnung um die Mitte
  const strips = parts.filter((p) => p !== pedestal && p !== core);
  const reach = Math.max(...strips.map((p) => Math.max(Math.abs(p.x - pedestal.x) + p.width / 2, Math.abs(p.z - pedestal.z) + p.depth / 2)));
  const fort = { x: pedestal.x, z: pedestal.z, width: 2 * reach, height: strips[0].height };
  const stone = new THREE.MeshStandardMaterial({ color: 0xc9bfa8, roughness: 0.9 });
  const copper = new THREE.MeshStandardMaterial({ color: COPPER, roughness: 0.6, metalness: 0.2 });
  const flame = new THREE.MeshStandardMaterial({ color: 0xffd56a, emissive: 0xffb02e, emissiveIntensity: 1.2 });
  const add = (mesh, y) => { mesh.position.set(fort.x, y, fort.z); group.add(mesh); return mesh; };
  add(new THREE.Mesh(new THREE.ExtrudeGeometry(star(11, fort.width / 2, fort.width / 2.9), { depth: fort.height, bevelEnabled: false }).rotateX(-Math.PI / 2), stone), 0);
  group.add(...libertyPedestal(pedestal));
  const y0 = core.base;
  add(libertyRobe(copper), y0);
  add(new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12), copper), y0 + 30.5); // Kopf
  // Task 180: Kronenreif mit sieben kraeftigen Strahlen
  add(new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.35, 6, 16), copper), y0 + 32.2).rotation.x = Math.PI / 2;
  // Task 213: Strahlen als aufrechter Faecher (von vorn, also vom ESB her, als Krone lesbar), heller als das Gewand
  const crown = new THREE.MeshStandardMaterial({ color: 0x9fdcc2, roughness: 0.5, metalness: 0.2 });
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.36; // Winkel zur Senkrechten
    const ray = add(new THREE.Mesh(new THREE.ConeGeometry(0.7, 6.5, 6), crown), y0 + 31 + Math.cos(a) * 5.6);
    ray.position.x += Math.sin(a) * 5.6;
    ray.position.z -= 1; // leicht vor dem Kopf
    ray.rotation.z = -a;
  }
  // erhobener rechter Arm mit Aermel, Hand und Fackel mit Umgang
  const arm = add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 14, 8), copper), y0 + 33);
  arm.position.x += 3.2;
  arm.rotation.z = -0.15;
  add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), copper), TORCH_TOP - 6).position.x += 4.3; // Hand
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.5, 4, 8), copper), TORCH_TOP - 6.5).position.x += 4.3; // Griff
  add(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.8, 2.2, 8), copper), TORCH_TOP - 3.5).position.x += 4.3; // Fackel
  add(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.4, 12), copper), TORCH_TOP - 2.3).position.x += 4.3; // Umgang
  add(new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.6, 8), flame), TORCH_TOP - 0.3).position.x += 4.3; // Flamme
  // linker Arm haelt die Tafel angewinkelt vor die Brust, Tafel mit Rahmen
  const lower = add(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 8, 8), copper), y0 + 22);
  lower.position.x -= 4.0;
  lower.rotation.z = 0.2;
  const tablet = add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 8, 5), copper), y0 + 24);
  tablet.position.x -= 4.4;
  tablet.rotation.z = 0.25;
  const face = add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.4, 3.8), stone), y0 + 24); // helle Schriftflaeche
  face.position.x -= 5.1;
  face.rotation.z = 0.25;
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Flatiron Building: glatter Keil ueber den treppenfoermigen Quadern aus NYC Open Data (nyc1016278-*), Spitze nach Norden,
// Westseite gerade (Fifth Avenue), Ostseite schraeg (Broadway). Warmer Stein in drei Teilen (rauer Sockel, Schaft mit flachen
// Erkern, reiche oberste Geschosse), darueber ein weit auskragendes Hauptgesims mit dunkler Schattenkante (Task 214).
export const FLATIRON = 'nyc1016278';
const FLOOR = 4.36; // m je Stockwerk (91,5 m, 21 Stockwerke)
const WINDOW = 3; // m je Fensterachse
const STOREYS = 4 * FLOOR; // Sockel und Krone je vier Geschosse

// Eine Fensterachse x ein Stockwerk; rects: [Farbe, x, y, Breite, Hoehe] auf 32 x 32
function windowMaterial(wall, rects) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  for (const [color, x, y, w, h] of [[wall, 0, 0, 32, 32], ...rects]) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  // Seiten-UVs der Extrusion sind Meter, v = 1 - Hoehe: umdrehen, damit oben im Bild oben bleibt
  t.repeat.set(1 / WINDOW, -1 / FLOOR);
  t.offset.y = 1 / FLOOR;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: 0x4a3820 }); // auch im Schatten warm und hell
}

export function createFlatiron(parts) {
  const group = new THREE.Group();
  const { z0, x1, z1 } = bounds(parts);
  const west = bounds(parts).x0 + 1; // gerade Westseite
  const height = Math.max(...parts.map((p) => (p.base ?? 0) + p.height));
  // Grundriss in (x, -z), damit die Extrusion nach dem Kippen nach oben zeigt
  const plan = (inset) => {
    const s = new THREE.Shape();
    s.moveTo(west - inset, -(z0 - inset)).lineTo(west + 1.5, -(z0 - inset)) // abgerundete Spitze, 1,5 m breit
      .lineTo(x1 + inset, -(z1 + inset)).lineTo(west - inset, -(z1 + inset)).closePath();
    return s;
  };
  const paint = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, emissive: 0x4a3820 });
  const shaft = windowMaterial('#ecce98', [['#fbe6bc', 0, 29, 32, 3], ['#453a38', 9, 8, 14, 17]]);
  const rustic = windowMaterial('#a97f52', [['#6e5034', 0, 0, 32, 2], ['#6e5034', 0, 10, 32, 2], ['#6e5034', 0, 21, 32, 2], ['#33291f', 8, 6, 16, 22]]);
  const rich = windowMaterial('#f8e0ae', [['#9a6a40', 0, 0, 32, 3], ['#9a6a40', 2, 3, 3, 29], ['#9a6a40', 27, 3, 3, 29], ['#453a38', 12, 6, 8, 3], ['#453a38', 9, 9, 14, 18]]);
  const oriel = windowMaterial('#fbe6bc', [['#fff3d6', 0, 29, 32, 3], ['#453a38', 8, 8, 16, 17]]);
  const trim = paint(0xfbe4b6);
  const shadow = paint(0x4f3622);
  const extrude = (shape, y, h, mat) => {
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), mat);
    m.position.y = y;
    group.add(m);
    return m;
  };
  const ring = (inset, y, h, mat) => extrude(plan(inset), y, h, mat);
  // runde Spitze: ein Zylinder rundet die Nordkante, auch an Sockel und Gesimsen
  const tipX = west + 0.75; const tipZ = z0 + 0.4;
  const tip = (r, y, h, mat) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), mat);
    c.position.set(tipX, y + h / 2, tipZ);
    group.add(c);
  };
  ring(0.3, 0, height, shaft);
  tip(0.8, 0, height, trim);
  // Sockel und Krone: eigene Fassade, knapp vor dem Schaft
  const crown = height - STOREYS - 3;
  ring(0.45, 0, STOREYS, rustic);
  tip(0.85, 0, STOREYS, paint(0xa97f52));
  ring(0.4, crown, STOREYS, rich);
  for (const [y, h] of [[STOREYS, 1], [crown - 1, 1], [crown + 2 * FLOOR, 0.5]]) {
    ring(0.5, y, h, trim);
    tip(0.9, y, h, trim);
  }
  ring(0.5, crown - 1.6, 0.6, shadow);
  // flache Erker auf beiden Laengsseiten: senkrechte Wellen vom Sockel bis unter die Krone
  const bay = new THREE.Shape();
  bay.moveTo(-4, -0.2).lineTo(-2.4, 0.45).lineTo(2.4, 0.45).lineTo(4, -0.2).closePath(); // (entlang, nach aussen)
  for (const [ax, az, bx, bz] of [[west - 0.3, z1, west - 0.3, z0], [west + 1.5, z0 - 0.3, x1 + 0.3, z1 + 0.3]]) {
    const length = Math.hypot(bx - ax, bz - az);
    const turn = Math.atan2(-(bz - az) / length, (bx - ax) / length); // aussen = (dz, -dx)
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
      const m = extrude(bay, STOREYS + 1, crown - STOREYS - 2.6, oriel);
      m.geometry.rotateY(turn);
      m.position.x = ax + (bx - ax) * t;
      m.position.z = az + (bz - az) * t;
      // dunkle Kehle beidseits, damit die Welle auch von weitem zu lesen ist
      for (const side of [-4.3, 4.3]) {
        const line = new THREE.Mesh(new THREE.BoxGeometry(0.5, crown - STOREYS - 2.6, 0.12).rotateY(turn), shadow);
        line.position.set(m.position.x + ((bx - ax) / length) * side, STOREYS + 1 + (crown - STOREYS - 2.6) / 2, m.position.z + ((bz - az) / length) * side);
        group.add(line);
      }
    }
    // Konsolen unter dem Hauptgesims
    for (let d = 2; d < length - 1; d += WINDOW) {
      const nx = (bz - az) / length; const nz = -(bx - ax) / length;
      const c = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 1.1).rotateY(turn), trim);
      c.position.set(ax + (bx - ax) * (d / length) + nx * 0.7, height - 3.7, az + (bz - az) * (d / length) + nz * 0.7);
      group.add(c);
    }
  }
  // Hauptgesims: dunkle Untersicht, weit auskragende Platte, dunkle Dachflaeche
  ring(0.6, height - 5.6, 2.6, shadow);
  tip(1, height - 5.6, 2.6, shadow);
  ring(2, height - 3, 0.7, shadow);
  tip(2.4, height - 3, 0.7, shadow);
  ring(2, height - 2.3, 1.5, trim);
  tip(2.4, height - 2.3, 1.5, trim);
  ring(1.2, height - 0.8, 1, shadow);
  tip(1.6, height - 0.8, 1, shadow);
  // empfaengt keine Schatten: die schraege Ostseite steht fast parallel zur Sonne, die Schattenkarte zeichnete dort Treppen
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Hudson Yards (30 Hudson Yards, nyc1088961): schlanker Glasturm, dessen Dach schraeg zum Hudson (Westen) hin abfaellt,
// mit Glasraster und weisser Dachkante (Task 168). Die Quader (HUDSON_CORE
// in city.js, Task 115) sind genau die gezeichnete Form: kein Glas ohne Quader, keine unsichtbare Wand. Die 9 Quader aus NYC Open Data
// deckten 115 x 165 m ab und liessen das Dach flach.
export const HUDSON_YARDS = 'nyc1088961';
export const MSG = 'nyc1082908';

const bounds = (parts) => {
  const b = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const p of parts) {
    b.x0 = Math.min(b.x0, p.x - p.width / 2); b.x1 = Math.max(b.x1, p.x + p.width / 2);
    b.z0 = Math.min(b.z0, p.z - p.depth / 2); b.z1 = Math.max(b.z1, p.z + p.depth / 2);
  }
  return b;
};

// Ein Quader je Teil, genau in dessen Mass (Huelle = Physik)
function addBoxes(group, parts, material) {
  for (const p of parts) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(p.width, p.height, p.depth), material);
    box.position.set(p.x, (p.base ?? 0) + p.height / 2, p.z);
    group.add(box);
  }
}

// Plattform "Edge" (Task 219): glattes Dreieck ueber den Scheiben aus city.js. Von unten nach oben dunkle Unterseite, weisse
// Kante, Glasbruestung mit Pfosten; obenauf der Boden und ein weisser Handlauf. Alles bleibt hoechstens 0,5 m neben den Scheiben.
function addDeck(group, slices, white) {
  const paint = (color, emissive) => new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.4, fog: false });
  const under = paint(0x39424e, 0x0a0d12);
  const glass = paint(0x62b4d4, 0x1d5066);
  const floor = paint(0x8d8478, 0x26231e);
  const byZ = [...slices].sort((a, b) => b.z - a.z); // von der Hauswand zur Spitze
  const [first, last] = [byZ[0], byZ.at(-1)];
  const step = (first.width - last.width) / (byZ.length - 1); // so viel wird jede Scheibe schmaler
  const [wall, tip] = [first.width + step / 2, last.width - step / 2];
  const [x, z0, z1] = [first.x, first.z + first.depth / 2, last.z - last.depth / 2];
  const { base, height } = first;
  const top = base + height;
  const add = (geo, material, px, py, pz, turn = 0) => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(px, py, pz);
    mesh.rotation.y = turn;
    mesh.userData.deck = true;
    group.add(mesh);
  };
  const prism = (from, to, material) => {
    // Umriss in (x, -z); nach dem Kippen zeigt die Dicke nach oben
    const outline = [[-wall / 2, -z0], [wall / 2, -z0], [tip / 2, -z1], [-tip / 2, -z1]].map(([a, b]) => new THREE.Vector2(a, b));
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: to - from, bevelEnabled: false });
    add(geo.rotateX(-Math.PI / 2), material, x, from, 0);
  };
  prism(base, base + 3, under);
  prism(base + 3, base + 4.8, white);
  prism(base + 4.8, top, glass);
  prism(top, top + 0.1, floor);
  // beide schraegen Kanten: Handlauf und Pfosten vor dem Glas
  const length = Math.hypot((wall - tip) / 2, z0 - z1);
  for (const side of [-1, 1]) {
    const [dx, dz] = [(side * (tip - wall)) / 2 / length, (z1 - z0) / length];
    const turn = Math.atan2(dx, dz);
    const at = (t) => [x + side * (wall / 2 - 0.2) + dx * t, z0 + dz * t]; // 0,2 m nach innen
    const [mx, mz] = at(length / 2);
    add(new THREE.BoxGeometry(0.5, 0.45, length - 0.6), white, mx, top + 0.225, mz, turn);
    for (let t = 2; t < length; t += 4) {
      const [px, pz] = at(t);
      add(new THREE.BoxGeometry(0.4, top - base - 4.8, 0.4), white, px, (base + 4.8 + top) / 2, pz, turn);
    }
  }
  add(new THREE.BoxGeometry(tip, 0.45, 0.5), white, x, top + 0.225, z1 + 0.25);
}

export function createHudsonYards(parts) {
  const group = new THREE.Group();
  const glass = glassMaterial('#5f98bc', '#cfe6f2');
  const deck = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, emissive: 0xc8c4b8, fog: false }); // Task 146: Plattform "Edge"
  const isDeck = (p) => p.id.startsWith(`${HUDSON_YARDS}-e`);
  const tower = parts.filter((p) => !isDeck(p));
  for (const p of tower) group.add(glassBox(p, glass));
  addDeck(group, parts.filter(isDeck), deck);
  // weisse Dachkante: je Stufe ein Stueck an Nord- und Suedwand, dazu die vier Hausecken
  const edge = (x, y, z, w, h) => addBoxes(group, [{ x, z, width: w, depth: 0.6, height: h, base: y - h }], deck);
  const { x0, x1, z0, z1 } = bounds(tower);
  for (const p of tower) for (const z of [z0, z1]) edge(p.x, p.base ?? p.height, z, p.width, 2.5);
  const west = tower.reduce((a, b) => (b.x < a.x ? b : a));
  const east = tower.reduce((a, b) => (b.x > a.x ? b : a));
  for (const z of [z0, z1]) {
    edge(x0 + 0.3, west.height, z, 0.6, west.height);
    edge(x1 - 0.3, east.height, z, 0.6, east.height);
  }
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Madison Square Garden (nyc1082908): runde Arena mit senkrechten Rippen, dunklem Fensterband und Speichendach (Task 170).
// Die Quader bilden eine Kreistreppe und nach Osten den Anbau (der breiteste Quader). Gezeichnet werden eine Trommel ueber der
// Treppe und der Anbau im Mass seines Quaders, alles hoechstens 0,5 m ueber dem Dach (Huelle = Physik, Task 115).
const MSG_RIBS = 48;
const MSG_SPOKES = 24;
const MSG_ROUND = 2.5; // 2 = Ellipse; etwas voller, so wie die Quader
// Faktor, der den Kreispunkt in Richtung (c, s) auf das vollere Rund schiebt
const msgBulge = (c, s) => (Math.abs(c) ** MSG_ROUND + Math.abs(s) ** MSG_ROUND) ** (-1 / MSG_ROUND);

export function createMsg(parts) {
  const group = new THREE.Group();
  const annex = parts.reduce((m, p) => (p.width > m.width ? p : m));
  const { x0, x1, z0, z1 } = bounds(parts.filter((p) => p !== annex));
  const height = Math.max(...parts.map((p) => (p.base ?? 0) + p.height));
  const [cx, cz, rx, rz] = [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2];
  const paint = (color, emissive = 0x000000) => new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.75 });
  const wall = paint(0xa89a86);
  const light = paint(0xf2ece0, 0x4a463e);
  const glass = new THREE.MeshStandardMaterial({ color: 0x243246, roughness: 0.25, metalness: 0.4, emissive: 0x0c1420 });
  const roof = paint(0x6d7278);
  const add = (geo, material, x, y, z, turn = 0) => {
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    group.add(mesh);
  };
  // elliptische Scheibe von Hoehe a bis b, out Meter vor der Wand
  const disc = (a, b, out, material) => {
    const geo = new THREE.CylinderGeometry(1, 1, b - a, MSG_RIBS * 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const [x, z] = [pos.getX(i), pos.getZ(i)];
      const r = Math.hypot(x, z);
      if (r < 0.5) continue; // Deckelmitte
      const k = msgBulge(x / r, z / r);
      pos.setXYZ(i, x * k, pos.getY(i), z * k);
    }
    add(geo.scale(rx + out, 1, rz + out), material, cx, (a + b) / 2, cz);
  };
  // Punkt auf der Wand (out Meter davor), vom Mittelpunkt aus
  const rim = (t, out = 0) => {
    const [c, s] = [Math.cos(t), Math.sin(t)];
    return [(rx + out) * c * msgBulge(c, s), (rz + out) * s * msgBulge(c, s)];
  };

  disc(0, height, 0, wall);
  disc(0, 5, 0.2, glass); // Eingangsgeschoss
  disc(height - 15, height - 7, 0.2, glass); // Fensterband
  disc(height - 3, height + 0.1, 0.4, light); // Dachkante
  disc(height, height + 0.2, -3, roof);
  disc(height, height + 0.45, -rx * 0.8, light); // Nabe
  for (let i = 0; i < MSG_RIBS; i++) {
    const t = (i / MSG_RIBS) * 2 * Math.PI;
    const [x, z] = rim(t);
    const slope = (v, r) => (Math.sign(v) * Math.abs(v / r) ** (MSG_ROUND - 1)) / r; // Richtung nach aussen
    add(new THREE.BoxGeometry(1.8, height - 3, 0.9), light, cx + x, (height - 3) / 2, cz + z, Math.atan2(slope(x, rx), slope(z, rz)));
  }
  for (let i = 0; i < MSG_SPOKES; i++) {
    const t = (i / MSG_SPOKES) * 2 * Math.PI;
    const [x, z] = rim(t, -2);
    add(new THREE.BoxGeometry(Math.hypot(x, z), 0.2, 1.4), light, cx + x / 2, height + 0.3, cz + z / 2, -Math.atan2(z, x));
  }
  // Anbau: vom Rand der Trommel bis zur Ostkante seines Quaders, knapp unter dem Dach (kein Flackern)
  const from = cx + rx * (1 - (annex.depth / 2 / rz) ** MSG_ROUND) ** (1 / MSG_ROUND) - 1;
  const to = annex.x + annex.width / 2;
  const mid = (from + to) / 2;
  add(new THREE.BoxGeometry(to - from, height - 0.1, annex.depth), wall, mid, (height - 0.1) / 2, annex.z);
  add(new THREE.BoxGeometry(to - from, 8, annex.depth + 0.4), glass, mid, height - 11, annex.z);
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// UNO-Sekretariat (nyc1083875, Baujahr 1952, 156 m, 21 x 87 m, lange Achse entlang z; Task 220): gruene Rasterscheibe mit dunklen Technikbaendern zwischen
// weissen Marmorstirnseiten (Task 169). Die Quader aus NYC Open Data sind die gezeichnete Form (Task 115): auch die schmalen
// Randquader tragen Glas bzw. Marmor, nur die Baender stehen 0,3 m vor.
export const UNO = 'nyc1083875';

export function createUno(parts) {
  const group = new THREE.Group();
  const main = parts.reduce((a, b) => (b.width * b.depth > a.width * a.depth ? b : a));
  const glass = glassMaterial('#2f8f7c', '#bfeee0');
  const marble = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, emissive: 0x9a9a92 }); // Task 126: leuchtet gegen das graue Stadtbild
  const band = new THREE.MeshStandardMaterial({ color: 0x17332f, roughness: 0.6 });
  const END = 7; // m: Dicke der Marmorstirnwand
  const from = main.z - main.depth / 2 + END;
  const to = main.z + main.depth / 2 - END;
  const top = (main.base ?? 0) + main.height;
  const BANDS = [0, 0.25, 0.5, 0.75].map((f) => f * top).concat(top - 3.9); // m: Unterkante je Technikband, 4 m hoch; das oberste ragt 0,1 m ueber das Glasdach (kein Flackern)
  for (const p of parts) {
    const [z0, z1] = [p.z - p.depth / 2, p.z + p.depth / 2];
    // Stueck des Quaders zwischen a und b entlang z
    const cut = (a, b) => (Math.min(b, z1) > Math.max(a, z0) ? { ...p, z: (Math.max(a, z0) + Math.min(b, z1)) / 2, depth: Math.min(b, z1) - Math.max(a, z0) } : null);
    addBoxes(group, [cut(-Infinity, from), cut(to, Infinity)].filter(Boolean), marble);
    const middle = cut(from, to);
    if (!middle) continue;
    group.add(glassBox(middle, glass));
    addBoxes(group, BANDS.map((y) => ({ ...middle, width: p.width + 0.6, base: y, height: 4 })), band);
  }
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// UNO-Generalversammlung (nyc1083872, Baujahr 1952, 21,6 m, noerdlich des Sekretariats; Task 227): heller Stein, Dach als flache
// Mulde (an beiden Enden volle Hoehe, in der Mitte DIP tiefer) mit flacher Kuppel. Der Umriss enthaelt auch das niedrige
// Konferenzgebaeude am Fluss (oestlich von EAST, suedlich von SOUTH): das bleibt flach. Die Quader bleiben die Physik; ueber
// der Mulde steht man bis DIP ueber dem gezeichneten Dach, die Kuppel reicht wieder bis zur Quader-Oberkante.
export const UN_ASSEMBLY = 'nyc1083872';
const EAST = 1279; // m: Ostwand der Generalversammlung
const SOUTH = -843; // m: Suedende
const DIP = 6; // m
const DOME = 17; // m: Radius der Kuppel

export function createUnAssembly(parts) {
  const group = new THREE.Group();
  const lit = (color, emissive) => new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.7 });
  const stone = lit(0xf2ecdc, 0x55524a);
  const roof = lit(0x5d6670, 0x101214);
  const glass = lit(0x2f6f68, 0x0c2825);
  const copper = lit(0x9fd8c4, 0x2c5a4e);
  const white = lit(0xffffff, 0x9a9a92); // wie die Stirnseiten des Sekretariats: die geschwungene Dachkante faellt auf
  const top = Math.max(...parts.map((p) => (p.base ?? 0) + p.height));
  const low = top - DIP;
  const box = (x0, x1, y0, y1, z0, z1, material) => addBoxes(group, [{ x: (x0 + x1) / 2, z: (z0 + z1) / 2, width: x1 - x0, depth: z1 - z0, base: y0, height: y1 - y0 }], material);
  const hall = [];
  for (const p of parts) {
    const [x0, x1, z0, z1] = [p.x - p.width / 2, p.x + p.width / 2, p.z - p.depth / 2, p.z + p.depth / 2];
    if (x0 < EAST && z0 < SOUTH) hall.push({ x0, x1: Math.min(x1, EAST), z0, z1: Math.min(z1, SOUTH) });
    // Rest: Konferenzgebaeude, flach mit Fensterband
    for (const [a, b, c] of [[Math.max(x0, EAST), x1, z0], [x0, Math.min(x1, EAST), Math.max(z0, SOUTH)]]) {
      if (b <= a || z1 <= c) continue;
      box(a, b, 0, top, c, z1, stone);
      box(a - 0.2, b + 0.2, 6, 14, c + 0.1, z1 - 0.1, glass); // Stirnflaechen innen, sonst flackern sie mit dem Stein
      box(a, b, top, top + 0.1, c, z1, roof);
    }
  }
  const north = Math.min(...hall.map((h) => h.z0));
  const [mid, half] = [(north + SOUTH) / 2, (SOUTH - north) / 2];
  const roofAt = (z) => low + DIP * ((z - mid) / half) ** 2;
  for (const { x0, x1, z0, z1 } of hall) {
    box(x0, x1, 0, low, z0, z1, stone);
    const n = Math.ceil((z1 - z0) / 2);
    for (let i = 0; i < n; i++) { // Mulde aus Scheiben von hoechstens 2 m, Stufen unter 0,3 m
      const [a, b] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
      const y = Math.min(top, roofAt((a + b) / 2));
      box(x0, x1, low, y, a, b, stone);
      if (x1 - x0 > 5) box(x0 + 2, x1 - 2, y, y + 0.1, a, b, roof); // heller Rand bleibt
      box(x0 - 0.4, x0 + 2, y - 1.2, y + 0.2, a, b, white); // Gesims entlang der Mulde, beide Laengsseiten
      box(x1 - 2, x1 + 0.4, y - 1.2, y + 0.2, a, b, white);
    }
    // hohe schmale Fenster in beiden Laengsseiten
    for (let z = z0 + 2; z + 1.8 <= z1; z += 6) {
      box(x0 - 0.2, x0 + 0.1, 3, low - 2, z, z + 1.8, glass);
      box(x1 - 0.1, x1 + 0.2, 3, low - 2, z, z + 1.8, glass);
    }
  }
  const [end] = hall.filter((h) => h.z1 - h.z0 > 5).sort((a, b) => a.z0 - b.z0);
  box(end.x0 + 8, end.x1 - 8, 3, low - 1, end.z0 - 0.2, end.z0 + 0.1, glass); // Glaswand der Nordfront
  // flache Kuppel: Kugelkappe, Fuss am Grund der Mulde, Scheitel auf Quader-Hoehe
  const radius = (DOME ** 2 + DIP ** 2) / (2 * DIP);
  const cap = new THREE.SphereGeometry(radius, 32, 8, 0, 2 * Math.PI, 0, Math.asin(DOME / radius));
  const axis = (Math.min(...hall.filter((h) => h.z0 <= mid && h.z1 >= mid).map((h) => h.x0)) + EAST) / 2;
  smooth(group, cap, copper, axis, top - radius, mid);
  for (let i = 0; i < 12; i++) { // helle Rippen: ohne sie wirkt die Kuppel von oben wie eine Scheibe
    const rib = new THREE.SphereGeometry(radius + 0.15, 1, 8, (i * Math.PI) / 6, 0.7 / DOME, 0, Math.asin(DOME / radius));
    smooth(group, rib, white, axis, top - radius, mid);
  }
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Rockefeller Center, 30 Rockefeller Plaza (GE Building, nyc1076262, 254 m): schmale Kalksteinscheibe mit senkrechten Pfeilern,
// Fensterstreifen, Geschossbaendern und dunkler Krone. Die Quader bleiben fuer die Physik und sind die gezeichnete Form (Task 115);
// alles Aufgesetzte steht hoechstens 0,45 m vor. Ruecksprünge sind deshalb nur gemalt (Task 166): ab der Stufenhoehe ist der Stein
// dunkler, darunter liegt ein helles Gesims, nach aussen hin tiefer.
export const ROCKEFELLER = 'nyc1076262';
const PIER_GAP = 6; // m: Abstand der Pfeiler
const STOREY = 8; // m: Abstand der Geschossbaender (zwei Stockwerke, auch von weitem sichtbar)
// ab diesem Anteil der halben Laenge (0 Mitte, 1 Ende) liegt die Stufe in dieser Hoehe
const STEPS = [[0.72, 165], [0.42, 212]]; // [Anteil, m]

export function createRockefeller(parts) {
  const group = new THREE.Group();
  const main = parts.reduce((a, b) => (b.width * b.depth > a.width * a.depth ? b : a));
  const height = Math.max(...parts.map((p) => (p.base ?? 0) + p.height));
  const lit = (color, emissive) => new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.85 });
  const stone = lit(0xe8ddc2, 0x39332a);
  const shade = lit(0x978d79, 0x1c1914);
  const glass = new THREE.MeshStandardMaterial({ color: 0x353c4c, roughness: 0.4, metalness: 0.3 });
  const spandrel = lit(0x6f6a62, 0x141210); // dunkler als die Pfeiler, damit die senkrechten Linien fuehren
  addBoxes(group, parts, stone);
  // Fassade je Richtung: axis laeuft die Wand entlang, normal zeigt hinaus
  for (const [axis, normal, size, depth] of [['x', 'z', 'width', 'depth'], ['z', 'x', 'depth', 'width']]) {
    for (const side of [-1, 1]) {
      const cuts = [...new Set(parts.flatMap((p) => [p[axis] - p[size] / 2, p[axis] + p[size] / 2]))].sort((a, b) => a - b);
      const [from, to] = [cuts[0], cuts.at(-1)];
      // vorderste Wand an der Stelle u
      const front = (u) => side * Math.max(...parts.filter((p) => Math.abs(u - p[axis]) <= p[size] / 2).map((p) => side * p[normal] + p[depth] / 2));
      const stepAt = (u) => {
        const rel = axis === 'x' ? Math.abs(u - (from + to) / 2) / ((to - from) / 2) : 1;
        return STEPS.find(([r]) => rel > r)?.[1] ?? height;
      };
      // Platte vor der Wand: Mitte u, Breite w, Hoehe y0 bis y1, steht out Meter vor
      const slab = (u, w, y0, y1, out, material, wall = front(u)) => {
        const box = new THREE.Mesh(new THREE.BoxGeometry(1, y1 - y0, 1), material);
        box.scale[axis] = w;
        box.scale[normal] = out + 0.2;
        box.position[axis] = u;
        box.position[normal] = wall + side * (out - 0.2) / 2;
        box.position.y = (y0 + y1) / 2;
        group.add(box);
      };
      for (let i = 1; i < cuts.length; i++) {
        const n = Math.max(1, Math.round((cuts[i] - cuts[i - 1]) / PIER_GAP));
        const w = (cuts[i] - cuts[i - 1]) / n;
        const wall = front((cuts[i] + cuts[i - 1]) / 2);
        for (let k = 0; k < n; k++) {
          const u = cuts[i - 1] + (k + 0.5) * w;
          const step = stepAt(u);
          slab(u, w * 0.5, 12, height - 5, 0.1, glass, wall); // Fensterstreifen
          for (const edge of [-1, 1]) { // Pfeiler, je zur Haelfte an beiden Raendern des Felds
            const e = u + edge * (w / 2 - w * 0.11);
            slab(e, w * 0.22, 0, Math.min(step, height), 0.4, stone, wall);
            if (step < height) slab(e, w * 0.22, step, height, 0.35, shade, wall);
          }
          if (step < height) slab(u, w, step - 1.5, step + 2, 0.45, stone, wall); // Gesims der Stufe
        }
        const [mid, len] = [(cuts[i] + cuts[i - 1]) / 2, cuts[i] - cuts[i - 1]];
        for (let y = 12; y < height - 5; y += STOREY) slab(mid, len, y, y + 1.2, 0.2, spandrel, wall); // Geschossbaender
        slab(mid, len, height - 5, height, 0.45, stone, wall); // Dachgesims
      }
    }
  }
  const crown = new THREE.Mesh(new THREE.BoxGeometry(main.width * 0.3, 10, main.depth * 0.5), glass); // Schriftband und Dachaufbau
  crown.position.set(main.x, height + 5, main.z);
  group.add(crown);
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Daily News Building (nyc1037546, 145 m, 1928, 220 E 42nd St; Task 116, 175, 208): weisse Backsteinpfeiler, dazwischen senkrechte Streifen
// aus dunklen Fenstern und rotbraunen Bruestungen. Kein Gesims: die Pfeiler enden etwas ueber dem Dach. An der 42nd Street (Norden) das
// hohe Relief-Feld mit Strahlenkranz ueber dem Eingang. Die gestuften Quader (city.js) sind die Huelle, nichts steht mehr als 0,5 m vor.
export const DAILY_NEWS = 'nyc1037546';

// UVs in Metern (glassBox): Achse 6 m (halb Pfeiler, halb Fensterstreifen), Geschoss 4 m
function newsMaterial() {
  const wall = '#f4efe2';
  const spandrel = '#9c4a30';
  if (!globalThis.document) return new THREE.MeshStandardMaterial({ color: spandrel, roughness: 0.8 }); // Tests ohne Browser
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = wall;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = spandrel; // Bruestung
  g.fillRect(16, 0, 32, 64);
  g.fillStyle = '#222a36'; // Fenster
  g.fillRect(16, 8, 32, 36);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / 6, 1 / 4);
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.8 });
}

const NEWS_ENTRY = { x: 851, width: 18, height: 26 }; // Relief-Feld an der Nordwand

export function createDailyNews(parts) {
  const group = new THREE.Group();
  const face = newsMaterial();
  const brick = new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.8 });
  const north = Math.min(...parts.map((p) => p.z - p.depth / 2));
  // liegt der Punkt vor der Wand in einem Nachbarteil, das mindestens so hoch ist, waere der Pfeiler eine Zacke mitten im Dach
  const roof = new THREE.MeshStandardMaterial({ color: 0x8f8a82, roughness: 0.9 });
  const covered = (p, x, z) => parts.some((q) => q !== p && q.height >= p.height && Math.abs(x - q.x) < q.width / 2 && Math.abs(z - q.z) < q.depth / 2);
  for (const p of parts) {
    group.add(glassBox(p, face));
    addBoxes(group, [{ x: p.x, z: p.z, width: p.width, depth: p.depth, base: p.height - 0.1, height: 0.2 }], roof); // glattes Dach statt gestreift
    for (const [axis, normal, size, depth] of [['x', 'z', 'width', 'depth'], ['z', 'x', 'depth', 'width']]) {
      for (const side of [-1, 1]) {
        const [from, to] = [p[axis] - p[size] / 2, p[axis] + p[size] / 2];
        const wall = p[normal] + side * p[depth] / 2;
        // Pfeiler auf dem Raster der Textur (alle 6 m), an den Kanten des Teils abgeschnitten
        for (let u = Math.floor(from / 6) * 6; u <= to + 1.2; u += 6) {
          const [lo, hi] = [Math.max(from, u - 1.2), Math.min(to, u + 1.2)];
          if (hi - lo < 0.3) continue;
          const at = { [axis]: (lo + hi) / 2, [normal]: wall + side * 0.2 };
          if (covered(p, at.x, at.z)) continue;
          const entry = axis === 'x' && wall === north && Math.abs(at.x - NEWS_ENTRY.x) < NEWS_ENTRY.width / 2 + 1.2;
          const base = entry ? NEWS_ENTRY.height : 0;
          addBoxes(group, [{ ...at, [size]: hi - lo, [depth]: 0.4, base, height: p.height + 0.45 - base }], brick);
        }
      }
    }
  }
  const lit = (color, emissive) => new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.7 });
  const [stone, bronze] = [lit(0xcdb27c, 0x5a4a2c), lit(0x4a3622, 0x000000)]; // der Stein leuchtet leicht: Nordwand liegt im Schatten
  const { x, width, height } = NEWS_ENTRY;
  addBoxes(group, [{ x, z: north - 0.1, width, depth: 0.2, height }], stone);
  addBoxes(group, [{ x, z: north - 0.25, width: 7, depth: 0.1, height: 8 }], bronze); // Tor
  for (let i = -3; i <= 3; i++) { // Strahlen der aufgehenden Sonne ueber dem Tor
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.8, 11, 0.1), bronze);
    const angle = i * 0.34;
    ray.position.set(x - Math.sin(angle) * 8.5, 7 + Math.cos(angle) * 8.5, north - 0.25);
    ray.rotation.z = angle;
    group.add(ray);
  }
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Metropolitan Life Tower (nyc1016741, 1909, 1 Madison Ave; Task 118, 171): weisser Marmorschaft mit Fensterreihen und vier Uhren,
// darueber ein Saeulengeschoss, ein gestuftes Pyramidendach und die goldene Laterne. Dach (-100 bis -111) und Laterne (-112, -113)
// sind eigene Quader (city.js) und mit dem Schaft die Huelle; Uhren, Saeulen und Gesimse stehen hoechstens 0,5 m vor.
// Task 226: die 12 Dach-Quader bleiben nur Physik, gezeichnet wird eine glatte Pyramide mit Fussgesims und Dachfenstern.
export const MET_LIFE = 'nyc1016741';
const MET_LOGGIA = [157, 175]; // Hoehe des Saeulengeschosses

// Heller Stein mit dunklen Fenstern; UVs in Metern (glassBox): Achse 3,25 m, Geschoss 5 m
function stoneMaterial(wall = '#f1ece0', glass = '#465266') {
  if (!globalThis.document) return new THREE.MeshStandardMaterial({ color: wall, roughness: 0.7 }); // Tests ohne Browser
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = wall;
  g.fillRect(0, 0, 32, 64);
  g.fillStyle = glass;
  g.fillRect(8, 14, 16, 38);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / 3.25, 1 / 5);
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.7 });
}

// Glatte Formen ueber gestuften Dach-Quadern (Task 225, 226): keine Quader-Form, eigene Pruefung in tests/landmarks.test.js
function smooth(group, geo, material, x, y, z) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.userData.smooth = true;
  group.add(mesh);
}
// Pyramidenstumpf mit rechteckigem Fuss und Deckel ([halbe Breite, halbe Tiefe]), jede Seite flach schattiert
function frustum(below, above, height) {
  const geo = new THREE.BoxGeometry(2, height, 2).toNonIndexed();
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, z] = p.getY(i) > 0 ? above : below;
    p.setXYZ(i, p.getX(i) * x, p.getY(i), p.getZ(i) * z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createMetLife(parts) {
  const group = new THREE.Group();
  const shaft = parts.reduce((a, b) => (b.width * b.depth > a.width * a.depth ? b : a));
  const marble = new THREE.MeshStandardMaterial({ color: 0xf1ece0, roughness: 0.7 });
  const roof = new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.7 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf0bc30, roughness: 0.35, metalness: 0.5, emissive: 0x7a5608 });
  const face = new THREE.MeshStandardMaterial({ color: 0xfff6dc, roughness: 0.5, emissive: 0x3a3320 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a3430, roughness: 0.6 });
  group.add(glassBox(shaft, stoneMaterial()));
  const lantern = (p) => p !== shaft && p.width <= 7;
  const steps = parts.filter((p) => p !== shaft && !lantern(p)).sort((a, b) => a.base - b.base);
  addBoxes(group, parts.filter(lantern), gold);
  const box = (w, h, d, x, y, z, material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    group.add(m);
  };
  const [first, last] = [steps[0], steps.at(-1)];
  const height = last.base + last.height - first.base;
  // um so viel wird jede Stufe je Seite schmaler; die Flaeche laeuft mitten zwischen Aussen- und Innenkante der Stufen
  const inset = ['width', 'depth'].map((k) => (first[k] - last[k]) / (steps.length - 1) / 2);
  const foot = [first.width / 2 + inset[0] / 2, first.depth / 2 + inset[1] / 2];
  const head = foot.map((half, i) => half - inset[i] * steps.length);
  smooth(group, frustum(foot, head, height), roof, first.x, first.base + height / 2, first.z);
  box(first.width + 0.9, 0.8, first.depth + 0.9, first.x, first.base + 0.4, first.z, marble); // Gesims am Fuss
  // Dachfenster: unten drei, darueber zwei je Seite; heller Rahmen mit Giebelchen und dunkler Scheibe. Jedes ist so hoch wie eine
  // Quader-Stufe (1,5 m) und beginnt an einer, so bleibt es hoechstens 0,5 m vor der Physik.
  for (const [up, offsets] of [[3, [-4.5, 0, 4.5]], [9, [-2.5, 2.5]]]) {
    const half = foot.map((f, i) => f - (inset[i] * up) / first.height); // Dachflaeche am Fensterfuss
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const t of offsets) {
      const turn = Math.atan2(dx, dz);
      const out = (dx ? half[0] : half[1]) - 0.55; // 1,2 m tief: Front knapp vor der Dachflaeche, hinten im Dach
      const [x, y, z] = [first.x + dx * out + dz * t, first.base + up, first.z + dz * out + dx * t];
      const piece = (geo, material, h, forward) => {
        smooth(group, geo, material, x + dx * forward, y + h, z + dz * forward);
        group.children.at(-1).rotation.y = turn;
      };
      piece(new THREE.BoxGeometry(1.6, 1.1, 1.2), marble, 0.55, 0);
      piece(frustum([1, 0.6], [0, 0.6], 0.4), marble, 1.3, 0);
      piece(new THREE.BoxGeometry(1, 0.85, 0.06), dark, 0.55, 0.62);
    }
  }
  const [low, high] = MET_LOGGIA;
  // Saeulengeschoss: dunkle Nische rundum, davor helle Saeulen
  box(shaft.width + 0.3, high - low, shaft.depth + 0.3, shaft.x, (low + high) / 2, shaft.z, dark);
  for (const [along, across, turned] of [[shaft.width, shaft.depth, false], [shaft.depth, shaft.width, true]]) {
    const count = 5;
    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1) - 0.5) * (along - 1.6);
      for (const side of [-1, 1]) {
        const out = side * (across / 2 - 0.15);
        box(1.2, high - low, 1.2, shaft.x + (turned ? out : t), (low + high) / 2, shaft.z + (turned ? t : out), marble);
      }
    }
  }
  // Gesimse unter und ueber den Saeulen und an der Dachkante
  for (const y of [low - 0.6, high + 0.6, shaft.height - 0.5]) box(shaft.width + 1, 1.2, shaft.depth + 1, shaft.x, y, shaft.z, marble);
  const y = (shaft.base ?? 0) + shaft.height * 0.78; // Uhren ueber dem Hauptschaft
  const R = 5;
  for (const [dx, dz, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) {
    const half = (dx ? shaft.width : shaft.depth) / 2;
    const clock = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.3, 24), face);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.7, R + 0.7, 0.2, 24), dark);
    for (const m of [disc, rim]) m.rotation.x = Math.PI / 2;
    rim.position.z = -0.05;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.5, R * 0.8, 0.1), dark);
    hand.position.set(0, R * 0.35, 0.2);
    const hand2 = new THREE.Mesh(new THREE.BoxGeometry(R * 0.6, 0.5, 0.1), dark);
    hand2.position.set(R * 0.25, 0, 0.2);
    clock.add(rim, disc, hand, hand2);
    clock.rotation.y = ry;
    clock.position.set(shaft.x + dx * (half + 0.15), y, shaft.z + dz * (half + 0.15));
    group.add(clock);
  }
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// New York Life Building (nyc1016880, 1928, 51 Madison Ave; Task 118, 174): heller Kalksteinblock mit Fensterreihen, zwei Ruecksprung-Stufen
// und darauf die spitze goldene Pyramide. Stufen (-100, -101) und Pyramide (ab -102) sind eigene Quader (city.js); Gesimse stehen 0,4 m vor.
// Task 225: die 16 Pyramiden-Quader bleiben nur Physik, gezeichnet wird eine glatte Pyramide, hoechstens 0,5 m neben den Stufenkanten.
// Die Tuermchen an den Ecken der oberen Steinstufe (-101) sind reiner Schmuck ohne Quader.
export const NY_LIFE = 'nyc1016880';

const isCrown = (p) => Number(p.id.split('-').at(-1)) >= 100; // Aufsatz-Quader (city.js)

export function createNyLife(parts) {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xd9d0bb, roughness: 0.8 });
  const windows = stoneMaterial('#d9d0bb', '#43424c');
  const gold = new THREE.MeshStandardMaterial({ color: 0xf0bc30, roughness: 0.35, metalness: 0.5, emissive: 0x7a5608 });
  const isGold = (p) => Number(p.id.split('-').at(-1)) >= 102;
  const gilded = parts.filter(isGold).sort((a, b) => a.base - b.base);
  const [steps, tip] = [gilded.slice(0, -1), gilded.at(-1)]; // die letzte ist die schlanke Spitze
  addBoxes(group, [tip], gold);
  for (const p of parts.filter((q) => !isGold(q))) {
    group.add(glassBox(p, windows));
    if (p.depth > 2) addBoxes(group, [{ ...p, width: p.width + 0.8, depth: p.depth + 0.8, base: (p.base ?? 0) + p.height - 1.5, height: 1.6 }], stone);
  }
  const [first, last] = [steps[0], steps.at(-1)];
  const height = last.base + last.height - first.base;
  const inset = (first.width - last.width) / (steps.length - 1); // um so viel wird jede Stufe schmaler
  const half = first.width / 2 + inset / 4; // Mitte zwischen Aussen- und Innenkante der Stufen
  const head = half - (inset / 2) * steps.length;
  smooth(group, frustum([half, half], [head, head], height), gold, first.x, first.base + height / 2, first.z);
  const ledge = parts.find((p) => p.id.endsWith('-101'));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const [x, z] = [ledge.x + sx * (ledge.width / 2 - 1.5), ledge.z + sz * (ledge.depth / 2 - 1.5)];
    smooth(group, new THREE.BoxGeometry(2.4, 3, 2.4), stone, x, ledge.base + ledge.height + 1.5, z);
    smooth(group, frustum([1.2, 1.2], [0, 0], 4), gold, x, ledge.base + ledge.height + 5, z);
  }
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Bank of America Tower (nyc1087268, 2009, 1 Bryant Park; Task 119): Glasturm mit Kristallkrone und langer Nadel. Die Krone besteht aus
// eigenen Quadern (-100 bis -103, siehe city.js), die letzte ist die Nadel. Die Quader bleiben die gezeichnete Form (Huelle = Physik);
// die schraegen Kristallflaechen sind deshalb aufgesetzt (Task 167): helle und dunkle Dreiecke 0,2 m vor der Wand, mit weissen Graten.
// Am Westende ragen ueber den Dachrand Glasschirme mit schraeger Oberkante (-110 ff., Task 216).
export const BOA = 'nyc1087268';

// Quader mit Texturkoordinaten in Metern, damit das Glasraster auf jeder Wand gleich gross ist
function glassBox(p, material) {
  const geo = new THREE.BoxGeometry(p.width, p.height, p.depth);
  const { position, normal, uv } = geo.attributes;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, Math.abs(normal.getX(i)) > 0.5 ? position.getZ(i) + p.z : position.getX(i) + p.x, position.getY(i) + (p.base ?? 0) + p.height / 2);
  }
  const box = new THREE.Mesh(geo, material);
  box.position.set(p.x, (p.base ?? 0) + p.height / 2, p.z);
  return box;
}

export function createBankOfAmerica(parts) {
  const group = new THREE.Group();
  const glass = glassMaterial('#8fbdd8', '#d8ecf6');
  const light = glassMaterial('#d3eefb', '#ffffff');
  const deep = glassMaterial('#3f6f96', '#86abc8');
  const steel = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.5, roughness: 0.25, emissive: 0x6a747c });
  const needle = parts.find((p) => p.id.endsWith('-103'));
  for (const p of parts.filter((q) => q !== needle && !q.screen)) group.add(glassBox(p, glass));
  if (needle) addBoxes(group, [needle], steel);
  // Glasschirme (Task 216): Quader mit schraeger Oberkante, weisse Kante oben und Sprossen an den Stoessen
  for (const p of parts.filter((q) => q.screen)) {
    const alongX = p.width > p.depth;
    const mesh = glassBox(p, light);
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0) pos.setY(i, p.screen[(alongX ? pos.getX(i) : pos.getZ(i)) > 0 ? 1 : 0] - p.height / 2);
    }
    mesh.geometry.computeVertexNormals();
    group.add(mesh);
    const end = (k) => [p.x + (alongX ? ((k - 0.5) * p.width) : 0), p.base + p.screen[k], p.z + (alongX ? 0 : (k - 0.5) * p.depth)];
    group.add(strut(end(0), end(1), 0.45, steel));
    const [x, y, z] = end(0);
    group.add(strut([x, p.base, z], [x, y, z], 0.25, steel));
  }

  const body = parts.filter((p) => !isCrown(p));
  const roof = Math.max(...body.map((p) => (p.base ?? 0) + p.height));
  const OUT = 0.2;
  // Der Grundriss hat schmale Vorspruenge: jede Seite nimmt den Quader, der dort am weitesten aussen steht
  const edges = body.map((p) => ({ x0: p.x - p.width / 2, x1: p.x + p.width / 2, z0: p.z - p.depth / 2, z1: p.z + p.depth / 2 }));
  const outermost = (key, sign) => edges.reduce((m, e) => (sign * (e[key] - m[key]) > 0.01 || (Math.abs(e[key] - m[key]) <= 0.01 && e.x1 - e.x0 + e.z1 - e.z0 > m.x1 - m.x0 + m.z1 - m.z0) ? e : m));
  const [s, e, n, w] = [outermost('z1', 1), outermost('x1', 1), outermost('z0', -1), outermost('x0', -1)];
  // je Wand: Anfang und Ende [x, z], von aussen gesehen links nach rechts
  const walls = [[[s.x0, s.z1 + OUT], [s.x1, s.z1 + OUT]], [[e.x1 + OUT, e.z1], [e.x1 + OUT, e.z0]], [[n.x1, n.z0 - OUT], [n.x0, n.z0 - OUT]], [[w.x0 - OUT, w.z0], [w.x0 - OUT, w.z1]]];
  walls.forEach(([a, b], i) => {
    // Punkt auf der Wand: u 0 (links) bis 1 (rechts), Hoehe y
    const at = (u, y) => [a[0] + (b[0] - a[0]) * u, y, a[1] + (b[1] - a[1]) * u];
    const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const facet = (corners, material) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(([u, y]) => at(u, y)), 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(corners.flatMap(([u, y]) => [u * width, y]), 2));
      geo.computeVertexNormals();
      group.add(new THREE.Mesh(geo, material));
    };
    const peak = i % 2 ? 0.3 : 0.7; // Spitze der Facetten abwechselnd links und rechts
    const side = peak < 0.5 ? 0 : 1; // die naehere Kante
    facet([[side, 0], [1 - side, 0], [peak, roof]].sort((p, q) => p[0] - q[0]), deep); // grosses dunkles Dreieck von unten
    facet([[1 - side, roof * 0.25], [peak, roof], [1 - side, roof]].sort((p, q) => p[0] - q[0] || p[1] - q[1]), light); // helles Dreieck bis zur Dachkante
    for (const [from, to] of [[[side, 0], [peak, roof]], [[1 - side, 0], [peak, roof]], [[1 - side, roof * 0.25], [peak, roof]]]) {
      group.add(strut(at(from[0], from[1]), at(to[0], to[1]), 0.28, steel)); // Grat
    }
  });
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// New Yorker Hotel (nyc1013561, 1930, 8th Avenue/34th Street; Task 125, 173, 206): heller Art-deco-Turm in Stufen mit Pfeilerstreifen,
// rotbraunen Kanten und der roten Leuchtschrift ueber dem Dach. Schaftstufen (-0 bis -2) und Dachstufen (-100 bis -103) sind eigene
// Quader (siehe city.js); die zweite Dachstufe (-101) traegt den Schriftzug "NEW YORKER".
export const NEW_YORKER = 'nyc1013561';

export function createNewYorker(parts) {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xcfc3a8, roughness: 0.8 });
  const windows = stoneMaterial('#cfc3a8', '#3d3a40');
  const pier = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.7 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xa6472c, roughness: 0.6 });
  const sign = signMaterial();
  for (const p of parts) {
    if (p.id.endsWith('-101')) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(p.width, p.height, p.depth), [sign, sign, stone, stone, sign, sign]);
      box.position.set(p.x, p.base + p.height / 2, p.z);
      group.add(box);
    } else if (p.width <= 3) addBoxes(group, [p], stone); // Nadel
    else {
      group.add(glassBox(p, windows));
      const base = p.base ?? 0;
      addBoxes(group, piers(p), pier);
      // rotbraunes Band an jeder Dachkante, damit sich die Stufen abheben
      addBoxes(group, [{ ...p, width: p.width + 0.9, depth: p.depth + 0.9, base: base + p.height - 2.5, height: 2.6 }], trim);
    }
  }
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Pfeilerstreifen vor allen vier Waenden, 0,4 m vor: an jeder zweiten Fensterachse (Raster 3,25 m in Weltkoordinaten, siehe
// stoneMaterial und glassBox), dazu breitere Eckpfeiler.
function piers(p, step = 6.5, thick = 0.9) {
  const { x, z, width, depth, height, base = 0 } = p;
  const strips = [];
  const along = (center, length) => {
    const [from, to] = [center - length / 2, center + length / 2];
    const list = [[from + 1, 2], [to - 1, 2]];
    for (let u = Math.ceil((from + 3) / step) * step; u <= to - 3; u += step) list.push([u, thick]);
    return list;
  };
  for (const side of [-1, 1]) {
    for (const [u, w] of along(x, width)) strips.push({ x: u, z: z + side * (depth / 2 + 0.2), width: w, depth: 0.4, base, height });
    for (const [u, w] of along(z, depth)) strips.push({ x: x + side * (width / 2 + 0.2), z: u, width: 0.4, depth: w, base, height });
  }
  return strips;
}

// Rote Leuchtschrift in zwei Zeilen, damit die Buchstaben gross bleiben; ohne Licht und Dunst, damit sie vom ESB leuchtet
function signMaterial() {
  if (!globalThis.document) return new THREE.MeshBasicMaterial({ color: 0xff2a24, fog: false }); // Tests ohne Browser
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#2b1414';
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = g.strokeStyle = '#ff2a24';
  g.lineWidth = 10;
  g.strokeRect(5, 5, 502, 246);
  g.font = 'bold 128px Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 5;
  for (const [word, y] of [['NEW', 72], ['YORKER', 190]]) {
    g.fillText(word, 256, y, 476);
    g.strokeText(word, 256, y, 476);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map, fog: false });
}

// The Spiral (66 Hudson Boulevard, nyc1090122, 314 m = 1031 ft; Task 148, 172): Terrassen mit Gruen winden sich um den Turm nach oben.
// Dunkles Glas mit Raster (genau die Quader), davor eine Treppe aus Terrassen: je Stufe eine helle Deckenkante und Gruen darauf,
// hoechstens 0,5 m vor der Wand; alles ohne Dunst, damit man es vom ESB (1,4 km) erkennt.
export const SPIRAL = 'nyc1090122';

export function createSpiral(parts) {
  const group = new THREE.Group();
  const glass = glassMaterial('#16263c', '#56789c');
  const green = new THREE.MeshStandardMaterial({ color: 0x7ee04a, roughness: 0.8, emissive: 0x3f8a1e, fog: false });
  const slab = new THREE.MeshStandardMaterial({ color: 0xe8ecf0, roughness: 0.6, emissive: 0x30343a, fog: false });
  glass.fog = false;
  for (const p of parts) group.add(glassBox(p, glass));
  const height = Math.max(...parts.map((p) => (p.base ?? 0) + p.height));
  // Der Grundriss hat 1 m tiefe Stufen: jedes Wandstueck nimmt die Kante des Quaders, der dort aussen steht
  const edge = (n) => {
    const p = parts.find((q) => q.id === `${SPIRAL}-${n}`);
    return { x0: p.x - p.width / 2, x1: p.x + p.width / 2, z0: p.z - p.depth / 2, z1: p.z + p.depth / 2 };
  };
  const north = edge(2);
  const main = edge(3);
  const south = edge(4);
  // Umlauf Ost, Nord, West, Sued: [Anfang x, z, Ende x, z, Richtung nach aussen x, z]
  const walls = [
    [main.x1, main.z1, main.x1, main.z0, 1, 0],
    [main.x1, north.z0, north.x0, north.z0, 0, -1],
    [north.x0, main.z0, main.x0, main.z0, 0, -1],
    [main.x0, main.z0, main.x0, main.z1, -1, 0],
    [main.x0, main.z1, south.x0, main.z1, 0, 1],
    [south.x0, south.z1, main.x1, south.z1, 0, 1],
  ];
  const STEP = 12; // m Breite einer Terrasse (hoechstens)
  const SLOPE = 1 / 3; // Anstieg je m Umlauf: rund 97 m je Runde
  const GREEN = 9; // m hoch
  const SLAB = 1.2; // m Deckenkante
  let y = 40;
  for (let i = 0; ; i = (i + 1) % walls.length) {
    const [ax, az, bx, bz, nx, nz] = walls[i];
    const length = Math.hypot(bx - ax, bz - az);
    const count = Math.ceil(length / STEP);
    const width = length / count;
    for (let k = 0; k < count; k++, y += width * SLOPE) {
      if (y + SLAB + GREEN > height) {
        group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
        return group;
      }
      const t = (k + 0.5) / count;
      const x = ax + (bx - ax) * t + nx * 0.2;
      const z = az + (bz - az) * t + nz * 0.2;
      const along = width + 0.5; // etwas ueberlappen, damit an den Ecken keine Luecke bleibt
      for (const [from, h, material] of [[y, SLAB, slab], [y + SLAB, GREEN, green]]) {
        const out = material === slab ? 0.55 : 0.4; // die Deckenkante steht etwas weiter vor
        const m = new THREE.Mesh(new THREE.BoxGeometry(nx ? out : along, h, nx ? along : out), material);
        m.position.set(x, from + h / 2, z);
        group.add(m);
      }
    }
  }
}

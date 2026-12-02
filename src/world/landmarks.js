// Wahrzeichen-Details (Variante b, ?wahrzeichen=a fuer schlicht): nur Grafik ueber den Quadern aus data/landmarks/.
// Chrysler Building: Krone aus gestaffelten silbernen Boegen (Sonnenstrahl-Muster) mit Spitze bis 319 m.
import * as THREE from 'three';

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
    // je Seite gestaffelte Boegen, dazwischen dunkle Dreiecksfenster (als schmale Boegen angedeutet)
    for (let side = 0; side < 4; side++) {
      const angle = (side * Math.PI) / 2;
      const half = (side % 2 ? p.width : p.depth) / 2 + 0.25;
      const across = side % 2 ? p.depth : p.width;
      for (let k = 0; k < ARCHES; k++) {
        const outer = (across / 2) * (1 - k * 0.22);
        const rim = new THREE.Mesh(arch(outer, outer * 0.82), k % 2 ? windows : metal);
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
  // Leuchtband: die Stufen ab 290 m als warm leuchtende Huelle, etwas groesser als die Quader
  const glow = new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffd27a, emissiveIntensity: 0.9, roughness: 0.5 });
  for (const p of parts.filter((q) => (q.base ?? 0) < ANTENNA_FROM && (q.base ?? 0) + q.height > GLOW_FROM)) {
    const from = Math.max(GLOW_FROM, p.base ?? 0);
    const to = (p.base ?? 0) + p.height;
    const shell = new THREE.Mesh(new THREE.BoxGeometry(p.width + 0.4, to - from, p.depth + 0.4), glow);
    shell.position.set(p.x, (from + to) / 2, p.z);
    group.add(shell);
  }
  group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  return group;
}

// Strassenlampen als leuchtende Punkte (keine echten Lichtquellen: Tausende davon waeren zu teuer).
// Standorte aus den Gebaeuden: freie Flaeche, die nahe an einer Fassade liegt, ist Buergersteig.
import * as THREE from 'three';

const CELL = 2; // m, Raster fuer die Belegung
const STEP = 18; // m, Abstand der Pruefpunkte (etwa Lampenabstand)
const NEAR = 4; // m, so nah muss eine Fassade sein
const CLEAR = 2; // m, so viel Abstand halten Lampen von Fassaden
const HEIGHT = 7; // m, Hoehe der Leuchte

// Reine Funktion: Lampenstandorte [{ x, z }] fuer Gebaeude auf einem Boden der Kantenlaenge size
export function lampPositions(buildings, size) {
  const n = Math.ceil(size / CELL);
  const half = size / 2;
  const occupied = new Uint8Array(n * n);
  const idx = (x, z) => Math.floor((z + half) / CELL) * n + Math.floor((x + half) / CELL);
  for (const b of buildings) {
    if ((b.base ?? 0) > 0) continue; // nur was am Boden steht
    for (let x = b.x - b.width / 2; x < b.x + b.width / 2; x += CELL) {
      for (let z = b.z - b.depth / 2; z < b.z + b.depth / 2; z += CELL) {
        if (Math.abs(x) < half && Math.abs(z) < half) occupied[idx(x, z)] = 1;
      }
    }
  }
  const anyWithin = (x, z, r) => {
    for (let dx = -r; dx <= r; dx += CELL) {
      for (let dz = -r; dz <= r; dz += CELL) {
        const px = x + dx, pz = z + dz;
        if (Math.abs(px) < half && Math.abs(pz) < half && occupied[idx(px, pz)]) return true;
      }
    }
    return false;
  };
  const out = [];
  for (let x = -half + STEP / 2; x < half; x += STEP) {
    for (let z = -half + STEP / 2; z < half; z += STEP) {
      if (!anyWithin(x, z, CLEAR) && anyWithin(x, z, NEAR + CLEAR)) out.push({ x, z });
    }
  }
  return out;
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.2, 'rgba(255,230,180,0.8)');
  grad.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createLamps(buildings, size) {
  const list = lampPositions(buildings, size);
  const pos = new Float32Array(list.length * 3);
  list.forEach((p, i) => pos.set([p.x, HEIGHT, p.z], i * 3));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const material = new THREE.PointsMaterial({
    map: glowTexture(), color: 0xffd9a8, size: 9, sizeAttenuation: true,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geometry, material);
}

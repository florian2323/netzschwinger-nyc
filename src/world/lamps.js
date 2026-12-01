// Strassenlampen als leuchtende Punkte (keine echten Lichtquellen: Tausende davon waeren zu teuer).
// Standorte aus den Gebaeuden: freie Flaeche, die nahe an einer Fassade liegt, ist Buergersteig.
import * as THREE from 'three';

const CELL = 2; // m, Raster fuer die Belegung
const STEP = 18; // m, Abstand der Pruefpunkte (etwa Lampenabstand)
const NEAR = 4; // m, so nah muss eine Fassade sein
const CLEAR = 2; // m, so viel Abstand halten Lampen von Fassaden
const HEIGHT = 7; // m, Hoehe der Leuchte

// Reine Funktion: Lampenstandorte [{ x, z }] fuer Gebaeude auf dem Boden g = { minX, maxX, minZ, maxZ }
export function lampPositions(buildings, g) {
  const nx = Math.ceil((g.maxX - g.minX) / CELL);
  const nz = Math.ceil((g.maxZ - g.minZ) / CELL);
  const occupied = new Uint8Array(nx * nz);
  const onGround = (x, z) => x >= g.minX && x < g.maxX && z >= g.minZ && z < g.maxZ;
  const idx = (x, z) => Math.floor((z - g.minZ) / CELL) * nx + Math.floor((x - g.minX) / CELL);
  for (const b of buildings) {
    if ((b.base ?? 0) > 0) continue; // nur was am Boden steht
    for (let x = b.x - b.width / 2; x < b.x + b.width / 2; x += CELL) {
      for (let z = b.z - b.depth / 2; z < b.z + b.depth / 2; z += CELL) {
        if (onGround(x, z)) occupied[idx(x, z)] = 1;
      }
    }
  }
  const anyWithin = (x, z, r) => {
    for (let dx = -r; dx <= r; dx += CELL) {
      for (let dz = -r; dz <= r; dz += CELL) {
        const px = x + dx, pz = z + dz;
        if (onGround(px, pz) && occupied[idx(px, pz)]) return true;
      }
    }
    return false;
  };
  const out = [];
  for (let x = g.minX + STEP / 2; x < g.maxX; x += STEP) {
    for (let z = g.minZ + STEP / 2; z < g.maxZ; z += STEP) {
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

export function createLamps(buildings, g) {
  const list = lampPositions(buildings, g);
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

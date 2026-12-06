// Central Park und seine Wasserflächen als Farbfläche auf dem Boden. Das Luftbild zeigt den Park schon, aber der Dunst
// (sky.js) löscht ihn auf 3 bis 6 km aus. Diese Fläche blendet sich erst ab 1,8 km ein und deckt ihn dort sichtbar ab;
// nah bleibt das Luftbild. Grenzen und Teiche aus Breite/Länge geschätzt (Task 112), rechtwinklig im Straßenraster.
import * as THREE from 'three';

export const PARK = { minX: -783, maxX: 40, minZ: -6240, maxZ: -2065 };
export const PARK_WATER = [ // Ellipsen: Mitte, Halbachsen (x, z)
  { x: -313, z: -4538, rx: 270, rz: 400 }, // Reservoir (rund 0,34 km², geschätzt)
  { x: -452, z: -3329, rx: 70, rz: 150 }, // The Lake (geschätzt)
];
const FADE_FROM = 1800; // m
const FADE_TO = 3000; // m

function material(color) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: { color: { value: new THREE.Color(color) } },
    vertexShader: 'varying float vDist; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vDist = length(mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform vec3 color; varying float vDist;
      void main() { gl_FragColor = vec4(color, 0.9 * smoothstep(${FADE_FROM}.0, ${FADE_TO}.0, vDist));
        #include <colorspace_fragment>
      }`,
  });
}

export function createPark() {
  const group = new THREE.Group();
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(PARK.maxX - PARK.minX, PARK.maxZ - PARK.minZ), material(0x4f8a45));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set((PARK.minX + PARK.maxX) / 2, 0.2, (PARK.minZ + PARK.maxZ) / 2);
  group.add(lawn);
  const water = material(0x3f78a8);
  for (const w of PARK_WATER) {
    const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 40), water);
    pond.rotation.x = -Math.PI / 2;
    pond.scale.set(w.rx, w.rz, 1); // vor dem Kippen: y wird zu -z
    pond.position.set(w.x, 0.3, w.z);
    pond.renderOrder = 1;
    group.add(pond);
  }
  return group;
}

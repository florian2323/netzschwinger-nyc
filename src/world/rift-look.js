// Aussehen des Risses (game/rift.js): ein zackiger Spalt in Comic-Farben, der sich zur Kamera dreht.
// Ruhig (Florian 2026-12-07: die zuckende erste Fassung machte Kopfschmerzen beim Hinsehen): feste Form, Raender schwellen
// langsam, breite weiche Farbuebergaenge, Tuschekante nur aussen, Kante geglaettet.
import * as THREE from 'three';
import { RIFT_HEIGHT, RIFT_WIDTH } from '../game/rift.js';

const fragment = /* glsl */ `
uniform float time;
varying vec2 vUv;
float hash(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  float y = vUv.y * 9.0;
  float zig = mix(hash(floor(y)), hash(floor(y) + 1.0), fract(y)) - 0.5; // feste Zacken, gerade Stuecke dazwischen
  float taper = sin(vUv.y * 3.14159);
  float breathe = 1.0 + 0.12 * sin(time * 2.2 + vUv.y * 4.0); // langsam, etwa alle 3 s
  float d = abs(vUv.x - 0.5 - zig * 0.18 * taper);
  float w = 0.27 * taper * breathe;
  float t = d / max(w, 0.001);
  float aa = fwidth(t) * 1.5;
  float alpha = 1.0 - smoothstep(1.0 - aa, 1.0, t);
  if (alpha <= 0.0) discard;
  vec3 c = mix(vec3(1.0, 0.95, 0.55), vec3(1.0, 0.2, 0.6), smoothstep(0.15, 0.55, t)); // gelb -> magenta
  c = mix(c, vec3(0.2, 0.85, 1.0), smoothstep(0.55, 0.85, t));                       // -> cyan
  c = mix(c, vec3(0.08, 0.05, 0.12), smoothstep(0.88, 0.95, t));                     // Tuschekante aussen
  gl_FragColor = vec4(c, alpha);
}
`;

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

export function createRiftLook(spot) {
  const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, transparent: true, uniforms: { time: { value: 0 } }, side: THREE.DoubleSide, fog: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(RIFT_WIDTH, RIFT_HEIGHT), material);
  mesh.position.set(spot.x, spot.y, spot.z);
  mesh.visible = false;
  return {
    mesh,
    update(camera, seconds) {
      material.uniforms.time.value = seconds;
      mesh.rotation.y = Math.atan2(camera.position.x - spot.x, camera.position.z - spot.z); // nur um die Hochachse zur Kamera
    },
  };
}

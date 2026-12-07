// Aussehen des Risses (game/rift.js): ein zackiger, flimmernder Spalt in Comic-Farben, der sich zur Kamera dreht.
import * as THREE from 'three';
import { RIFT_HEIGHT, RIFT_WIDTH } from '../game/rift.js';

const fragment = /* glsl */ `
uniform float time;
varying vec2 vUv;
float hash(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  float y = vUv.y;
  float row = floor(y * 22.0 + floor(time * 10.0) * 7.0); // ruckelt wie gezeichnet, 10 Bilder je Sekunde
  float zig = (hash(row) - 0.5) * 0.22; // zackige Mittellinie
  float taper = sin(y * 3.14159); // oben und unten spitz
  float d = abs(vUv.x - 0.5 - zig * taper);
  float w = 0.26 * taper;
  if (d > w) discard;
  float t = d / max(w, 0.001);
  vec3 core = vec3(1.0, 0.95, 0.4);       // gelb innen
  vec3 mid = vec3(1.0, 0.15, 0.6);        // magenta
  vec3 rim = vec3(0.1, 0.9, 1.0);         // cyan aussen
  vec3 c = t < 0.35 ? core : (t < 0.75 ? mid : rim);
  if (t > 0.92) c = vec3(0.05, 0.03, 0.08); // Tuschekante
  gl_FragColor = vec4(c, 1.0);
}
`;

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

export function createRiftLook(spot) {
  const material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { time: { value: 0 } }, side: THREE.DoubleSide, fog: false });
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

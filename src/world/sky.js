// Tageslicht: Himmel mit Farbverlauf und Sonne, Dunst in der Ferne, Sonnenlicht.
// Varianten zum Vergleichen ueber die Adresse (?licht=abend|morgen|mittag); Geschmack entscheidet Florian.
import * as THREE from 'three';

export const LIGHTS = {
  // Abendrot: Sonne tief im Westen, etwa 9 Grad hoch (tiefer: fast alles im Schatten)
  abend: { sun: [-1, 0.18, -0.6], horizon: 0xf08a5d, middle: 0x9c4f7c, zenith: 0x1e2457, sunColor: 0xffd27a,
    light: [0xffa860, 3], sky: [0x9a8cc8, 0x4a3a40, 1.8], windows: 1 },
  // Morgen: Sonne flach im Osten ueber dem East River, kuehler Pfirsich und helles Blau
  morgen: { sun: [1, 0.22, 0.3], horizon: 0xffc08f, middle: 0xa6b4d6, zenith: 0x3f5f9c, sunColor: 0xfff0c8,
    light: [0xffd2a0, 2.8], sky: [0xb4c4e4, 0x5a5050, 1.7], windows: 0.35 },
  // Mittag: Sonne hoch im Sueden, blauer Himmel, kurze Schatten, Fenster kaum erleuchtet
  mittag: { sun: [-0.3, 1.1, 0.5], horizon: 0xd4e4f0, middle: 0x8fb6e0, zenith: 0x3a6cba, sunColor: 0xfffbea,
    light: [0xfff4e4, 3], sky: [0xc4dcff, 0x6a625a, 1.4], windows: 0.1 },
};
export function lightFromUrl() {
  const key = new URLSearchParams(globalThis.location?.search ?? '').get('licht');
  return LIGHTS[key] ? key : 'abend';
}
export const LIGHT = LIGHTS[lightFromUrl()];

export const SUN_DIRECTION = new THREE.Vector3(...LIGHT.sun).normalize();
export const HORIZON = new THREE.Color(LIGHT.horizon); // am Horizont
export const MIDDLE = new THREE.Color(LIGHT.middle); // darueber
export const ZENITH = new THREE.Color(LIGHT.zenith); // oben
export const SUN_COLOR = new THREE.Color(LIGHT.sunColor);

// Dunst in der Ferne, Varianten zum Vergleichen ueber die Adresse (?dunst=a|b|c); Geschmack entscheidet Florian.
const FOG_COLOR = HORIZON.clone().lerp(MIDDLE, 0.3);
export const HAZES = {
  a: { name: 'wie bisher', fog: (r) => new THREE.Fog(FOG_COLOR, r * 0.15, r * 0.9) }, // 600 bis 3600 m
  b: { name: 'frueher Dunst', fog: () => new THREE.Fog(FOG_COLOR, 200, 2400) },
  c: { name: 'warmer Abenddunst', fog: () => new THREE.FogExp2(HORIZON.clone().lerp(MIDDLE, 0.15), 0.0006) }, // 1 km: 30 %, 2 km: 76 %
};
export function hazeFromUrl() {
  const key = new URLSearchParams(globalThis.location?.search ?? '').get('dunst');
  return HAZES[key] ? key : 'a';
}

export function createSky(scene, radius, haze = 'a') {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      horizon: { value: HORIZON },
      middle: { value: MIDDLE },
      zenith: { value: ZENITH },
      sunColor: { value: SUN_COLOR },
      sunDirection: { value: SUN_DIRECTION },
    },
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 horizon, middle, zenith, sunColor, sunDirection;
      varying vec3 vDirection;
      void main() {
        float h = max(vDirection.y, 0.0);
        float facing = dot(normalize(vDirection.xz), normalize(sunDirection.xz)) * 0.5 + 0.5; // 1 zur Sonne, 0 abgewandt
        vec3 color = mix(mix(middle, horizon, facing), middle, smoothstep(0.0, 0.18, h));
        color *= 1.0 - 0.5 * smoothstep(0.0, -0.2, vDirection.y); // unter dem Horizont dunkler
        color = mix(color, zenith, smoothstep(0.18, 0.7, h));
        float sun = max(dot(normalize(vDirection), sunDirection), 0.0);
        color += sunColor * (pow(sun, 16.0) * 0.35 + smoothstep(0.9996, 0.9999, sun)); // Schein und Scheibe
        gl_FragColor = vec4(color, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), material);
  sky.renderOrder = -1;
  scene.add(sky);

  scene.fog = HAZES[haze].fog(radius);
  scene.add(new THREE.HemisphereLight(...LIGHT.sky)); // Licht vom Himmel; hell genug, dass Schattenseiten lesbar bleiben
  const sun = new THREE.DirectionalLight(...LIGHT.light);
  sun.position.copy(SUN_DIRECTION).multiplyScalar(1000);
  scene.add(sun, sun.target);
  addShadows(sun);
  return { sky, sun };
}

// Schatten der Sonne: Schattenkarte ueber SHADOW_HALF um die Kamera, wandert mit (followSun).
const SHADOW_HALF = 400; // m
const SHADOW_SIZE = 2048; // Pixel, also etwa 0,4 m je Pixel (4096 machte das Spiel ruckelig)
const SHADOW_MOVE = 25; // m: erst so weit bewegt, wird die Schattenkarte neu gerechnet
const SHADOW_DEPTH = 6000; // m entlang des Lichts: auch weit entfernte Tuerme werfen noch Schatten
function addShadows(sun) {
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
  Object.assign(sun.shadow.camera, { left: -SHADOW_HALF, right: SHADOW_HALF, top: SHADOW_HALF, bottom: -SHADOW_HALF, near: 1, far: SHADOW_DEPTH });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.5;
}

// Sonne und Schattenkarte folgen der Kamera in Spruengen von SHADOW_MOVE; true, wenn die Karte neu gerechnet werden muss
export function followSun(sun, at) {
  const x = Math.round(at.x / SHADOW_MOVE) * SHADOW_MOVE;
  const z = Math.round(at.z / SHADOW_MOVE) * SHADOW_MOVE;
  if (sun.target.position.x === x && sun.target.position.z === z && sun.userData.placed) return false;
  sun.userData.placed = true;
  sun.target.position.set(x, 0, z);
  sun.position.set(x, 0, z).addScaledVector(SUN_DIRECTION, SHADOW_DEPTH / 2);
  sun.target.updateMatrixWorld();
  return true;
}

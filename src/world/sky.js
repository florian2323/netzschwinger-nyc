// Abendrot: Himmel mit Farbverlauf und Sonne, Dunst in der Ferne, tief stehendes Sonnenlicht.
import * as THREE from 'three';

export const SUN_DIRECTION = new THREE.Vector3(-1, 0.08, -0.6).normalize(); // tief im Westen, knapp ueber dem Horizont
export const HORIZON = new THREE.Color(0xf08a5d); // Orange am Horizont
export const MIDDLE = new THREE.Color(0x9c4f7c); // Rosa-Violett darueber
export const ZENITH = new THREE.Color(0x1e2457); // Dunkelblau oben
export const SUN_COLOR = new THREE.Color(0xffd27a);

export function createSky(scene, radius) {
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

  scene.fog = new THREE.Fog(HORIZON.clone().lerp(MIDDLE, 0.3), radius * 0.15, radius * 0.9);
  scene.add(new THREE.HemisphereLight(0x9a8cc8, 0x4a3a40, 1.8)); // kuehles Licht von oben; hell genug, dass Schattenseiten lesbar bleiben
  const sun = new THREE.DirectionalLight(0xffa860, 3);
  sun.position.copy(SUN_DIRECTION).multiplyScalar(1000);
  scene.add(sun);
  return sky;
}

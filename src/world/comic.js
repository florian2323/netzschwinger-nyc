// Comic-Look (Entwurf, Florian 2026-12-07: Spider-Verse-inspiriert, "man tritt in eine andere Welt ein").
// Nachbearbeitung ueber das fertige Bild: die Szene wird in ein Bild mit Tiefe gemalt, ein Bildschirm-Shader macht daraus Comic.
// Stufen (?comic=1|2|3): 1 = Umrisse + flaechige Farben, 2 = dazu Rasterpunkte im Schatten, 3 = dazu verrutschter Druck (Rot/Blau-Versatz).
// Uebergang: durch den Riss fliegen (game/rift.js) oder Taste K, sobald der Riss offen ist; der Comic "druckt" sich in wachsenden Punkten von der Bildmitte aus ein (0,8 s). ?welt=0.5 haelt ihn fuer Screenshots an.
// Aus (Anteil 0) wird direkt gerendert, dann kostet der Comic nichts.
import * as THREE from 'three';

const TRANSITION_S = 0.8;

const fragment = /* glsl */ `
#include <packing>
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 res;
uniform float near, far, level, amount;
varying vec2 vUv;

float viewDist(vec2 uv) { // Abstand zur Kamera in m
  return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far);
}

vec3 srgb(vec3 c) { return sRGBTransferOETF(vec4(c, 1.0)).rgb; } // Zwischenbild ist linear, Bildschirm erwartet sRGB

vec3 grab(vec2 uv) {
  if (level < 2.5) return srgb(texture2D(tColor, uv).rgb);
  vec2 off = vec2(1.6, 0.6) / res; // verrutschter Druck
  return srgb(vec3(texture2D(tColor, uv + off).r, texture2D(tColor, uv).g, texture2D(tColor, uv - off).b));
}

void main() {
  vec3 photo = srgb(texture2D(tColor, vUv).rgb);
  vec2 px = 1.5 / res; // Strichstaerke etwa 2 Pixel

  // Umrisse: Spruenge in der Tiefe (Silhouetten) und Knicke (Hauskanten), relativ zum Abstand
  float dc = viewDist(vUv);
  float dl = viewDist(vUv - vec2(px.x, 0.0)), dr = viewDist(vUv + vec2(px.x, 0.0));
  float dd = viewDist(vUv - vec2(0.0, px.y)), du = viewDist(vUv + vec2(0.0, px.y));
  float jump = max(max(abs(dl - dc), abs(dr - dc)), max(abs(dd - dc), abs(du - dc))) / dc;
  float bend = abs(dl + dr + dd + du - 4.0 * dc) / dc;
  float fade = 1.0 - smoothstep(900.0, 2200.0, dc); // weit weg keine Striche, sonst wird die Ferne schwarz
  float ink = max(smoothstep(0.04, 0.09, jump), smoothstep(0.012, 0.03, bend)) * fade;
  if (dc > far * 0.99) ink = 0.0; // Himmel

  // flaechige Farben: Helligkeit in 4 Stufen, Farbe kraeftiger
  vec3 c = grab(vUv);
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  float steps = 4.0;
  float q = (floor(lum * steps) + 0.5) / steps;
  vec3 flat_ = c * (q / max(lum, 0.001));
  float ql = dot(flat_, vec3(0.299, 0.587, 0.114));
  flat_ = clamp(mix(vec3(ql), flat_, 1.6), 0.0, 1.0);
  flat_ *= mix(vec3(0.85, 0.8, 1.1), vec3(1.05, 1.0, 0.95), smoothstep(0.2, 0.7, q)); // Schatten kuehl, Licht warm

  // Rasterpunkte: 45-Grad-Raster, Punkte wachsen mit der Dunkelheit
  if (level > 1.5) {
    float cell = 8.0;
    vec2 p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / cell;
    float r = length(fract(p) - 0.5);
    float dark = smoothstep(0.5, 0.12, lum); // nur echte Schatten
    float dot_ = 1.0 - smoothstep(dark * 0.55 - 0.06, dark * 0.55 + 0.06, r);
    flat_ = mix(flat_, vec3(0.16, 0.08, 0.32), dot_ * dark * 0.85); // violette Punkte statt grau
  }

  vec3 comic = mix(flat_, vec3(0.05, 0.03, 0.08), ink);

  // Uebergang: grobe Punkte wachsen von der Mitte nach aussen, bis alles Comic ist
  float cellT = 18.0;
  vec2 g = gl_FragCoord.xy / cellT;
  vec2 center = res * 0.5 / cellT;
  float spread = length(floor(g) + 0.5 - center) / length(center);
  float grow = clamp(amount * 2.2 - spread * 1.0, 0.0, 1.0);
  float inDot = step(length(fract(g) - 0.5), grow * 0.72);
  gl_FragColor = vec4(mix(photo, comic, amount >= 1.0 ? 1.0 : inDot), 1.0);
}
`;

const vertex = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export function comicFromUrl(params) {
  const level = Number(params.get('comic'));
  const hold = params.has('welt') ? Number(params.get('welt')) : null;
  return { level: level >= 1 && level <= 3 ? level : 3, on: level >= 1 && level <= 3, hold };
}

export function createComic(renderer, { level = 3, on = false, hold = null } = {}) {
  const size = renderer.getSize(new THREE.Vector2());
  const target = new THREE.WebGLRenderTarget(size.x, size.y, { samples: 4, depthTexture: new THREE.DepthTexture(size.x, size.y) });
  const material = new THREE.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      tColor: { value: target.texture }, tDepth: { value: target.depthTexture }, res: { value: size.clone() },
      near: { value: 0.1 }, far: { value: 5000 }, level: { value: level }, amount: { value: 0 },
    },
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const screenScene = new THREE.Scene();
  screenScene.add(quad);
  const screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  let amount = hold ?? (on ? 1 : 0);
  let goal = on ? 1 : 0;
  let last = performance.now();

  return {
    toggle() { goal = goal ? 0 : 1; return goal === 1; },
    get on() { return goal === 1; },
    setSize(w, h) { target.setSize(w, h); material.uniforms.res.value.set(w, h); },
    render(scene, camera) {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (hold === null) amount = goal > amount ? Math.min(goal, amount + dt / TRANSITION_S) : Math.max(goal, amount - dt / TRANSITION_S);
      if (amount <= 0) { renderer.render(scene, camera); return; }
      material.uniforms.near.value = camera.near;
      material.uniforms.far.value = camera.far;
      material.uniforms.amount.value = amount;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(screenScene, screenCamera);
    },
  };
}

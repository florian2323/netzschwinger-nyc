// Fenster auf allen Fassaden als Muster im Shader (keine eigenen Objekte): Raster aus Stockwerken und Achsen,
// ein Teil der Fenster ist warm erleuchtet. Aus der Ferne wird das Muster zu seinem Mittelwert, sonst flimmert es.
const FLOOR = 3.6; // m je Stockwerk
const BAY = 3.2; // m je Fensterachse
const LIT_SHARE = 0.15; // Anteil erleuchteter Fenster (mehr wirkt wie eine Diskokugel)
const LIT = 'vec3(1.0, 0.72, 0.38)'; // warmes Licht
const GLASS_DARKEN = '0.45'; // Glas: so viel dunkler als die Wand (Schwarz waere zu hart)
const GLOW = '0.9'; // Leuchtkraft erleuchteter Fenster

// Haengt die Fenster an ein Material; vorhandenes onBeforeCompile (z. B. Daecher aus ortho.js) bleibt erhalten.
export function addWindows(material) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before?.(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWinPos;\nvarying vec3 vWinNormal;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vWinPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        vWinNormal = normal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWinPos;
        varying vec3 vWinNormal;
        float winHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float winLit = 0.0;
        float winMask = 0.0;
        if (abs(vWinNormal.y) < 0.5) {
          float along = abs(vWinNormal.x) > 0.5 ? vWinPos.z : vWinPos.x; // Richtung entlang der Wand
          vec2 cell = vec2(along / ${BAY.toFixed(1)}, vWinPos.y / ${FLOOR.toFixed(1)});
          vec2 f = fract(cell);
          float inside = step(0.18, f.x) * step(f.x, 0.82) * step(0.25, f.y) * step(f.y, 0.85) * step(1.0, cell.y); // kein Fenster im Erdgeschoss-Sockel
          float h = winHash(floor(cell) + floor(vWinPos.xz / 40.0));
          float lit = step(1.0 - ${LIT_SHARE}, h) * (0.45 + 0.55 * fract(h * 7.31)); // unterschiedlich hell
          // aus der Ferne: Mittelwert statt Muster (Fensterflaeche etwa 40 %)
          float far = smoothstep(0.25, 0.6, max(fwidth(cell.x), fwidth(cell.y)));
          winMask = mix(inside, 0.4 * step(1.0, cell.y), far);
          winLit = mix(inside * lit, 0.4 * ${LIT_SHARE} * 0.7 * step(1.0, cell.y), far);
          diffuseColor.rgb *= 1.0 - ${GLASS_DARKEN} * winMask;
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += ${LIT} * winLit * ${GLOW};`);
  };
  return material;
}

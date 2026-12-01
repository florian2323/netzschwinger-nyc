// Fenster auf allen Fassaden als Muster im Shader (keine eigenen Objekte): Raster aus Stockwerken und Achsen,
// ein Teil der Fenster ist warm erleuchtet. Aus der Ferne wird das Muster zu seinem Mittelwert, sonst flimmert es.
// Je Gebaeude (Attribut aFacade aus facade.js): Stockwerkhoehe und Glasanteil (0 kleine Lochfenster, 1 Glasfassade).
// Glas spiegelt den Abendhimmel (staerker bei flachem Blick); jede Scheibe steht minimal schief, so blitzen einzelne in der Sonne auf.
import { SUN_DIRECTION, HORIZON, MIDDLE, ZENITH, SUN_COLOR, LIGHT } from './sky.js';

const vec3 = (c) => `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`;
const SUN = `normalize(vec3(${SUN_DIRECTION.x.toFixed(4)}, ${SUN_DIRECTION.y.toFixed(4)}, ${SUN_DIRECTION.z.toFixed(4)}))`;
const TILT = '0.16'; // wie schief eine Scheibe hoechstens steht (Glitzern)
const GLINT = '5.0'; // Staerke der Sonnenblitze
const CANYON = '0.4'; // so dunkel ist die Fassade am Boden (1 = gar nicht), heller nach oben bis CANYON_TOP
const CANYON_TOP = '80.0'; // m
const WALL_SELF = '0.18'; // Eigenfarbe der Wand, damit Stein und Backstein im violetten Abendlicht unterscheidbar bleiben
const BAY = 3.2; // m je Fensterachse
const LIT_SHARE = 0.15; // Anteil erleuchteter Fenster (mehr wirkt wie eine Diskokugel)
const LIT = 'vec3(1.0, 0.72, 0.38)'; // warmes Licht
const GLASS_DARKEN = '0.45'; // Glas: so viel dunkler als die Wand (Schwarz waere zu hart)
const GLOW = (0.9 * LIGHT.windows).toFixed(3); // Leuchtkraft erleuchteter Fenster (bei Tag schwaecher)

// Haengt die Fenster an ein Material; vorhandenes onBeforeCompile (z. B. Daecher aus ortho.js) bleibt erhalten.
// simple: fuer ferne Gebaeude (buildings.js) nur der Mittelwert, wie das volle Muster aus der Ferne (far = 1), ohne Einzelfenster.
export function addWindows(material, simple = false) {
  const before = material.onBeforeCompile;
  material.customProgramCacheKey = () => (simple ? 'windows-simple' : 'windows'); // sonst teilen sich beide Varianten einen Shader (gleicher Funktionstext)
  material.onBeforeCompile = (shader, renderer) => {
    before?.(shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aFacade;\nvarying vec2 vFacade;\nvarying vec3 vWinPos;\nvarying vec3 vWinNormal;')
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vWinPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        vWinNormal = normal;
        vFacade = aFacade;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWinPos;
        varying vec3 vWinNormal;
        varying vec2 vFacade;
        float winHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        // Himmel in Richtung d, wie in sky.js; unterhalb des Horizonts spiegelt sich die dunkle Stadt
        vec3 winSky(vec3 d) {
          float facing = dot(normalize(d.xz + 1e-5), normalize(${SUN}.xz)) * 0.5 + 0.5;
          vec3 c = mix(mix(${vec3(MIDDLE)}, ${vec3(HORIZON)}, facing), ${vec3(MIDDLE)}, smoothstep(0.0, 0.18, d.y));
          c = mix(c, ${vec3(ZENITH)}, smoothstep(0.18, 0.7, d.y));
          return mix(vec3(0.06, 0.05, 0.06), c, smoothstep(-0.12, 0.03, d.y)); // weicher Uebergang zur dunklen Stadt
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float winLit = 0.0;
        float winMask = 0.0;
        vec3 winRefl = vec3(0.0);
        vec3 winWall = vec3(0.0);
        if (abs(vWinNormal.y) < 0.5) {
          float along = abs(vWinNormal.x) > 0.5 ? vWinPos.z : vWinPos.x; // Richtung entlang der Wand
          vec2 cell = vec2(along / ${BAY.toFixed(1)}, vWinPos.y / vFacade.x);
          vec2 f = fract(cell);
          float g = vFacade.y;
          float hx = mix(0.25, 0.46, g); // halbe Fensterbreite je Achse
          ${simple ? 'float inside = 0.0; float lit = 0.0; float far = 1.0;' : `float inside = step(0.5 - hx, f.x) * step(f.x, 0.5 + hx) * step(mix(0.3, 0.08, g), f.y) * step(f.y, mix(0.8, 0.96, g)) * step(1.0, cell.y); // kein Fenster im Erdgeschoss-Sockel
          float h = winHash(floor(cell) + floor(vWinPos.xz / 40.0));
          float lit = step(1.0 - ${LIT_SHARE}, h) * (0.45 + 0.55 * fract(h * 7.31)); // unterschiedlich hell
          // aus der Ferne: Mittelwert statt Muster (Fensterflaeche etwa 40 %)
          float far = smoothstep(0.25, 0.6, max(fwidth(cell.x), fwidth(cell.y)));`}
          float area = 2.0 * hx * (mix(0.8, 0.96, g) - mix(0.3, 0.08, g)); // Fensterflaeche je Feld
          winMask = mix(inside, area * step(1.0, cell.y), far);
          winLit = mix(inside * lit, area * ${LIT_SHARE} * 0.7 * step(1.0, cell.y), far);
          float glassy = smoothstep(0.8, 0.9, g); // Glasfassade
          diffuseColor.rgb *= mix(${CANYON}, 1.0, smoothstep(0.0, ${CANYON_TOP}, vWinPos.y)); // Strassenschlucht: unten dunkler
          winWall = diffuseColor.rgb * (1.0 - winMask) * ${WALL_SELF};
          diffuseColor.rgb *= 1.0 - (${GLASS_DARKEN} + 0.4 * glassy) * winMask;
          winLit *= 1.0 - 0.5 * glassy; // hinter Spiegelglas sieht man weniger Licht

          // Spiegelung: Normale je Scheibe leicht verkippt, Fresnel: flacher Blick spiegelt mehr
          vec3 N = normalize(vWinNormal);
          vec3 T = abs(N.x) > 0.5 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
          vec2 tilt = ${simple ? 'vec2(0.0)' : `(vec2(winHash(floor(cell) + 3.7), winHash(floor(cell) + 9.1)) - 0.5) * ${TILT} * (1.0 - far)`};
          vec3 Np = normalize(N + T * tilt.x + vec3(0.0, 1.0, 0.0) * tilt.y);
          vec3 V = normalize(vWinPos - cameraPosition);
          vec3 R = reflect(V, Np);
          float fres = 0.06 + 0.94 * pow(1.0 - max(dot(-V, Np), 0.0), 5.0);
          float glint = pow(max(dot(R, ${SUN}), 0.0), 120.0);
          winRefl = (winSky(R) * mix(0.35, 1.0, fres) + ${vec3(SUN_COLOR)} * glint * ${GLINT}) * winMask * mix(0.2, 1.0, glassy);
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += ${LIT} * winLit * ${GLOW} + winRefl * 0.8 + winWall;`);
  };
  return material;
}

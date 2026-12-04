// Wegweiser zum naechsten Ziel (Task 64): Pfeil am Bildrand mit Entfernung und Hoehenunterschied, solange das Ziel
// nicht im Blickfeld ist.

// Reine Rechnung: Auge, Blickrichtung (Laenge 1, nicht senkrecht) und Ziel → null, wenn das Ziel im Bild liegt, sonst
// { x, y } auf dem Bildrand (-1..1, y nach oben) und angle (Bogenmass, 0 = rechts, gegen den Uhrzeiger).
export function edgePointer(eye, look, target, fovDeg, aspect) {
  const flat = Math.hypot(look.x, look.z) || 1; // || 1: senkrechter Blick ergaebe sonst NaN
  const right = { x: -look.z / flat, z: look.x / flat };
  const up = { x: -right.z * look.y, y: flat, z: right.x * look.y };
  const d = { x: target.x - eye.x, y: target.y - eye.y, z: target.z - eye.z };
  let sx = d.x * right.x + d.z * right.z;
  const sy = d.x * up.x + d.y * up.y + d.z * up.z;
  const depth = d.x * look.x + d.y * look.y + d.z * look.z;
  const half = Math.tan((fovDeg * Math.PI) / 360); // halbe Bildhoehe in 1 m Abstand
  if (depth > 0 && Math.abs(sx) <= depth * half * aspect && Math.abs(sy) <= depth * half) return null;
  // Hinter einem: zur Seite zeigen, zu der man sich drehen soll (genau hinten: rechts), nicht nach oben oder unten
  if (depth <= 0) sx = (sx < 0 ? -1 : 1) * Math.max(Math.abs(sx), Math.abs(sy) * aspect, -depth);
  const k = Math.max(Math.abs(sx) / aspect, Math.abs(sy));
  return { x: sx / aspect / k, y: sy / k, angle: Math.atan2(sy, sx) };
}

// „240 m · ↑ 35 m“: waagerechte Entfernung und Hoehenunterschied von der Figur zum Ziel
export function pointerText(from, target) {
  const rise = Math.round(target.y - from.y);
  const flat = Math.round(Math.hypot(target.x - from.x, target.z - from.z));
  return `${flat} m · ${rise < 0 ? '↓' : '↑'} ${Math.abs(rise)} m`;
}

const SIDE = 70; // px Abstand der Pfeilmitte vom linken und rechten Rand
const TOP = 110; // px: darunter bleiben die Anzeigen oben frei
const BOTTOM = 60; // px

// Anzeige dazu; show(null) blendet sie aus
export function createWayfinder() {
  const box = document.createElement('div');
  box.id = 'wayfinder';
  box.style.cssText = 'position:fixed;width:0;height:0;display:none;pointer-events:none;';
  const arrow = document.createElement('div');
  arrow.style.cssText = 'position:absolute;left:-22px;top:-22px;width:44px;height:44px;';
  arrow.innerHTML = '<svg viewBox="-22 -22 44 44" width="44" height="44"><path d="M20 0 L-14 -17 L-6 0 L-14 17 Z" '
    + 'fill="#ff2a2a" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>';
  const label = document.createElement('div');
  label.style.cssText = 'position:absolute;top:24px;left:0;transform:translateX(-50%);padding:2px 6px;font:13px monospace;'
    + 'color:#fff;background:rgba(0,0,0,0.5);border-radius:4px;white-space:nowrap;';
  box.append(arrow, label);
  document.body.appendChild(box);
  return {
    show(p, text) {
      box.style.display = p ? 'block' : 'none';
      if (!p) return;
      const halfW = window.innerWidth / 2;
      const halfH = window.innerHeight / 2;
      box.style.left = `${halfW + p.x * (halfW - SIDE)}px`;
      box.style.top = `${halfH - p.y * (halfH - (p.y > 0 ? TOP : BOTTOM))}px`;
      arrow.style.transform = `rotate(${-p.angle}rad)`;
      label.textContent = text;
    },
  };
}

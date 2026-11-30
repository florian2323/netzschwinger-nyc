// Kleine Anzeige oben links: Bilder pro Sekunde und Rechenzeit je Bild (Mittel ueber eine Sekunde).
// Hilft, Leistung mit Zahlen statt am Luefter zu beurteilen.
export function createFps() {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:8px;top:8px;font:12px ui-monospace,monospace;color:#fff;'
    + 'background:rgb(0 0 0 / 0.45);padding:3px 6px;border-radius:4px;pointer-events:none;';
  document.body.appendChild(el);
  let frames = 0, busy = 0, since = performance.now();
  return function measure(work) {
    const t0 = performance.now();
    work();
    busy += performance.now() - t0;
    frames += 1;
    if (t0 - since >= 1000) {
      el.textContent = `${Math.round((frames * 1000) / (t0 - since))} fps · ${(busy / frames).toFixed(1)} ms`;
      frames = 0; busy = 0; since = t0;
    }
  };
}

// Gesicht des Avatars als Zeichnung auf dem Kopf (Task 37): Haut, Augen, Brauen, Nase, Mund, Haare, Zusatz. Eigene einfache
// Formen, keine Vorlagen bekannter Figuren. Die Kugel des Kopfes nimmt das Bild wie eine Weltkarte: Mitte vorn bei u = 0,25
// (Blick nach +z), oben im Bild ist oben am Kopf. Zusatz 0 ist die Maske: dann bleibt der Anzug-Kopf mit Visier (Bots).
export const PART_NAMES = {
  eyes: ['Punkte', 'Rund', 'Mandel', 'Müde', 'Groß', 'Sterne'],
  brows: ['Gerade', 'Bogen', 'Böse', 'Dick', 'Keine'],
  nose: ['Klein', 'Punkt', 'Spitz', 'Breit'],
  mouth: ['Lächeln', 'Grinsen', 'Gerade', 'Staunen', 'Zunge', 'Schief'],
  hair: ['Kurz', 'Glatze', 'Pony', 'Lang', 'Iro', 'Locken'],
  extra: ['Maske', 'Ohne', 'Brille', 'Sonnenbrille', 'Augenbinde'],
};
// Freie Gesichtszeichnung (Task 73/124, quadratisch): sie liegt auf der vorderen Kopfhaelfte (u 0 bis 0,5, Mitte bei u = 0,25),
// nicht gespiegelt, oben bleibt oben; der Rest des Kopfes ist Haut. Anzugzeichnung: linke Haelfte des Blatts = Vorderseite
// (Mitte u = 0,25 = Blick nach +z), rechte Haelfte = Rueckseite; das Blatt legt sich einmal rund um Rumpf, Arme und Beine.
export function placeFaceDrawing(g, img, skin) {
  g.fillStyle = skin;
  g.fillRect(0, 0, W, H);
  g.drawImage(img, 0, 0, W / 2, H * VISIBLE); // Blatt senkrecht auf den sichtbaren Kopfteil gelegt (Task 134)
}
export const masked = (avatar) => avatar.face.extra === 0;

// Von vorn ist der Kopf nur bis rund 0,68 der Bildhoehe zu sehen, darunter deckt der Rumpf (gemessen, Task 131). Das Zeichenblatt
// wird darum auf 0 bis VISIBLE der Kopfhoehe gelegt: ganzes Blatt sichtbar (Task 134), Blatt-y = Kopf-y / VISIBLE.
export const VISIBLE = 0.7;
const W = 512;
const H = 256;
const CX = W * 0.25; // Gesichtsmitte
const EYE_Y = H * 0.47;
const EYE_DX = 26;
// Lage der Gesichtsteile auf dem quadratischen Zeichenblatt (0..1), aus denselben Werten wie drawFace: die Hilfslinien des
// Zeichenblatts (Task 107) liegen so genau dort, wo die Figur Augen und Mund hat. Blatt-x = Kopfbild-x / (W / 2).
export const FACE_GUIDE = { eyeY: EYE_Y / H / VISIBLE, browY: (EYE_Y - 20) / H / VISIBLE, noseY: (EYE_Y + 22) / H / VISIBLE, mouthY: (EYE_Y + 46) / H / VISIBLE, eyeDx: EYE_DX / (W / 2), centerX: CX / (W / 2) };

export function drawFace(g, avatar) {
  const { face, colors } = avatar;
  g.fillStyle = colors.skin;
  g.fillRect(0, 0, W, H);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  hair(g, face.hair, colors.hair);
  for (const side of [-1, 1]) eye(g, face.eyes, CX + side * EYE_DX, EYE_Y, colors.eyes, side);
  for (const side of [-1, 1]) brow(g, face.brows, CX + side * EYE_DX, EYE_Y - 20, colors.hair, side);
  nose(g, face.nose, CX, EYE_Y + 22, colors.skin);
  mouth(g, face.mouth, CX, EYE_Y + 46);
  extra(g, face.extra);
}

function eye(g, k, x, y, color, side) {
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#1a1a1a';
  g.lineWidth = 3;
  const iris = (r) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x, y, r * 0.45, 0, Math.PI * 2); g.fill(); };
  if (k === 0) { g.fillStyle = '#111'; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill(); return; }
  if (k === 1) { g.beginPath(); g.arc(x, y, 11, 0, Math.PI * 2); g.fill(); g.stroke(); iris(6); return; }
  if (k === 2) { g.beginPath(); g.ellipse(x, y, 14, 7, 0, 0, Math.PI * 2); g.fill(); g.stroke(); iris(5); return; }
  if (k === 3) { g.beginPath(); g.ellipse(x, y + 2, 12, 5, 0, 0, Math.PI * 2); g.fill(); g.stroke(); iris(4); g.beginPath(); g.moveTo(x - 13, y - 2); g.lineTo(x + 13, y - 2); g.stroke(); return; }
  if (k === 4) { g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.fill(); g.stroke(); iris(9); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 3 * side, y - 4, 3, 0, Math.PI * 2); g.fill(); return; }
  g.fillStyle = color; // Sterne
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 5 : 12; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  g.closePath();
  g.fill();
}

function brow(g, k, x, y, color, side) {
  if (k === 4) return;
  g.strokeStyle = color;
  g.lineWidth = k === 3 ? 7 : 4;
  g.beginPath();
  if (k === 1) g.arc(x, y + 8, 14, Math.PI * 1.15, Math.PI * 1.85);
  else if (k === 2) { g.moveTo(x - 13 * side, y - 5); g.lineTo(x + 13 * side, y + 4); }
  else { g.moveTo(x - 13, y); g.lineTo(x + 13, y); }
  g.stroke();
}

function nose(g, k, x, y) {
  g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 3;
  g.beginPath();
  if (k === 0) { g.moveTo(x - 4, y); g.quadraticCurveTo(x, y + 6, x + 4, y); g.stroke(); }
  else if (k === 1) { g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); }
  else if (k === 2) { g.moveTo(x, y - 12); g.lineTo(x + 7, y + 4); g.lineTo(x - 2, y + 4); g.stroke(); }
  else { g.ellipse(x, y, 10, 5, 0, 0, Math.PI * 2); g.stroke(); }
}

function mouth(g, k, x, y) {
  g.strokeStyle = '#4a1414';
  g.fillStyle = '#7a1e24';
  g.lineWidth = 4;
  g.beginPath();
  if (k === 0) { g.arc(x, y - 10, 16, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
  else if (k === 1) { g.moveTo(x - 20, y - 4); g.quadraticCurveTo(x, y + 16, x + 20, y - 4); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 14, y - 3, 28, 4); }
  else if (k === 2) { g.moveTo(x - 14, y); g.lineTo(x + 14, y); g.stroke(); }
  else if (k === 3) { g.ellipse(x, y, 7, 10, 0, 0, Math.PI * 2); g.fill(); }
  else if (k === 4) { g.arc(x, y - 8, 15, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); g.fillStyle = '#e0607a'; g.beginPath(); g.ellipse(x + 3, y + 8, 6, 8, 0, 0, Math.PI * 2); g.fill(); }
  else { g.moveTo(x - 15, y + 4); g.quadraticCurveTo(x + 2, y + 4, x + 16, y - 8); g.stroke(); }
}

function hair(g, k, color) {
  if (k === 1) return; // Glatze
  g.fillStyle = color;
  if (k === 4) { // Iro: Streifen vorn und hinten ueber den Scheitel
    for (const u of [0.25, 0.75]) g.fillRect(W * u - 10, 0, 20, H * 0.3);
    return;
  }
  const cap = k === 3 ? 0.34 : 0.27;
  g.fillRect(0, 0, W, H * cap);
  if (k === 2) { g.beginPath(); g.ellipse(CX, H * cap, 70, 26, 0, 0, Math.PI); g.fill(); } // Pony in die Stirn
  if (k === 3) g.fillRect(W * 0.5, 0, W * 0.5, H * 0.78); // lang: hinten bis in den Nacken
  if (k === 5) for (let x = 0; x < W; x += 22) { g.beginPath(); g.arc(x, H * cap, 13, 0, Math.PI * 2); g.fill(); } // Locken
}

function extra(g, k) {
  if (k <= 1) return;
  g.strokeStyle = '#111';
  g.lineWidth = 4;
  if (k === 4) { g.fillStyle = '#c8202a'; g.fillRect(0, EYE_Y - 16, W, 30); for (const s of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(CX + s * EYE_DX, EYE_Y, 10, 6, 0, 0, Math.PI * 2); g.fill(); } return; }
  for (const s of [-1, 1]) {
    g.beginPath();
    g.arc(CX + s * EYE_DX, EYE_Y, 17, 0, Math.PI * 2);
    if (k === 3) { g.fillStyle = 'rgba(10,10,20,0.92)'; g.fill(); }
    g.stroke();
  }
  g.beginPath(); g.moveTo(CX - EYE_DX + 17, EYE_Y); g.lineTo(CX + EYE_DX - 17, EYE_Y); g.stroke();
}

export function faceCanvas(avatar) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  drawFace(c.getContext('2d'), avatar);
  return c;
}

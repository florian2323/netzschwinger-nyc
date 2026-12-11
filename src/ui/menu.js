// Startmenue (Florian): ueber der Stadt, die im Hintergrund schon laeuft. „Spielen“ startet, „Avatar gestalten“ oeffnet den
// Editor (bis es ihn gibt, Task 37: ausgegraut). ?menu=aus ueberspringt das Menue.
export function menuWanted() {
  return new URLSearchParams(globalThis.location?.search ?? '').get('menu') !== 'aus';
}

const BUTTON = 'display:block;width:100%;margin:12px 0 0;padding:14px 0;border:0;border-radius:10px;'
  + 'font:bold 20px sans-serif;color:#fff;cursor:pointer;';

const CHOICE = 'flex:1 1 45%;padding:8px 4px;border-radius:8px;font:bold 14px sans-serif;color:#fff;cursor:pointer;';
export const FREE = 'frei'; // Auswahl ohne Rennen, Standard

// Tastentafel im Menue (Task 230): codes sind die Tasten, wie controls.js und main.js sie lesen (tests/menu.test.js prueft das)
export const KEYS = [
  { keys: 'Linksklick', does: 'Faden schießen', codes: ['button 0'] },
  { keys: 'Rechtsklick, E, Ctrl+Klick', does: 'Faden lösen', codes: ['button 2', 'KeyE', 'ctrlKey'] },
  { keys: 'W A S D', does: 'laufen; in der Luft und am Faden seitlich ausweichen', codes: ['KeyW', 'KeyA', 'KeyS', 'KeyD'] },
  { keys: 'Leertaste', does: 'springen; am Faden einholen', codes: ['Space'] },
  { keys: 'V', does: 'eigene Figur sehen', codes: ['KeyV'] },
  { keys: 'T', does: 'Zeitrennen', codes: ['KeyT'] },
  { keys: 'M', does: 'Ton aus/an', codes: ['KeyM'] },
  { keys: 'Esc', does: 'Pause', codes: ['Escape'] },
];

// Handy und Tablet (Task 237): ohne feinen Zeiger kein Schwingen, das sagt das Menue
export const TOUCH_NOTE = 'Zum Schwingen braucht es Maus und Tastatur. Figur und Gesicht zeichnen geht auch mit dem Finger.';

// Erster Hinweis (Task 230): sichtbar im Spiel (Maus gefangen), bis zum allerersten Schuss, danach nie wieder
export const SHOT_KEY = 'netzschwinger.ersterSchuss';
export function createShotHint(storage = globalThis.localStorage) {
  let done = false;
  try { done = storage.getItem(SHOT_KEY) !== null; } catch { /* Speicher gesperrt: Hinweis zeigen */ }
  const el = document.createElement('div');
  el.textContent = 'Klick: Faden schießen';
  el.style.cssText = 'position:fixed;left:50%;top:60%;transform:translateX(-50%);padding:8px 16px;border-radius:10px;'
    + 'background:rgba(12,16,32,0.82);font:bold 20px sans-serif;color:#fff;white-space:nowrap;pointer-events:none;';
  el.style.display = 'none';
  document.body.appendChild(el);
  return {
    show: (playing) => { el.style.display = playing && !done ? 'block' : 'none'; },
    shot: () => {
      if (done) return;
      done = true;
      el.style.display = 'none';
      try { storage.setItem(SHOT_KEY, '1'); } catch { /* dann nur fuer diese Sitzung */ }
    },
    get visible() { return el.style.display !== 'none'; },
  };
}

// Welche Strecke ist gewaehlt (Task 59)? take() meldet sie nur, wenn sie sich seit dem letzten Start geaendert hat:
// „Weiter“ ohne neue Wahl darf ein laufendes Rennen nicht von vorn beginnen.
export function createChoice() {
  let picked = FREE, applied = FREE;
  return {
    pick: (id) => { picked = id; },
    sync: (id) => { picked = applied = id; }, // was gerade gespielt wird (T wechselt am Menue vorbei)
    take: () => { if (picked === applied) return null; applied = picked; return picked; },
    get picked() { return picked; },
  };
}

// onPlay(strecke): beim Klick auf Spielen bzw. Weiter (im selben Klick die Maus fangen: Pointer Lock braucht eine Nutzeraktion);
// strecke ist die neu gewaehlte id oder FREE, null ohne Aenderung. routes: [{ id, name, best }] mit best als Text oder null.
// onAvatar: Editor oeffnen oder null, solange es keinen gibt
export function createMenu({ onPlay, onAvatar = null, routes = () => [] }) {
  const choice = createChoice();
  const root = document.createElement('div');
  root.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;'
    + 'background:linear-gradient(180deg,rgba(10,14,40,0.55),rgba(10,14,40,0.2));z-index:10;';
  const panel = document.createElement('div');
  panel.style.cssText = 'width:min(360px,80vw);padding:28px 32px;border-radius:16px;background:rgba(12,16,32,0.82);'
    + 'box-shadow:0 8px 40px rgba(0,0,0,0.5);text-align:center;color:#fff;font-family:sans-serif;'
    + 'max-height:calc(100vh - 80px);overflow-y:auto;'; // kleine Fenster: Tafel durch Scrollen erreichbar
  const title = document.createElement('h1');
  title.textContent = 'Netzschwinger NYC';
  title.style.cssText = 'margin:0 0 6px;font:900 34px sans-serif;letter-spacing:1px;'
    + 'background:linear-gradient(90deg,#3d6bff,#ff3b3b);-webkit-background-clip:text;background-clip:text;color:transparent;';
  const sub = document.createElement('p');
  sub.textContent = 'Schwing dich durch ganz Manhattan.';
  sub.style.cssText = 'margin:0 0 14px;opacity:0.8;';

  const note = [];
  if (globalThis.matchMedia?.('(pointer: fine)').matches === false) {
    const line = document.createElement('p');
    line.textContent = TOUCH_NOTE;
    line.style.cssText = 'margin:0;padding:10px 12px;border:2px solid #ffc83d;border-radius:10px;font-size:14px;';
    note.push(line);
  }

  const play = document.createElement('button');
  play.textContent = 'Spielen';
  play.style.cssText = BUTTON + 'background:#d7262e;';
  play.addEventListener('click', () => { hide(); onPlay(choice.take()); });

  const avatar = document.createElement('button');
  avatar.textContent = onAvatar ? 'Avatar gestalten' : 'Avatar gestalten (kommt bald)';
  avatar.style.cssText = BUTTON + 'background:#1d3fa8;' + (onAvatar ? '' : 'opacity:0.45;cursor:default;');
  avatar.disabled = !onAvatar;
  if (onAvatar) avatar.addEventListener('click', () => { hide(); onAvatar(); });

  // Auswahl unter „Spielen“: freies Schwingen und die Strecken mit ihrer Bestzeit
  const list = document.createElement('div');
  list.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;';
  function drawChoices() {
    list.replaceChildren(...[{ id: FREE, name: 'Freies Schwingen' }, ...routes()].map((r) => {
      const b = document.createElement('button');
      const on = r.id === choice.picked;
      b.textContent = r.id === FREE || r.tour ? r.name : `${r.name} · ${r.best ?? '–'}`;
      b.setAttribute('aria-pressed', on);
      b.style.cssText = CHOICE + (on ? 'background:#d7262e;border:2px solid #fff;' : 'background:transparent;border:2px solid #4a5580;');
      b.addEventListener('click', () => { choice.pick(r.id); drawChoices(); });
      return b;
    }));
  }
  drawChoices();

  const table = document.createElement('dl');
  table.style.cssText = 'display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:16px 0 0;text-align:left;font-size:12px;';
  for (const { keys, does } of KEYS) {
    const term = document.createElement('dt');
    term.textContent = keys;
    term.style.cssText = 'font-weight:bold;';
    const text = document.createElement('dd');
    text.textContent = does;
    text.style.cssText = 'margin:0;opacity:0.8;';
    table.append(term, text);
  }

  panel.append(title, sub, ...note, play, list, avatar, table);
  root.append(panel);
  document.body.appendChild(root);

  // style.display statt hidden: das display:flex im Stil wuerde das hidden-Attribut ueberstimmen
  function hide() { root.style.display = 'none'; }
  function show() { root.style.display = 'flex'; }
  function pause(current) { play.textContent = 'Weiter'; choice.sync(current); drawChoices(); show(); } // Pause im laufenden Spiel (Task 57)
  return { show, hide, pause, get open() { return root.style.display !== 'none'; } };
}

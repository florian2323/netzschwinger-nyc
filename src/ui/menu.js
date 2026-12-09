// Startmenue (Florian): ueber der Stadt, die im Hintergrund schon laeuft. „Spielen“ startet, „Avatar gestalten“ oeffnet den
// Editor (bis es ihn gibt, Task 37: ausgegraut). ?menu=aus ueberspringt das Menue.
export function menuWanted() {
  return new URLSearchParams(globalThis.location?.search ?? '').get('menu') !== 'aus';
}

const BUTTON = 'display:block;width:100%;margin:12px 0 0;padding:14px 0;border:0;border-radius:10px;'
  + 'font:bold 20px sans-serif;color:#fff;cursor:pointer;';

const CHOICE = 'flex:1 1 45%;padding:8px 4px;border-radius:8px;font:bold 14px sans-serif;color:#fff;cursor:pointer;';
export const FREE = 'frei'; // Auswahl ohne Rennen, Standard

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
    + 'box-shadow:0 8px 40px rgba(0,0,0,0.5);text-align:center;color:#fff;font-family:sans-serif;';
  const title = document.createElement('h1');
  title.textContent = 'Netzschwinger NYC';
  title.style.cssText = 'margin:0 0 6px;font:900 34px sans-serif;letter-spacing:1px;'
    + 'background:linear-gradient(90deg,#3d6bff,#ff3b3b);-webkit-background-clip:text;background-clip:text;color:transparent;';
  const sub = document.createElement('p');
  sub.textContent = 'Schwing dich durch ganz Manhattan.';
  sub.style.cssText = 'margin:0 0 14px;opacity:0.8;';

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

  panel.append(title, sub, play, list, avatar);
  root.append(panel);
  document.body.appendChild(root);

  // style.display statt hidden: das display:flex im Stil wuerde das hidden-Attribut ueberstimmen
  function hide() { root.style.display = 'none'; }
  function show() { root.style.display = 'flex'; }
  function pause(current) { play.textContent = 'Weiter'; choice.sync(current); drawChoices(); show(); } // Pause im laufenden Spiel (Task 57)
  return { show, hide, pause, get open() { return root.style.display !== 'none'; } };
}

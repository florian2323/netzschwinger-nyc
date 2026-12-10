// Hintergrundmusik (Task 194), mit Web Audio selbst erzeugt, ohne Dateien. Zwei Begleitungen, die sich ueberblenden:
// New York = wenige weiche Akkorde ohne Schlagzeug, Comic-Welt = lockerer Hip-Hop-Takt (Bass, gedaempfte Kick und Snare).
// Gespielt wird im Voraus: tick() plant alle Noten der naechsten LOOKAHEAD Sekunden nach ctx.currentTime.
export const MUSIC_GAIN = 0.06; // Gesamtlautstaerke; so hoch wie der Regler des Winds am lautesten (Florian, #2)
export const PAD_PEAK = 0.15; // je Ton der New-York-Akkorde; haelt New York so laut wie vorher (0,04 * 0,22)
export const MUSIC_FADE = 0.5; // s, Zeitkonstante der Ueberblendung (nach 5 mal so langer Zeit ist sie fertig, also 2,5 s)
export const COMIC_BPM = 90;
export const NY_BAR = 6; // s je Akkord, ruhig
const LOOKAHEAD = 0.4;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// New York: Am9 – Fmaj7 – Cmaj7 – G6, jeweils drei bis vier lange, weiche Toene (MIDI)
export const NY_CHORDS = [[57, 64, 67, 71], [53, 60, 64, 69], [48, 64, 67, 71], [55, 62, 66, 71]];
// Comic-Welt: 16 Schritte je Takt (Sechzehntel). Bass folgt Am – F – C – G, Kick auf 1 und „und von 3“, Snare auf 2 und 4.
// Bass bei 87 bis 131 Hz: eine Oktave tiefer geben Laptop-Lautsprecher ihn kaum wieder (Task 205)
export const BASS_ROOTS = [45, 41, 48, 43];
export const KICK = [0, 7, 10]; // Schritte im Takt
export const SNARE = [4, 12];
export const BASS_STEPS = [0, 3, 6, 10, 14];
export const STEPS_PER_BAR = 16;
export const stepSeconds = (bpm = COMIC_BPM) => 60 / bpm / 4;

export function createMusic(ctx, out, source, chain, envelope, startWorld = 'ny') {
  const layer = { ny: ctx.createGain(), comic: ctx.createGain() };
  const ny = layer.ny;
  const comic = layer.comic;
  for (const g of Object.values(layer)) { g.gain.value = 0; g.connect(out); }
  const target = { ny: 0, comic: 0 };
  const left = { ny: -Infinity, comic: -Infinity }; // wann die Welt zuletzt verlassen wurde: so lange klingt sie noch aus
  const next = { ny: 0, comic: 0 };
  let world = null;
  let comicStep = 0, nyBar = 0;

  function setWorld(name) {
    if (name === world) return;
    const now = ctx.currentTime;
    if (world) left[world] = now;
    world = name;
    for (const k of Object.keys(layer)) {
      target[k] = k === name ? 1 : 0;
      layer[k].gain.setTargetAtTime(target[k], now, MUSIC_FADE);
    }
  }
  setWorld(startWorld);

  function pad(at) {
    const chord = NY_CHORDS[nyBar++ % NY_CHORDS.length];
    for (const note of chord) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(hz(note), at);
      chain(o, envelope(at, PAD_PEAK, NY_BAR + 1, 1.5), ny);
      o.start(at);
      o.stop(at + NY_BAR + 1.1);
    }
  }

  function kick(at) {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(130, at);
    o.frequency.exponentialRampToValueAtTime(45, at + 0.12);
    chain(o, envelope(at, 0.7, 0.28, 0.004), comic);
    o.start(at);
    o.stop(at + 0.3);
  }

  function snare(at) { // gedaempft: dunkles Rauschen, kurz
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1400;
    f.Q.value = 0.8;
    const s = source();
    chain(s, f, envelope(at, 0.35, 0.14, 0.004), comic);
    s.start(at);
    s.stop(at + 0.16);
  }

  function bass(at, midi, length) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(hz(midi), at);
    chain(o, envelope(at, 0.5, length, 0.01), comic);
    o.start(at);
    o.stop(at + length + 0.02);
  }

  function comicStepAt(at, step, bar) {
    const s = stepSeconds();
    if (KICK.includes(step)) kick(at);
    if (SNARE.includes(step)) snare(at);
    const i = BASS_STEPS.indexOf(step);
    if (i >= 0) {
      const next = BASS_STEPS[i + 1] ?? STEPS_PER_BAR;
      bass(at, BASS_ROOTS[bar % BASS_ROOTS.length], (next - step) * s * 0.9);
    }
  }

  // Plant die naechsten Noten; nur fuer die hoerbare Welt (die verlassene noch 3 s zum Ausblenden)
  function tick(muted = false) {
    const now = ctx.currentTime;
    for (const k of Object.keys(next)) if (next[k] < now || muted) next[k] = now; // stumm: nichts planen, danach neu beginnen
    if (muted) return;
    const audible = (k) => world === k || now - left[k] < 3;
    while (audible('ny') && next.ny < now + LOOKAHEAD) { pad(next.ny); next.ny += NY_BAR; }
    while (audible('comic') && next.comic < now + LOOKAHEAD) {
      comicStepAt(next.comic, comicStep % STEPS_PER_BAR, Math.floor(comicStep / STEPS_PER_BAR));
      comicStep++;
      next.comic += stepSeconds();
    }
  }

  return { setWorld, tick, state: () => ({ world, ny: target.ny, comic: target.comic, bpm: COMIC_BPM }) };
}

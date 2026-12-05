# Task 82: Bot-Wissen im Browser (2026-12-05)

Ein Chrome ohne Fenster, zwei Seitenaufrufe nacheinander. Die Bots werden mit `window.netzschwinger.learn` vorgespult (dieselbe Rechnung und dasselbe Speichern wie im Spiel, nur ohne Zeichnen).

```sh
node scripts/browser-check.mjs --eval "$FIRST" --reload "$SECOND"
```

Erster Aufruf (`$FIRST`):

```js
(() => {
  const n = window.netzschwinger, before = localStorage.getItem('netzschwinger.bots');
  n.learn(60);
  const early = JSON.parse(localStorage.getItem('netzschwinger.bots'));
  n.learn(240);
  const stored = localStorage.getItem('netzschwinger.bots'), late = JSON.parse(stored);
  sessionStorage.setItem('saved', stored);
  return { before, entries: late.bests.length, scoresAfter60s: early?.bests.map((b) => Math.round(b.score)), scoresAfter300s: late.bests.map((b) => Math.round(b.score)), tries: n.bots().flying.map((f) => f.tries) };
})()
```

Zweiter Aufruf (`$SECOND`):

```js
(() => {
  const saved = JSON.parse(sessionStorage.getItem('saved')).bests, { memory, flying } = window.netzschwinger.bots();
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  return { loaded: memory.length, scores: memory.map((b) => Math.round(b.score)), samePool: same(memory, saved), tries: flying.map((f) => f.tries), flyingSaved: flying.map((f, i) => same(f.trial, saved[i % saved.length].trial)) };
})()
```

Ausgabe (keine Konsolenfehler):

```
--eval: {"before":null,"entries":3,"scoresAfter60s":[584,158],"scoresAfter300s":[1650,631,351],"tries":[8,5,5]}
--reload: {"loaded":3,"scores":[1650,631,351],"samePool":true,"tries":[1,1,1],"flyingSaved":[true,true,true]}
```

Die Zahlen schwanken von Lauf zu Lauf (Zufall ohne festen Startwert); entscheidend sind `samePool` und `flyingSaved`.

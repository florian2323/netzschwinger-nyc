# Task 101: Bots im Zeitrennen (2026-12-05)

Ein Chrome ohne Fenster, zwei Seitenaufrufe nacheinander, 3 Bots, Strecke `kurz`. Vorgespult mit `window.netzschwinger.learn`. Die Bestzeit des Spielers steht zur Probe auf 999.

```sh
node scripts/browser-check.mjs --eval "$FIRST" --reload "$SECOND"
```

Erster Aufruf (`$FIRST`):

```js
(() => {
  const n = window.netzschwinger;
  localStorage.setItem('netzschwinger.best.kurz', '999');
  n.race('kurz');
  const start = n.bots();
  n.learn(300);
  const { route, legs, flying } = n.bots();
  const stored = localStorage.getItem('netzschwinger.bots.route.kurz');
  sessionStorage.setItem('saved', stored);
  return { route,  goals: flying.map((f) => f.best), tries: flying.map((f) => f.tries), legs: legs.length, storedLegs: JSON.parse(stored)?.legs.length, playerBest: localStorage.getItem('netzschwinger.best.kurz') };
})()
```

Zweiter Aufruf (`$SECOND`):

```js
(() => {
  const n = window.netzschwinger, saved = JSON.parse(sessionStorage.getItem('saved')).legs;
  n.race('kurz');
  const key = (l) => JSON.stringify([l.trial, l.drifts, l.score]);
  const start = n.bots();
  const sameKnowledge = JSON.stringify(start.legs.map(key)) === JSON.stringify(saved.map(key));
  const first = start.flying.map(() => 0);
  let s = start;
  for (let t = 0; t < 900 && s.flying.some((f) => f.tries === 1); t++) {
    n.learn(1);
    s = n.bots();
    s.flying.forEach((f, i) => { if (f.tries === 1) first[i] = Math.max(first[i], f.goals, f.best); });
    s.flying.forEach((f, i) => { if (f.tries === 2 && !first[i]) first[i] = 0; });
  }
  const best = s.flying.map((f) => f.best);
  n.race();
  const free = n.bots().route;
  return { route: start.route, loaded: start.legs.length, sameKnowledge, goalsFirstTry: first, best, afterStop: free, playerBest: localStorage.getItem('netzschwinger.best.kurz') };
})()
```

Ausgabe mit `learn(300)` (keine Konsolenfehler):

```
--eval: {"route":"kurz","goals":[1,0,0],"tries":[2,5,8],"legs":1,"storedLegs":1,"playerBest":"999"}
--reload: {"route":"kurz","sameKnowledge":true,"goalsFirstTry":[1,1,1],"best":[1,1,1],"playerBest":"999"}
```

Mit `learn(1500)` im ersten Aufruf: nach dem Neuladen im 1. Versuch alle 3 Bots 1 Ziel, beim Weiterlernen erreicht einer 2 von 2; nach Rennende fliegen wieder die freien Bots (`afterStop: null`), Bestzeit weiter 999.

`goals` ist die höchste Zielzahl je Bot. Die Zahlen schwanken von Lauf zu Lauf (Zufall ohne festen Startwert).

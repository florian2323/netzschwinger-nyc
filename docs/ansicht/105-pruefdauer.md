# Task 105: Prüfdauer vor und nach der Aufteilung

Gemessen 2026-12-06 auf dem Mac mini (4 Kerne). Vitest rechnet Dateien nebeneinander, deshalb ist die Gesamtzeit viel kleiner als die Summe.

| Befehl | Gesamtzeit |
|---|---|
| vorher: Testteil von `npm run check` (46 Dateien, ohne Gebäude und Browser) | 1517 s (25 min) |
| nachher: `npm run check` ganz (43 Dateien, Gebäude, Browser) | 363 s und 277 s (zwei Läufe) |
| nachher: `npm run check:bots` (3 Dateien) | 1334 s (22 min) |

Testnamen und Ergebnisse verglichen: vorher 387 (385 grün, 2 Suchläufe übersprungen), nachher in beiden Befehlen zusammen dieselben 387. An den Testdateien ist nichts geändert.

Verschoben sind ganze Dateien, also auch die schnellen Prüfungen in `tests/bot.test.js`. In `check` bestimmt jetzt `tests/bounce.test.js` die Dauer (rund 280 s).

Je Datei (Summe der Testzeiten):

| Testdatei | vorher (s) | `check` nachher (s) | `check:bots` nachher (s) |
|---|---|---|---|
| `tests/race-route.test.js` | 1506.6 | – | 1322.5 |
| `tests/island-route.test.js` | 1203.4 | – | 1044.3 |
| `tests/bot.test.js` | 342.2 | – | 433.4 |
| `tests/bounce.test.js` | 283.7 | 282.2 | – |
| `tests/swing-probe.test.js` | 90.5 | 114.9 | – |
| `tests/stall.test.js` | 52.7 | 57.4 | – |
| `tests/nyc.test.js` | 36.4 | 46.1 | – |
| `tests/wrap.test.js` | 17.2 | 23.9 | – |
| `tests/buildings-bin.test.js` | 15.6 | 21.7 | – |
| `tests/crossing.test.js` | 15.1 | 19.1 | – |
| `tests/rope.test.js` | 9.4 | 11.6 | – |
| `tests/anchor-aim.test.js` | 8.6 | 10.8 | – |
| `tests/bridge-details.test.js` | 4.8 | 6.1 | – |
| `tests/web.test.js` | 2.4 | 3.5 | – |
| `tests/wall-lift.test.js` | 1.8 | 2.3 | – |
| `tests/bridges.test.js` | 1.3 | 1.6 | – |
| `tests/street.test.js` | 1.2 | 1.7 | – |
| `tests/landmarks.test.js` | 1.2 | 1.7 | – |
| `tests/poles.test.js` | 1.0 | 1.3 | – |
| `tests/movement.test.js` | 1.0 | 1.3 | – |
| `tests/reel-wall.test.js` | 0.7 | 1.0 | – |
| `tests/corner.test.js` | 0.7 | 0.9 | – |
| `tests/sound.test.js` | 0.6 | 0.7 | – |
| `tests/lamps.test.js` | 0.5 | 0.7 | – |
| `tests/a-bis-z.test.js` | 0.5 | 0.6 | – |
| `tests/grid.test.js` | 0.4 | 0.6 | – |
| `tests/stairs.test.js` | 0.3 | 0.4 | – |
| `tests/ghost.test.js` | 0.2 | 0.2 | – |
| `tests/osm.test.js` | 0.1 | 0.2 | – |
| `tests/camera.test.js` | 0.1 | 0.1 | – |
| `tests/ortho.test.js` | 0.1 | 0.2 | – |
| `tests/world-buildings.test.js` | 0.0 | 0.0 | – |
| `tests/wayfinder.test.js` | 0.0 | 0.0 | – |
| `tests/follow.test.js` | 0.0 | 0.0 | – |
| `tests/race.test.js` | 0.0 | 0.0 | – |
| `tests/buildings.test.js` | 0.0 | 0.0 | – |
| `tests/avatar.test.js` | 0.0 | 0.0 | – |
| `tests/architektur.test.js` | 0.0 | 0.0 | – |
| `tests/face.test.js` | 0.0 | 0.0 | – |
| `tests/goals.test.js` | 0.0 | 0.0 | – |
| `tests/figure.test.js` | 0.0 | 0.0 | – |
| `tests/facade.test.js` | 0.0 | 0.0 | – |
| `tests/merge.test.js` | 0.0 | 0.0 | – |
| `tests/ortho-stream.test.js` | 0.0 | 0.0 | – |
| `tests/gravity.test.js` | 0.0 | 0.0 | – |
| `tests/menu.test.js` | 0.0 | 0.0 | – |

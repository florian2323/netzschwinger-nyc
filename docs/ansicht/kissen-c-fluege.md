# `?kissen=c`: Flugtest auf zwei echten Blöcken

Nachmessen: `node scripts/kissen-fluege.mjs` (Spielcode, 20 m/s, ohne Schwerkraft und Seil). Karten der beiden
Ausschnitte: `docs/ansicht/kissen-skizze.html` und `docs/ansicht/kissen-skizze-midtown.html`.

- **Straßenflug:** Start in der Straße, mindestens 8 m von jedem Haus, Richtung entlang der Straße ±15°, 100 m weit.
- **Frontal auf Ecke:** senkrecht auf eine Wand, Treffer 0,5, 1,5 oder 3 m neben einer freien Hausecke (kein Nachbar
  bis 5 m, sonst spannt das Kissen dort weiter und es gibt keine Ecke).
- **Frontal auf Wandmitte:** senkrecht auf die Mitte derselben Wände. Soll stehen bleiben („Pech“).

| Ausschnitt | Fall | Flüge | Standard | ?kissen=b | ?kissen=c |
| --- | --- | --- | --- | --- | --- |
| Block 1 (-190, 1690), 15 m | Strassenflug | 150 | 27 stehen, 89 unter 80 % | 102 stehen, 1 unter 80 % | 19 stehen, 10 unter 80 % |
| Block 1 (-190, 1690), 15 m | frontal auf Ecke | 117 | 105 stehen, 3 unter 80 % | 55 stehen, 2 unter 80 % | 9 stehen, 24 unter 80 % |
| Block 1 (-190, 1690), 15 m | frontal auf Wandmitte | 33 | 28 stehen, 5 unter 80 % | 33 stehen, 0 unter 80 % | 28 stehen, 1 unter 80 % |
| Midtown (300, -300), 30 m | Strassenflug | 150 | 13 stehen, 70 unter 80 % | 71 stehen, 1 unter 80 % | 12 stehen, 2 unter 80 % |
| Midtown (300, -300), 30 m | frontal auf Ecke | 127 | 115 stehen, 10 unter 80 % | 61 stehen, 0 unter 80 % | 11 stehen, 34 unter 80 % |
| Midtown (300, -300), 30 m | frontal auf Wandmitte | 40 | 34 stehen, 6 unter 80 % | 39 stehen, 0 unter 80 % | 35 stehen, 1 unter 80 % |

„unter 80 %“: nicht stehen geblieben, aber unterwegs langsamer als 80 % des Starttempos.

## Was die Stopps bei `?kissen=c` sind

- **Straßenflug** (einmal nachgezählt): Block 1: 12 frontal auf eine Wandmitte (Pech, gewollt), 3 frontal auf eine
  Ecke (2–5° zur Wand), 8 sind ein Fehler des Tests: Das Haus nyc1009592 ist genau 15,0 m hoch, ohne Schwerkraft
  „landet“ man auf seinem Dach und steht. Midtown: alle 8 frontal auf eine Wandmitte.
- **Frontal auf Ecke** (Block 1, 117 Flüge): bei 0,5 und 1,5 m neben der Ecke 73 gut, 7 Stopps, 4 langsam; bei 3 m
  11 gut, 2 Stopps, 20 langsam. Bei 3 m wird man umgelenkt, streift danach aber die Hauswand und verliert etwa ein
  Drittel des Tempos.

Nicht gemessen: mit Schwerkraft und Seil, im Spiel gespielt.

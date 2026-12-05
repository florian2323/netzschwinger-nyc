# Task 67: Abprallen (2026-12-04)

Gemessen mit `tests/bounce.test.js` (echte Physik, flache Wand, 2 s je Anflug). Winkel zur Wand 0–80°, Tempo 12/20/28 m/s, ohne und mit gehaltenem W (in Flugrichtung, also in die Wand), ohne und mit Seil (Anker an der Fassade voraus).

**Überraschend** (mehr als 30° von der Wandrichtung weg oder mehr als 3 m höher als derselbe Flug ohne Wand): vorher 2 von 108, nachher 0.

- Ausreißer: W gehalten, 80°, 12 m/s: 44° weg, ohne und mit Seil. Nachher 25°.
- Ursache: Bei Wandberührung warf ein fester Abstoß von 2 m/s einen weg, auch wenn entlang der Wand nur 2 m/s übrig waren. Drückte W weiter, drehte der nächste Schritt den Abstoß wieder in die Wand, und das Polster machte daraus Tempo.
- Neue Regel (`src/player/movement.js`): Der Abstoß geht immer gegen die versuchte Bewegung und dreht die Richtung höchstens 25° von der Wand weg. Wer entlang der Wand praktisch steht (unter 0,5 m/s), wird wie bisher mit 2 m/s gelöst. Alte Regel: `?abprall=a` (gilt auch für die Bots).
- Nebenwirkung: Mit W und Seil endet man 0 bis 3 m tiefer als mit der alten Regel.
- Nicht in der Reihe: Hausecken und echte Gebäude; noch kein Mensch hat die neue Regel gespielt.

Zelle: größter Winkel von der Wandrichtung weg / Höhe gegenüber demselben Flug ohne Wand.

| Taste | Seil | m/s | Anflug | vorher | nachher |
|---|---|---|---|---|---|
| - | nein | 12 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 12 | 10° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 12 | 20° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 12 | 30° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 12 | 40° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 12 | 50° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 12 | 60° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 12 | 70° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 12 | 80° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 20 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 20 | 10° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 20 | 20° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 20 | 30° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 20 | 40° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 20 | 50° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 20 | 60° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 20 | 70° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 20 | 80° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 28 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 28 | 10° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 28 | 20° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 28 | 30° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 28 | 40° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 28 | 50° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 28 | 60° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 28 | 70° | 0° / 0.0 m | 0° / 0.0 m |
| - | nein | 28 | 80° | 0° / 0.0 m | 0° / 0.0 m |
| - | ja | 12 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| - | ja | 12 | 10° | 0° / 0.0 m | 0° / 0.0 m |
| - | ja | 12 | 20° | 0° / 0.0 m | 0° / 0.0 m |
| - | ja | 12 | 30° | 0° / 0.0 m | 0° / 0.0 m |
| - | ja | 12 | 40° | 0° / 0.5 m | 0° / 0.5 m |
| - | ja | 12 | 50° | 0° / 0.4 m | 0° / 0.4 m |
| - | ja | 12 | 60° | 0° / -0.5 m | 0° / -0.5 m |
| - | ja | 12 | 70° | 0° / -3.8 m | 0° / -3.8 m |
| - | ja | 12 | 80° | 0° / -4.6 m | 0° / -4.6 m |
| - | ja | 20 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| - | ja | 20 | 10° | 0° / 0.0 m | 0° / 0.0 m |
| - | ja | 20 | 20° | 0° / 0.0 m | 0° / 0.0 m |
| - | ja | 20 | 30° | 0° / 0.5 m | 0° / 0.5 m |
| - | ja | 20 | 40° | 0° / 0.8 m | 0° / 0.8 m |
| - | ja | 20 | 50° | 0° / 0.3 m | 0° / 0.3 m |
| - | ja | 20 | 60° | 0° / -2.4 m | 0° / -2.4 m |
| - | ja | 20 | 70° | 0° / -9.3 m | 0° / -9.3 m |
| - | ja | 20 | 80° | 0° / -12.8 m | 0° / -12.8 m |
| - | ja | 28 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| - | ja | 28 | 10° | 0° / 0.0 m | 0° / 0.0 m |
| - | ja | 28 | 20° | 0° / 0.4 m | 0° / 0.4 m |
| - | ja | 28 | 30° | 0° / 0.6 m | 0° / 0.6 m |
| - | ja | 28 | 40° | 0° / 0.9 m | 0° / 0.9 m |
| - | ja | 28 | 50° | 0° / -0.1 m | 0° / -0.1 m |
| - | ja | 28 | 60° | 0° / -5.0 m | 0° / -5.0 m |
| - | ja | 28 | 70° | 0° / -16.4 m | 0° / -16.4 m |
| - | ja | 28 | 80° | 0° / -24.0 m | 0° / -24.0 m |
| W | nein | 12 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| W | nein | 12 | 10° | 0° / 0.0 m | 0° / 0.0 m |
| W | nein | 12 | 20° | 9° / 0.0 m | 9° / 0.0 m |
| W | nein | 12 | 30° | 9° / 0.0 m | 9° / 0.0 m |
| W | nein | 12 | 40° | 9° / 0.0 m | 9° / 0.0 m |
| W | nein | 12 | 50° | 10° / 0.0 m | 10° / 0.0 m |
| W | nein | 12 | 60° | 11° / 0.0 m | 11° / 0.0 m |
| W | nein | 12 | 70° | 16° / 0.0 m | 16° / 0.0 m |
| W | nein | 12 | 80° | 44° / 0.0 m | 25° / 0.0 m |
| W | nein | 20 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| W | nein | 20 | 10° | 6° / 0.0 m | 6° / 0.0 m |
| W | nein | 20 | 20° | 6° / 0.0 m | 6° / 0.0 m |
| W | nein | 20 | 30° | 6° / 0.0 m | 6° / 0.0 m |
| W | nein | 20 | 40° | 6° / 0.0 m | 6° / 0.0 m |
| W | nein | 20 | 50° | 6° / 0.0 m | 6° / 0.0 m |
| W | nein | 20 | 60° | 7° / 0.0 m | 7° / 0.0 m |
| W | nein | 20 | 70° | 9° / 0.0 m | 9° / 0.0 m |
| W | nein | 20 | 80° | 30° / 0.0 m | 25° / 0.0 m |
| W | nein | 28 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| W | nein | 28 | 10° | 4° / 0.0 m | 4° / 0.0 m |
| W | nein | 28 | 20° | 4° / 0.0 m | 4° / 0.0 m |
| W | nein | 28 | 30° | 4° / 0.0 m | 4° / 0.0 m |
| W | nein | 28 | 40° | 4° / 0.0 m | 4° / 0.0 m |
| W | nein | 28 | 50° | 4° / 0.0 m | 4° / 0.0 m |
| W | nein | 28 | 60° | 5° / 0.0 m | 5° / 0.0 m |
| W | nein | 28 | 70° | 7° / 0.0 m | 7° / 0.0 m |
| W | nein | 28 | 80° | 22° / 0.0 m | 22° / 0.0 m |
| W | ja | 12 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| W | ja | 12 | 10° | 0° / 0.0 m | 0° / 0.0 m |
| W | ja | 12 | 20° | 10° / 0.0 m | 11° / 0.0 m |
| W | ja | 12 | 30° | 10° / 0.2 m | 12° / -1.0 m |
| W | ja | 12 | 40° | 11° / -0.3 m | 13° / -2.0 m |
| W | ja | 12 | 50° | 11° / -1.6 m | 13° / -3.7 m |
| W | ja | 12 | 60° | 11° / -4.4 m | 13° / -6.7 m |
| W | ja | 12 | 70° | 16° / -10.4 m | 25° / -12.9 m |
| W | ja | 12 | 80° | 44° / -13.8 m | 25° / -15.8 m |
| W | ja | 20 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| W | ja | 20 | 10° | 9° / 0.0 m | 9° / 0.0 m |
| W | ja | 20 | 20° | 9° / 0.3 m | 10° / -0.3 m |
| W | ja | 20 | 30° | 11° / 0.1 m | 12° / -1.1 m |
| W | ja | 20 | 40° | 12° / -0.5 m | 13° / -2.2 m |
| W | ja | 20 | 50° | 12° / -2.4 m | 13° / -4.3 m |
| W | ja | 20 | 60° | 11° / -7.0 m | 13° / -9.2 m |
| W | ja | 20 | 70° | 13° / -16.7 m | 21° / -19.3 m |
| W | ja | 20 | 80° | 30° / -23.2 m | 25° / -25.8 m |
| W | ja | 28 | 0° | 0° / 0.0 m | 0° / 0.0 m |
| W | ja | 28 | 10° | 8° / 0.0 m | 8° / 0.0 m |
| W | ja | 28 | 20° | 10° / 0.3 m | 10° / -0.4 m |
| W | ja | 28 | 30° | 16° / 0.0 m | 16° / -1.1 m |
| W | ja | 28 | 40° | 22° / -0.8 m | 21° / -1.8 m |
| W | ja | 28 | 50° | 22° / -2.7 m | 21° / -3.9 m |
| W | ja | 28 | 60° | 15° / -8.1 m | 15° / -10.2 m |
| W | ja | 28 | 70° | 13° / -21.9 m | 17° / -24.5 m |
| W | ja | 28 | 80° | 22° / -32.4 m | 25° / -35.2 m |

## Task 80: Hausecke und echte Gebäude (2026-12-05)

Gleiche Anflüge (0–80°, 12/20/28 m/s, W, Seil; 108 je Zeile) und gleiche Grenze, in `tests/bounce.test.js`. Ecke: erfundenes Haus, Anflug genau auf die Kante und 1,5 m daneben; bis 45° zählt die Front als nähere Wandrichtung, darüber die Seite. Echte Gebäude: fünf Fassaden aus den Stadtdaten, zwei davon schräg zum Straßenraster.

**Was nicht mitzählt:** alles hinter dem Ende der gemessenen Fassade (dort stehen Nachbarhäuser und Vorsprünge), und nach einem Halt an der Wand alles ab dem Moment, in dem das Seil wieder spannt (Pendeln zum Anker, kein Abprallen).

- Ausreißer vorher: an der Kante und an den schrägen Fassaden (Tabelle).
- Ursache: Schräge Fassaden sind Treppen aus Quadern. Der Abstoß wirkt gegen die Stufe, nicht gegen die schräge Wand: 25° plus bis 14° Schräge. Beim frontalen Halt (auch genau auf die Kante) warf der Abstoß mit 2 m/s zurück.
- Neue Regel (`src/player/movement.js`): Abstoß dreht höchstens 15° (vorher 25°); steht man, löst man sich mit 0,5 m/s (vorher 2 m/s). Bisherige Regel: `?abprall=b`.
- 0,5 m/s liegt unter der Messschwelle von 1 m/s: Ein frontaler Halt zählt damit als Stehenbleiben, nicht als Richtung.
- Noch von keinem Menschen gespielt.

Zellen: Anflüge mit Wandkontakt (neue Regel), überraschende Anflüge je Regel (`a` erste, `b` vor Task 80), größter Winkel / größter Höhengewinn.

| Szene | Kontakt | `a` | `b` (vorher) | nachher | größter Wert vorher | größter Wert nachher |
|---|---|---|---|---|---|---|
| Ecke -1.5 m | 102 | 6 | 0 | 0 | 25° / 0.0 m | 15° / 0.0 m |
| Ecke 0 m | 100 | 38 | 24 | 0 | 90° / 0.0 m | 0° / 0.0 m |
| Ecke 1.5 m | 97 | 0 | 0 | 0 | 17° / 0.0 m | 16° / 0.0 m |
| schraeg nyc1082273 | 96 | 10 | 10 | 0 | 37° / 0.0 m | 27° / 0.0 m |
| schraeg nyc1087980 | 96 | 2 | 2 | 0 | 31° / 0.0 m | 29° / 0.0 m |
| gerade nyc1083631 | 96 | 2 | 0 | 0 | 25° / 0.0 m | 15° / 0.0 m |
| gerade nyc1017097 | 96 | 2 | 0 | 0 | 25° / 0.0 m | 15° / 0.0 m |
| gerade nyc1015859 | 96 | 2 | 0 | 0 | 25° / 0.0 m | 15° / 0.0 m |

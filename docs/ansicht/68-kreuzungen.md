# Task 68: Kreuzungen (2026-12-04)

Gemessen mit `tests/crossing.test.js`: Testflug über die 5th Avenue in der echten Stadt (`tests/fixtures/cross-flight.js`), 10 Starts (5 Stellen, 60 und 80 m hoch), Seil automatisch. Querstraßen alle 80 m (angenommen).

- Geradeaus (nur W) über 5 Querstraßen: vorher bis 180° Abweichung (der Flug schwang zurück), nachher 0°.
- 90° mit gehaltenem D: nachher 37 bis 137 m Weg (Grenze 160 m). Vorher gab es kein gesteuertes Abbiegen; die Werte „vorher“ zeigen, nach wie viel Weg die Richtung zufällig 90° erreichte.
- Regel (`src/physics/rope.js`): Wer höchstens 30° neben der Flugrichtung schaut und einen Treffer höchstens 45° seitlich hat, dessen Drehpunkt wird auf die Flugbahn gedreht. A oder D am Seil dreht Flugrichtung und Drehpunkt mit 60°/s. Alte Fassung: `?kreuzung=a`. Gilt auch für die Bots.
- Die Anker-Wahl selbst ist unverändert: Der genau angepeilte Mast gewinnt weiter (Task 52); gedreht wird nur der Drehpunkt, der Faden ist weiter bis zum Mast gezeichnet.
- Nicht gemessen: andere Straßen als die 5th Avenue, ob die Kurve in der Querstraße landet (nur Richtung und Weg). Noch von niemandem gespielt.

| Start z | Höhe | geradeaus vorher (Weg / Abweichung) | geradeaus nachher | 90° vorher | 90° nachher |
|---|---|---|---|---|---|
| 500 | 60 | 388 m / 180° | 420 m / 0° | 148 m | 111 m |
| 500 | 80 | 239 m / 180° | 420 m / 0° | 99 m | 37 m |
| 300 | 60 | 135 m / 180° | 420 m / 0° | 146 m | 46 m |
| 300 | 80 | 249 m / 177° | 420 m / 0° | 174 m | 45 m |
| 100 | 60 | 419 m / 180° | 420 m / 0° | 106 m | 92 m |
| 100 | 80 | 419 m / 180° | 420 m / 0° | 100 m | 66 m |
| -100 | 60 | 67 m / 180° | 420 m / 0° | 64 m | 118 m |
| -100 | 80 | 304 m / 180° | 420 m / 0° | 292 m | 61 m |
| -300 | 60 | 420 m / 180° | 420 m / 0° | 444 m | 92 m |
| -300 | 80 | 392 m / 180° | 420 m / 0° | nicht | 137 m |

## Weitere Straßen (Task 81, 2026-12-05)

Je Strecke 10 Starts (5 Stellen, 60 und 80 m hoch), gleiche Regeln wie oben; nichts am Spiel geändert. Strecken: Park Avenue (x = 392, nach Norden, 400 m), 42nd Street (z = -686, Ost und West, 920 m über 5 Avenues), Broadway (schräg, rund 18° westlich von Nord, 400 m). Lage der Straßen aus den Gebäudedaten gesucht (freie Linien), Namen nach der Lage zugeordnet (nicht geprüft).

- **Geradeaus:** 0° Abweichung in allen 40 Flügen. 38 kommen über die ganze Strecke.
- **Zwei Flüge enden früher** (Park Avenue 0/60 nach 294 m, 400/60 nach 383 m): am Boden (y = 0) an einem 125 bzw. 236 m langen Seil mit Anker in 160 bzw. 154 m Höhe. Das Seil ist länger als der Anker hoch ist. Abhilfe: Task 84. Der Testflug holt nie ein (Leertaste); ein Spieler kann das.
- **90° mit D:** 30 von 40 innerhalb von 160 m. Die übrigen 10 brauchen 173 bis 652 m oder schaffen es nicht (42nd West 60/60). Ursache: D wirkt nur am Seil, ohne Seil fliegt die Figur geradeaus; in den nachgemessenen Fällen hing sie während der Kurve nur 33 bis 73 % der Zeit am Seil. Teils fällt dabei das waagerechte Tempo fast auf 0, dort sagt der Winkel wenig. Abhilfe: Task 83.
- **Ende in Straße oder Fassade:** von 39 geschafften Kurven steht bei 11 in den nächsten 80 m ein Haus in Flughöhe (42nd Ost 7, Broadway 3, Park Avenue 1). Gedreht wird frei, die Regel kennt keine Straßen, und der Testflug drückt D immer nach einem Block, nicht passend zur Querstraße. Am Broadway zeigt eine 90°-Kurve ohnehin schräg zum Raster. Ob ein Spieler das als Problem empfindet, ist offen.

| Strecke | Start (Stelle/Höhe) | geradeaus (Weg / Abweichung) | 90° mit D | 80 m nach der Kurve |
|---|---|---|---|---|
| Park Avenue | 0/60 | 294 m / 0° | 87 m | frei |
| Park Avenue | 0/80 | 420 m / 0° | 144 m | frei |
| Park Avenue | 100/60 | 420 m / 0° | 50 m | frei |
| Park Avenue | 100/80 | 420 m / 0° | 128 m | frei |
| Park Avenue | 200/60 | 420 m / 0° | 49 m | frei |
| Park Avenue | 200/80 | 420 m / 0° | 50 m | frei |
| Park Avenue | 300/60 | 420 m / 0° | 363 m | frei |
| Park Avenue | 300/80 | 420 m / 0° | 78 m | Haus in 74 m |
| Park Avenue | 400/60 | 383 m / 0° | 101 m | frei |
| Park Avenue | 400/80 | 420 m / 0° | 227 m | frei |
| 42nd Street Ost | 0/60 | 940 m / 0° | 188 m | Haus in 30 m |
| 42nd Street Ost | 0/80 | 940 m / 0° | 190 m | Haus in 30 m |
| 42nd Street Ost | 20/60 | 940 m / 0° | 104 m | frei |
| 42nd Street Ost | 20/80 | 940 m / 0° | 104 m | frei |
| 42nd Street Ost | 40/60 | 940 m / 0° | 83 m | frei |
| 42nd Street Ost | 40/80 | 940 m / 0° | 173 m | Haus in 18 m |
| 42nd Street Ost | 60/60 | 940 m / 0° | 113 m | Haus in 62 m |
| 42nd Street Ost | 60/80 | 940 m / 0° | 156 m | Haus in 54 m |
| 42nd Street Ost | 80/60 | 940 m / 0° | 95 m | Haus in 60 m |
| 42nd Street Ost | 80/80 | 940 m / 0° | 96 m | Haus in 60 m |
| 42nd Street West | 0/60 | 940 m / 0° | 35 m | frei |
| 42nd Street West | 0/80 | 940 m / 0° | 34 m | frei |
| 42nd Street West | 20/60 | 940 m / 0° | 121 m | frei |
| 42nd Street West | 20/80 | 940 m / 0° | 652 m | frei |
| 42nd Street West | 40/60 | 940 m / 0° | 87 m | frei |
| 42nd Street West | 40/80 | 940 m / 0° | 89 m | frei |
| 42nd Street West | 60/60 | 940 m / 0° | nicht | - |
| 42nd Street West | 60/80 | 940 m / 0° | 104 m | frei |
| 42nd Street West | 80/60 | 940 m / 0° | 58 m | frei |
| 42nd Street West | 80/80 | 940 m / 0° | 50 m | frei |
| Broadway | -100/60 | 420 m / 0° | 123 m | frei |
| Broadway | -100/80 | 420 m / 0° | 115 m | frei |
| Broadway | -50/60 | 420 m / 0° | 202 m | frei |
| Broadway | -50/80 | 420 m / 0° | 122 m | frei |
| Broadway | 0/60 | 420 m / 0° | 220 m | frei |
| Broadway | 0/80 | 420 m / 0° | 124 m | frei |
| Broadway | 50/60 | 420 m / 0° | 136 m | Haus in 72 m |
| Broadway | 50/80 | 420 m / 0° | 138 m | Haus in 78 m |
| Broadway | 100/60 | 420 m / 0° | 83 m | Haus in 78 m |
| Broadway | 100/80 | 420 m / 0° | 183 m | frei |

## Kurve ohne gespanntes Seil (Task 83, 2026-12-05)

Regel: Eine am Seil mit A oder D angefangene Kurve dreht ohne Seil mit 60°/s weiter, solange dieselbe Taste gehalten bleibt. Loslassen der Taste oder Landen beendet sie; wer A/D erst in der Luft drückt, verschiebt sich nur wie bisher. Bisherige Regel: `?kurve=a`. Gleiche Strecken und Starts wie bei Task 81.

| 40 Flüge, weitere Straßen | vorher | nachher |
|---|---|---|
| 90° länger als 160 m oder nicht geschafft | 10 | 3 |
| Haus in Flughöhe in 80 m nach der Kurve | 11 von 39 | 12 von 40 |

Verbleibende drei (nachgemessen: in allen greift während der Kurve das Polster vor einem Haus, die Richtung springt um rund 100 bis 160° und das waagerechte Tempo fällt auf 1 bis 2 m/s):

| Strecke | Start | vorher | nachher |
|---|---|---|---|
| Park Avenue | 300/60 | 363 m | 201 m |
| 42nd Street Ost | 40/60 | 83 m | 182 m (neu über der Grenze) |
| 42nd Street West | 60/60 | nicht | 248 m |

Die 5th Avenue (Task 68) bleibt innerhalb der Grenzen. Noch von niemandem gespielt.

## Zu langes Seil über der Straße (Task 84, 2026-12-05)

Regel: Führt der Bogen unter 5 m (Seil länger als sein Punkt hoch ist, minus 5 m), sinkt die Figur am Seil höchstens mit 1,5/s je Meter über dieser Höhe; es wird nur Tempo weggenommen. Aus 30 m/s Fall greift das rund 25 m über der Straße. Bisherige Regel: `?boden=a`. Gilt auch für die Bots.

| Park Avenue, geradeaus | vorher | nachher |
|---|---|---|
| Start 0/60 | 294 m, am Boden | 420 m |
| Start 400/60 | 383 m, am Boden | 420 m |

Alle 40 Flüge auf den weiteren Straßen kommen über die ganze Strecke. Kurven länger als 160 m: weiter dieselben 3; Haus in Flughöhe nach der Kurve: weiter 12 von 40 (an anderen Starts). Die Tabellen oben sind die Stände von damals. Die aufgezeichneten Flüge zur Süd- und Nordspitze flogen mit zu langem Seil knapp über der Straße und wurden neu gesucht. Noch von niemandem gespielt.

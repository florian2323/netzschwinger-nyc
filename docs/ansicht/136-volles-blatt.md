# 136 Volles Kinderbild beim Speichern (2026-12-07)

Messung im Browser (Chrome ohne Fenster, `scripts/browser-check.mjs --eval`), Gesicht, Striche zufällig in allen 10 Farben und 3 Dicken, je 40 Punkte, quer über das ganze Blatt. Größe gelesen aus dem PNG-Kopf der gespeicherten Zeichnung.

| Striche | Größe | Zeichen (Grenze 60 000) |
|---|---|---|
| 50 | 256 px | 51 190 |
| 100 | 256 px | 30 966 |
| 150 | 256 px | 40 974 |
| 200 | 256 px | 44 994 |
| 250 | 256 px | 40 794 |
| 300 | 256 px | 36 370 |

Weitermalen (gespeichert, Editor neu öffnen, ein Strich, speichern): Runde 1 bis 3 bleiben 256 px (36 866 / 37 162 / 37 186 Zeichen); keine Unschärfe, weil PNG ohne Verlust ist und der Untergrund in derselben Größe geladen wird.

Ergebnis: Ein von Hand bemaltes Blatt bleibt in der Messung auf 256 px und unter der Grenze (Spitze 51 190 bei 50 dichten Strichen; mehr Striche decken Fläche, PNG wird kleiner). Verloren ging nichts. Nur Pixelrauschen könnte die Grenze reißen. Die Lücke blieb aber: zu großes Bild wurde still zu „keine Zeichnung“. Behoben mit `drawingToSave` (`src/ui/zeichenblatt.js`): scheitert auch 96 px, bleibt die bisher gespeicherte Zeichnung stehen. Test in `tests/zeichenblatt.test.js`.

## Nachtrag Task 160: Blatt 512 px (2026-12-07)

Gleiche Art Messung: 50 / 100 / 150 Striche ergeben 94 602 / 107 090 / 70 206 Zeichen, alle bleiben 512 px. Grenze `MAX_DRAWING_CHARS` darum 60 000 → 200 000. Folge (geschätzt): in die Sammlung passen bei rund 5 MB Browserspeicher etwa 50 volle Bilder, danach kommt die Meldung „Speicher voll“.

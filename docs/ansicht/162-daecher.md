# Task 162: Dächer wie die Wände (2026-12-07)

Bilder: `162-vorher-{weit,mittel,nah}.png` und `162-nachher-{weit,mittel,nah}.png`.

## Farbabstand Dach zu Wand (CIELab, kleiner = ähnlicher)
Zehn Häuser im Umkreis von 600 m ums Empire State Building, Grundfläche über 15 × 15 m. Gerechnet, nicht aus dem Bild
gemessen: Farben ohne Licht, Mischung wie in `src/world/ortho.js`, ein Luftbild-Pixel in der Dachmitte; ohne Dachkante.

| Haus | vorher | nachher |
|---|---:|---:|
| nyc1000000-3 | 26,6 | 14,2 |
| nyc1015175-1 | 34,8 | 17,5 |
| nyc1015266-4 | 15,3 | 9,7 |
| nyc1015873-1 | 35,9 | 17,1 |
| nyc1016011 | 39,5 | 12,3 |
| nyc1016936 | 36,0 | 16,2 |
| nyc1017097-1 | 32,7 | 8,7 |
| nyc1017231 | 13,4 | 10,7 |
| nyc1035317 | 25,8 | 13,3 |
| nyc1087263-1 | 43,1 | 14,4 |
| Mittel | 30,3 | 13,4 |

## Leistung (`node scripts/perf.mjs`)
Zeichenaufrufe und Dreiecke an allen drei Stellen vorher und nachher gleich (166 / 178 / 219 Aufrufe mit Details).
Die Renderzeit der Software-Grafik schwankt zwischen zwei Läufen um das Mehrfache und belegt nichts; die Bildrate auf
echter Grafikkarte ist nicht gemessen. Neu je Dachpunkt sind nur wenige Rechenschritte, das Luftbild wird wie vorher
einmal gelesen.

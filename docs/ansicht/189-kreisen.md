# Task 189: Kreisen um das ESB statt Fallen

Messung mit `node scripts/esb-kreisen.mjs` (Physik und Reihenfolge wie `src/main.js`). Start oben auf dem ESB, in vier Richtungen
abspringen, nach 1, 2, 3 oder 4 s Seil an das Haus (Blick zum Gebäudemittelpunkt, erst waagerecht, sonst weiter nach unten zielen),
dann W, A, S, D oder keine Taste gehalten; gemessen werden die ersten 8 s nach dem Schuss. 16 Flüge je Zeile (Schüsse nach 1 und
2 s treffen oft nur die dünne Spitze, dann gibt es kein Seil und der Flug zählt nicht). „Kreisen“ = länger als 1,5 s auf gleicher Höhe (±5 m)
mit mehr als 5 m/s quer zur Linie zum Hausmittelpunkt; Pendeln zum Haus hin und weg zählt nicht.

Ergebnis: Flüge mit Kreisen über 1,5 s, von 16.

| Fassung | ohne Taste | W | A | S | D |
|---|---|---|---|---|---|
| heute | 0 | 4 | 4 | 2 | 4 |
| `?kreuzung=a&kurve=a` | 0 | 4 | 15 | 2 | 15 |
| `?kreuzung=a&kurve=a&seil=b` (Mischung aus 93) | 0 | 4 | 15 | 2 | 14 |
| `?seil=b` | 0 | 4 | 4 | 2 | 4 |
| `?luft=b` (neu, heute) | 0 | 2 | 0 | 4 | 0 |
| `?luft=b` mit Mischung aus 93 | 0 | 2 | 5 | 4 | 5 |

## Ursache
Ohne Taste kreist niemand: das Fallen geht in einen Pendelbogen zum Haus hin über. Mit A oder D (in der Mischung aus 93 ohne
Abbiegen) schiebt das Verschieben in der Luft (`AIR_SHIFT`, 12 m/s) den Bogen die ganze Zeit zur Seite; die Pendelebene dreht sich,
aus dem Fall am Haus wird ein Kreisen um das Haus (Winkel bis 334° in 8 s, quer bis 40 m/s). Die Mischung aus 93 behebt es also
nicht, sie macht es für A und D schlimmer (15 statt 4 von 16), weil dann nur noch das Verschieben wirkt. „Heute“ kreist es
bei A/D durch das Abbiegen (Task 68: die Flugrichtung dreht 60°/s), weniger oft.

## Änderung
`?luft=b` (Gameplay, Standard unverändert): am Seil und schneller als 10 m/s waagerecht wirkt das Verschieben nur zu einem Zehntel
(`ROPE_SHIFT_SHARE` in `src/player/movement.js`). Langsam, im Stand oder ohne Seil bleibt es bei vollem `AIR_SHIFT` (Ausweichen an
Kanten). Test `tests/kreisen.test.js`. Verbleibende Flüge mit Kreisen kommen aus den langsamen Abschnitten am Umkehrpunkt (dort
wirkt das Verschieben voll) und aus W/S, die den Bogen zum Haus hin oder weg schieben. Anteil 0 statt 0,1 ergab für die Mischung
A 3 und D 4 von 16 (kaum besser, aber dann hätte A/D am Seil im Schwung gar keine Wirkung), 0,25 ergab 9 bis 11 von 16.

Messskript und Werte sind Näherung: Seilschuss selbst gewählt (Blick zur Hausmitte), kein Spielerfehlverhalten nachgestellt.

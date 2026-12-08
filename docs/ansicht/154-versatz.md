# Task 154: versetzte Hauskanten mitten im Block (`?kissen=b`)

Vier echte Fassaden aus `data/nyc/buildings.json`. Flug entlang der Wand auf die Stufe zu: 0, 5, 10, 20° zur Wand hin,
12, 20, 28 m/s, verschiedene Abstände zur zurückgesetzten Wand (höchstens der Versatz), ohne Schwerkraft und Seil.
Je Zelle: Flüge mit Stillstand / kleinstes Tempo unterwegs.

| Haus an der Stufe | Stelle (x, z) | Versatz | ohne Schalter | `?kissen=b` vorher | `?kissen=b` jetzt |
| --- | --- | --- | --- | --- | --- |
| nyc1009205 | 325, 1693 | 1 m | 24 von 24 / 0 % | 15 von 24 / 0 % | 0 von 24 / 94 % |
| nyc1016020 | -170, -376 | 2 m | 48 von 48 / 0 % | 36 von 48 / 0 % | 0 von 48 / 94 % |
| nyc1080148 | -154, 1633 | 3 m | 60 von 60 / 0 % | 51 von 60 / 0 % | 0 von 60 / 94 % |
| nyc1088658 | -23, 1325 | 3 m | 60 von 60 / 0 % | 51 von 60 / 0 % | 0 von 60 / 100 % |

Regel (`stepPass` in `src/player/movement.js`): bis 20° zur Wand, Versatz bis 3 m, und vor der Stufe steht die
zurückgesetzte Wand. Dann wird man bei gleichem Tempo seitlich vorbeigeschoben. An Kreuzungen (davor Straße) gilt
weiter nur das Achteck bis 1,5 m.

Breitere Probe (einmalig, 20 m/s, 86 Stufen mit Versatz 0,5 bis 3 m bis 2,5 km um den Ursprung): an 83 kein Flug unter
90 % Endtempo, an 3 bleibt man bei flach schrägem Anflug noch stehen (an den Häusern nyc1015659, nyc1019520,
nyc1086134; Ursache nicht untersucht).

Nicht gemessen: Anflüge mit Seil und Schwerkraft. Noch von niemandem gespielt.

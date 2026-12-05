# Task 99: Bots zur Süd- und Nordspitze

Gemessen am 2026-12-05: je Lauf 6 Bots mit gemeinsamem Wissen, Aufbau wie `tests/fixtures/route-bots.js`, Bot-Code
unverändert, 4 Läufe gleichzeitig auf 4 Kernen (Zeiten daher eher zu hoch). Versatz = Zahl, die auf die Zufallsstartwerte
addiert wird. Einziges Ziel ist das Inselende, wenn nichts anderes dasteht; „Rest“ = Abstand zum Ziel am letzten
festgehaltenen Zwischenstand (Task 98).

## Süd: erreicht

| Variante | erreicht in Versuch | sonst: Rest |
|---|---:|---|
| Versatz 0 | – (2404 Versuche, 38 min) | 3011 m |
| Versatz 1000 | 203 | |
| Versatz 2000 | 860 | |
| Zwischenstand alle 100 statt 200 m | – (2914) | 3325 m |
| Zwischenstand erst ab 100 statt 60 m Höhe | – (4307) | 3036 m |
| Sackgasse erst nach 250 statt 100 Versuchen | 1768 | |

Folge: Ausnahme `sued` und ihre Eingabefolge sind entfernt; der Test fliegt Süd mit Versatz 1000. Das hängt am Glück
(Versatz 0 scheitert). Nach Physikänderungen kann ein anderer Versatz nötig werden. Die frühere Variante mit
Zwischenzielen alle 600 m (höchstens 7 von 10) ist nicht mehr nötig.

## Nord: nicht erreicht

Luftlinie rund 15 km.

| Variante | Versuche | Minuten | Stand |
|---|---:|---:|---|
| nur Endziel, Versatz 0 | 1502 | 38 | Rest 9166 m |
| nur Endziel, Versatz 1000 | 2703 | 54 | Rest 9388 m |
| nur Endziel, Versatz 2000 | 2102 | 52 | Rest 7550 m |
| nur Endziel, Versatz 1000, Sackgasse nach 250 | 3503 | 55 | Rest 9089 m |
| jedes fünfte Zwischenziel | 1401 | 40 | 2 von 6 Zielen |
| alle 28 Zwischenziele, Treffer erst ab 60 m Höhe | 2103 | 39 | 4 von 28 Zielen (verworfen) |

- Stelle: Die Läufe bleiben lange auf demselben Rest stehen (rund 13 050 m, 9100 bis 9450 m, 7600 m). Bei jedem fünften
  Zwischenziel standen Bots um (-920, -5100) in 40 m Höhe.
- Ursache: nicht belegt. Vermutung: Ein Zwischenstand liegt so, dass es von dort selten weitergeht; verworfen wird dann
  immer nur der letzte. Ein Zwischenziel selbst wird nie verworfen.
- Offen: Task 102.

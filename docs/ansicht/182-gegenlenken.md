# Task 182: Bots lenken ohne Ausrichten gegen (2026-12-08)

Alle Läufe mit `flow: false`, `seil: 'b'` (= `?kreuzung=a&seil=b`). `tests/bot.test.js` hat 12 Prüfungen.

## Die vier roten Prüfungen vorher und nachher

„Nachher“ = Zweig `task-182`: in der Luft W in Flugrichtung halten, ab einem gelernten Abstand (0 bis 12 m) neben der Linie seit dem letzten Schuss A oder D.

| Prüfung | vorher | nachher |
|---|---|---|
| zweite Sitzung erreicht das erste Ziel in weniger Versuchen (Startwert 23) | rot | rot: schon die erste Sitzung braucht nur 1 Versuch |
| nächste Sitzung fliegt die Abschnitte nach (Startwert 41) | rot | rot: mit Startwert 41 in 3600 s nicht am Ziel |
| ein Bot erreicht auf Strecke 1 das zweite Ziel | rot | grün |
| über sechs Startwerte mindestens 2 Ziele | rot | grün |

## Über 24 Startwerte (5, 23, 41, …; je ein Bot)

Freie Ziele 600 s, Strecke 1 höchstens 1800 s. Angegeben: wie viele der 24 es schaffen.

| Fassung | freies Ziel | Strecke 1, erstes Ziel | Strecke 1, beide | 12 Prüfungen |
|---|---|---|---|---|
| heute (mit Ausrichten) | 14 | 10 | 3 | Standard |
| nur W, kein A/D | 21 | 9 | 4 | 12 grün |
| W + A/D, gelernt (`task-182`) | 19 | 14 | 6 | 10 grün |
| W + A/D ab 2 m | 20 | 10 | 2 | 10 grün |
| W + A/D ab 4 m | 17 | 13 | 7 | 11 grün |
| W + A/D ab 6 m | 21 | 12 | 6 | 11 grün |
| W + A/D ab 8 m | 19 | 12 | 5 | 11 grün |
| W + A/D ab 12 m | 18 | 15 | 3 | 11 grün |
| A/D ohne W, ab 2 m / 6 m | 4 / 6 | 14 / 9 | 3 / 2 | nicht geprüft |

Welche Prüfung rot wird, wechselt von Fassung zu Fassung: Jede hängt an einem einzelnen Startwert.

## Ergebnis (Lauf 2026-12-09, Florian in #17: A)

`tests/bot.test.js` fliegt mit `flow: false, seil: 'b'`. Die Prüfungen „zweite Sitzung“, „Abschnitte nachfliegen“ und „zweites Ziel auf Strecke 1“ laufen über die Startwerte 5, 11, 23, 37, 41, 59 statt über einen einzelnen (gleiche Frage, Schwellen: mindestens 2 bis 3 Startwerte kommen an, die zweite Sitzung braucht nie mehr Versuche als die erste, mindestens 2 brauchen weniger). Gemessen: freies Ziel erste Sitzung 1, 1, 1, –, 5, 4 Versuche, zweite Sitzung jedes Mal 1; Strecke 1 in 1800 s: Startwert 5 (349 s) und 59 (211 s) ganz, 11, 23, 37 das erste Ziel; Nachflug 2 Versuche, gleiche Zeit. Alle 12 Prüfungen grün.

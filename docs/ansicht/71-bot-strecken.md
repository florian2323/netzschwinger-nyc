# Task 71: Bots fliegen das Zeitrennen

Gemessen am 2026-12-05 mit `node scripts/bot-routes.mjs 600`: je Strecke 6 Bots mit gemeinsamem Wissen, zusammen 600
Versuche, fester Zufall, frisch gelernt. Standard-Physik ohne die b-Schalter. Zeit = Uhr des Zeitrennens im schnellsten
vollen Flug.

| Strecke | Ziele erreicht | zuerst in Versuch | Versuche | beste Zeit |
|---|---|---|---:|---|
| Midtown kurz | 2 von 2 | 32, 166 | 600 | 341,1 s |
| Midtown | 1 von 4 (Chrysler fehlt) | 210 | 600 | – |
| Downtown lang | 2 von 3 (One World Trade Center fehlt) | 13, 239 | 600 | – |

- Die Zeit auf der kurzen Strecke ist sehr lang (über 5 Minuten). Warum, ist nicht untersucht.
- Bewertung auf Strecken: erreichte Ziele plus Anteil der Annäherung ans nächste. Mit der Bewertung der freien Ziele (Weite
  und Neugier) kam Downtown nur auf 1 von 3.
- Ein einzelner Bot ist viel schwächer: von 6 Startwerten schafft in 30 Minuten Spielzeit nur einer beide Ziele der kurzen
  Strecke.
- Offen: Tasks 97 (Midtown) und 98 (Downtown).
- Im Spiel selbst fliegen die Bots weiter die freien Ziele; der Streckenmodus ist nur in `createBot` (`route`) vorhanden.

## Task 97 (2026-12-05): Midtown geschafft

| Strecke | Ziele erreicht | zuerst in Versuch | Versuche | beste Zeit |
|---|---|---|---:|---|
| Midtown kurz | 2 von 2 | 32, 43 | 600 | 219,5 s |
| Midtown | 4 von 4 | 287, 407, 423, 441 | 600 | 401,8 s |
| Downtown lang | 2 von 3 (One World Trade Center fehlt, Task 98) | 13, 281 | 600 | – |

- Ursache 1: Jede Änderung an den Einstellungen zerstörte auch den gelungenen Anfang. Von 600 Versuchen kamen nur 3 durch
  den ESB-Ring. Jetzt wird der gelungene Weg nachgeflogen und nur der offene Abschnitt verändert (danach 686 von 900).
- Ursache 2: Am Chrysler Building prallten sie in 100 bis 160 m Höhe gegen den Turm (Ziel 282 m). Nach 15 vergeblichen
  Versuchen am selben Abschnitt probieren sie nun auch den Schuss genau aufs Ziel (im Umkreis von 100 m, darunter).
- Die 15 ist empfindlich (gemessen: 8 und 30 ergeben 1 von 4); ein fester Zufall, also eine Stichprobe je Wert.
- Ein einzelner Bot, Startwerte 5, 11, 23, 37, 41, 59, 30 Minuten: beide Ziele der kurzen Strecke 23 und 41 (vorher nur 41),
  aber 41 braucht jetzt 1455 statt 846 s.

## Task 98 (2026-12-05): Downtown geschafft

| Strecke | Ziele erreicht | zuerst in Versuch | Versuche | beste Zeit |
|---|---|---|---:|---|
| Midtown kurz | 2 von 2 | 32, 43 | 600 | 219,5 s |
| Midtown | 4 von 4 | 287, 407, 423, 441 | 600 | 401,8 s |
| Downtown lang | 3 von 3 | 13, 281, 338 | 600 | 624,2 s |

- Ursache: Vom Flatiron bis One World Trade Center sind es 3,7 km ohne Zwischenstand. In einem Lauf mit 600 Versuchen
  endeten von 315 Versuchen nach dem Flatiron 121 direkt dort, der beste kam bis 2,2 km vor das Ziel.
- Jetzt halten die Bots auf Abschnitten ab 2 km Zwischenstände fest (beim Loslassen, 200 m näher am Ziel, über 60 m
  Höhe) und verwerfen den letzten nach 100 Versuchen ohne neuen. Midtown und Midtown kurz haben keinen so langen Abschnitt.
- Die Werte sind eine Stichprobe mit festem Zufall. Andere Einstellungen (Abstand / Höhe / Verwerfen): 300/40/120,
  300/80/60 und 400/100/80 hatten nach 300 bis 400 Versuchen kaum Fortschritt (nicht weiter laufen gelassen).

## Task 100 (2026-12-05): Strecken-Wissen über die Sitzung hinaus

`node scripts/bot-routes.mjs 600` fliegt je Strecke jetzt zwei Sitzungen: die erste frisch, die zweite mit dem
gespeicherten Wissen der ersten (anderer Zufall, Ende, sobald alle Ziele erreicht sind). Die drei Strecken liefen
gleichzeitig, je in einem eigenen Prozess.

| Strecke | Sitzung 1: Ziele zuerst in Versuch | Sitzung 2 | beste Zeit 1 / 2 |
|---|---|---|---|
| Midtown kurz | 32, 43 | 6, 6 | 353,1 / 353,1 s |
| Midtown | 287, 407, 423, 441 | 6, 6, 6, 6 | 442,2 / 528,3 s |
| Downtown lang | 13, 281, 338 | 6, 6, 6 | 627,2 / 627,2 s |

- „Versuch 6“ ist der erste Flug jedes der 6 Bots: Sie fliegen die gespeicherte Strecke sofort nach.
- Jetzt wird auch der letzte Abschnitt festgehalten. Dadurch verbessern die Bots ihre Zeit nach dem ersten Durchkommen
  kaum noch (kurz vorher 219,5 s, jetzt 353,1 s; Midtown vorher 401,8 s), und alle fliegen denselben Weg.
- Midtown, Sitzung 2: gespeichert ist der zuerst gelungene Weg, nicht der schnellste der ersten Sitzung (Erklärung aus dem
  Code, nicht nachgemessen).
- Geänderte Physik (Schwung-Zug 3,8 statt 4, Strecke „Midtown kurz“, ein Bot): Beide gespeicherten Abschnitte führen nicht
  mehr ans Ziel und werden verworfen. Neu gelernt hat er die Strecke mit Startwert 23 nach 2209 s; mit 41, 5 und 59 nicht
  innerhalb von 1 Stunde Spielzeit. Der Test nimmt 23.
- Speichern im Browser selbst ist nicht nachgeprüft (nur Node), und im Spiel nutzt es noch niemand (Task 101).

## Task 103 (2026-12-06): schnellster Weg

`node scripts/bot-routes.mjs 600 kurz` und `… midtown`, vorher und nachher mit gleicher Versuchszahl und gleichem Zufall.

| Strecke | Ziele erreicht (vorher und nachher) | beste Zeit vorher, Sitzung 1 / 2 | beste Zeit nachher, Sitzung 1 / 2 |
|---|---|---|---|
| Midtown kurz | 2 von 2 | 353,1 / 353,1 s | 198,4 / 198,4 s |
| Midtown | 4 von 4 | 442,2 / 528,3 s | 428,3 / 428,3 s |

- Ist die ganze Strecke geschafft, wandelt die Hälfte der Versuche einen Abschnitt ab; die andere fliegt den schnellsten Weg
  nach, damit im Zeitrennen weiter Bots ankommen (Wert 0,5 gesetzt, andere Werte nicht gemessen).
- Ersetzt wird nur, wenn der Versuch schneller am **letzten** Ziel ist. Ein schnellerer Abschnitt in der Mitte allein zählt
  nicht: Er endet woanders, und die festgehaltenen Abschnitte danach passten nicht mehr.
- Abschnitte mit Zwischenständen (Downtown, Flatiron bis One World Trade Center) werden nicht abgewandelt. Downtown ist
  nicht neu gemessen.
- Die Versuchszahlen bis zum ersten Durchkommen sind unverändert. Die Werte sind eine Stichprobe mit festem Zufall.

## Task 106 (2026-12-06): Anteil der Versuche, die abwandeln

`IMPROVE=<Wert> node scripts/bot-routes.mjs 600 <strecke>`, 6 Bots, fester Zufall, je Wert eine Stichprobe. „Angekommen“ nach
dem ersten Durchkommen (kurz ab Versuch 43, midtown ab 441), Sitzung 1. Wert = Anteil der Versuche, die abwandeln; der Rest fliegt nach.

| Wert | kurz: angekommen / beste Zeit | midtown: angekommen / beste Zeit |
|---|---|---|
| 0,25 | 436 von 558 (78 %) / 268,1 s | 135 von 160 (84 %) / 407,1 s |
| 0,5 (Standard) | 331 von 558 (59 %) / 198,4 s | 100 von 160 (62 %) / 428,3 s |
| 0,75 | 246 von 558 (44 %) / 185,8 s | 76 von 160 (47 %) / 394,1 s |

- 0,75 unterschreitet die Hälfte angekommener Bots auf beiden Strecken; 0,25 ist deutlich langsamer (kurz 268 s). Bei 0,5 kommen
  über die Hälfte an, die Zeit liegt dazwischen: bleibt Standard. Die Zeiten sind je eine Stichprobe (midtown streut: 0,25 vor 0,5).
- Schalter `?botnach=<Anteil>` = Anteil, der nur nachfliegt (`botnach=0.75` entspricht 0,25 oben). Nicht im Spiel ausprobiert.

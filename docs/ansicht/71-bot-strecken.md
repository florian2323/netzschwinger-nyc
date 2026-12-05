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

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

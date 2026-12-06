# Task 122: Strecken-Test, Zeit vor und nach Task 118 (2026-12-06)

Messung: `npx vitest run tests/race-route.test.js --pool=vmThreads --disableConsoleIntercept --reporter=verbose`, beide Stände
nacheinander, nichts anderes lief dabei (außer ~1 min beim „vor“-Lauf: ein versehentlich gestarteter zweiter Lauf, kurz
überlappend, betrifft nur „kurz“). „vor“ = 17ec384^ (vor Task 118), „jetzt“ = 2eae7d4.

| Strecke | Versuche vor | Versuche jetzt | Sekunden Test vor | Sekunden Test jetzt |
|---|---|---|---|---|
| kurz | 44 | 103 | 46 | 61 |
| midtown | 442 | 442 | 367 | 359 |
| downtown | 339 | 339 | 564 | 575 |
| Datei gesamt | | | 983 | 1000 |

Befund:
- Der Strecken-Test dauert 16,7 min, vorher 16,4 min. Tasks 118 und 119 haben ihn nicht verlängert; midtown und downtown fliegen
  Versuch für Versuch dasselbe (gleiche Versuche, gleiche Sekunden ±3 %). Nur „kurz“ braucht mehr Versuche (44 → 103, +15 s):
  Ziel Bank of America Tower liegt seit 119 mit der Krone als eigenem Quader daneben.
- Kein Test braucht mehr als 575 s, die ursprüngliche Zeitgrenze von 900 s je Test hätte gereicht. Die Verdopplung auf 1800 s
  (Task 119) war nicht nötig; wahrscheinlich lief die Messung damals gleichzeitig mit anderem (Learning 2026-12-06: `check` und
  `check:bots` nicht gleichzeitig). Die Grenze bleibt, sie schadet nicht, aber sie ist nicht die Ursache der langen Laufzeit.
- Die 19–25 min von `check:bots` setzen sich aus dieser Datei (rund 17 min) plus `bot.test.js` und `island-route.test.js` zusammen. Die
  Strecken sind das Hauptgewicht: downtown 9,5 min und midtown 6 min, in beiden Fällen schon vor 118 so.
- Ursache nach den drei Vermutungen der Aufgabe: nicht mehr Quader in der Kollision (Sekunden je Versuch gleich: downtown
  1,66 s vor, 1,70 s jetzt), nicht mehr gescheiterte Versuche (Versuche gleich), nur „kurz“ mit mehr Versuchen.
- Unter 15 min kommt die Datei nur, wenn Bots weniger Versuche brauchen (Task 102/121-Richtung) oder die Rechenzeit je Versuch
  sinkt; das ist kein Fehler dieser Änderungen. Nichts gelockert.

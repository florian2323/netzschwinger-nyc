# Task 108: Speicher im Browser (2026-12-06)

Gemessen mit `tests/speicher.test.js` (`MESSEN=<strecke> VERSUCHE=<n> npx vitest run tests/speicher.test.js --pool=vmThreads --disableConsoleIntercept`):
6 Bots mit gemeinsamem Wissen, Aufbau wie `tests/fixtures/route-bots.js`, Größe = Schlüssel plus Wert dessen, was `savePool` schreibt.

| Eintrag | Messung | Größe |
|---|---|---:|
| Bot-Wissen `kurz` | 3001 Versuche, 2 Abschnitte, 40 Zufallswerte | 1,4 KB |
| Bot-Wissen `midtown` | 801 Versuche, 4 Abschnitte, 75 Zufallswerte | 2,8 KB |
| Bot-Wissen `downtown` | nicht fertig gemessen (der Lauf brauchte über eine Stunde); gleiche Bauart, 3 Ziele, also wie `midtown` zu erwarten (geschätzt) | rund 3 KB |
| Bot-Wissen freie Ziele | höchstens 8 Einträge × 200 Zufallswerte (Grenze im Code) | höchstens rund 40 KB (geschätzt) |
| Geist (je Strecke) | längster erlaubter Weg, 10 Minuten, 18 000 Zahlen mit 2 Nachkommastellen | 143 KB (Test: unter 250 KB) |
| Bestzeit | eine Zahl | unter 100 B |
| Avatar | ohne Zeichnung | unter 1 KB |

**Summe im ungünstigsten Fall:** 3 Geister à 143 KB (430 KB) + Bot-Wissen unter 60 KB + Rest unter 5 KB, also rund 0,5 MB. Das liegt unter 1 MB und unter einem Zehntel der üblichen 5 MB.

Die Grenzen im Code (60 Abschnitte × 500 Zufallswerte je Strecke) ließen theoretisch rund 0,6 MB je Strecke zu; in der Messung bleibt das Wissen aber rund 200-mal kleiner, weil die Bots nur wenige Abschnitte festhalten. Deshalb wird nichts gerundet: Rundete man die Zufallswerte, flöge der Nachflug anders.

**Offen:** Ab Task 73 kommen zwei Zeichnungen (je höchstens ein kleines Bild) dazu; dann die Summe neu prüfen.

## Voller Speicher
Ein Speicher-Ersatz, dessen `setItem` immer wirft, in `tests/speicher.test.js`: Bot-Wissen (frei und Strecke), Bestzeit und Geist waren schon geschützt, `saveAvatar` nicht; jetzt fängt es den Fehler (gilt dann bis zum Neuladen). Spiel läuft in allen vier Fällen weiter.

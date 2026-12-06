# Task 104: Neulernen nach geänderter Physik (2026-12-06)

Messung mit `node scripts/bot-relearn.mjs <Startwert>`: Strecke `kurz`, Wissen aus einer Sitzung mit Startwert 41 (Schwung-Zug 4),
danach je Startwert ein einzelner Bot mit Schwung-Zug 3,8 und höchstens 1 Stunde Spielzeit.

Reihe A: 5, 11, 23, 37, 41, 59, 71, 83, 97, 101, 113, 127. Reihe B: 131, 149, 163, 179, 191, 211, 223, 239, 251, 269, 281, 293.

| Stand | A am Ziel | B am Ziel | zusammen |
|---|---|---|---|
| vorher | 4 von 12 | 3 von 12 | 7 von 24 |
| verworfene Fassung in 25 % der Versuche abwandeln | 6 | 7 | 13 |
| 50 % (gewählt) | 5 | 10 | 15 |
| 75 % | 6 | 7 | 13 |
| 100 % | 6 | 7 | 13 |

**Ursache (aus dem Code):** Beim Verwerfen eines geladenen Abschnitts begann der Bot am offenen Abschnitt ohne Bestes, also mit
ganz zufälligen Einstellungen (`fresh()`); die gespeicherte Fassung war damit weg.

**Änderung:** Die verworfenen Abschnitte bleiben im Speicher der Sitzung (`pool.old`). Am offenen Abschnitt wandelt ein Teil der
Versuche sie ab: dieselben Einstellungen mit neuen Zufallswerten ab irgendeinem Schwung, oder leicht andere Einstellungen.

**Grenzen:** Die Anteile 25 bis 100 % lassen sich bei 24 Läufen nicht unterscheiden; belegt ist nur der Abstand zu vorher.
Gemessen nur auf `kurz` und nur für Zug 3,8. Die verworfene Fassung wird nicht gespeichert: Endet die Sitzung, bevor neu gelernt
ist, ist sie weg.

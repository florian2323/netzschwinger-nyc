# Task 102: warum die Bots die Nordspitze nicht schaffen

Gemessen am 2026-12-05/06: je Lauf 6 Bots mit gemeinsamem Wissen, einziges Ziel ist das Inselende (Aufbau wie
`tests/fixtures/route-bots.js`), 3 bis 4 Läufe gleichzeitig auf 4 Kernen, Startwert-Versatz 0, 1000 oder 2000.
„Rest“ = Abstand am weitesten Zwischenstand (Task 98). Die Varianten waren Wegwerf-Kopien von `src/game/bot.js`,
nichts davon ist eingebaut.

## Wo und warum die Versuche enden (Bot unverändert, 7 bis 9 Minuten)

- Nach dem letzten Zwischenstand sterben oft alle 200 gezählten Versuche in derselben 200-m-Zelle auf dieselbe Art:
  - **Auf der Straße:** z. B. 200 von 200 bei (-600, -2200), alle näher am Ziel als der Zwischenstand.
  - **Hängen still am Seil** (3 s unter 1 m/s): z. B. 200 von 200 bei (0, -1400), Zwischenstand (-49, -1456) in 129 m
    Höhe mit nur 12 m/s.
- Verändert wird nur der offene Abschnitt, und Richtung und Fallzeit bis zum ersten Schuss stammen noch vom alten
  Abschnitt. Deshalb gleichen sich die Versuche (Schluss aus dem Code, nicht einzeln nachgestellt).
- Eine Sackgasse wird erst verworfen, wenn **ein** Bot 100 Versuche ohne neuen Stand hatte (bei 6 Bots rund 600), und
  nur ein Stand je Runde.

## Ausprobiert (je 35 bis 39 Minuten, 2 Startwerte)

Luftlinie rund 15 km; entlang des Wegs (`via` in `tests/fixtures/islands.js`) gut 1 km mehr (geschätzt), die Werte
der Wege-Varianten sind deshalb nicht direkt mit den anderen vergleichbar.

| Variante | bester Rest (Versatz 0 / 1000) | erreicht |
|---|---|---|
| A: alle Bots zählen gemeinsam; nach 100 Versuchen ohne neuen Stand 1, 2, … 8 Stände zurück | 7588 / 8749 m | nein |
| B: A, dazu Richtung und Fallzeit nach dem Zwischenstand sofort vom neuen Abschnitt | 8366 / 8750 m | nein |
| Weg nur als Richtungshilfe (Zielen und Messen entlang `via`), Bot sonst unverändert | 10412 / 11269 m | nein |
| Richtungshilfe und B | 12332 / 11330 m | nein |

- A war am besten: bei Versatz 0 nach 31 Minuten noch im Vorankommen (23 Stände, bei z = -7350).
- Östlich (x ≈ 200) kamen mehrere Läufe nicht über z ≈ -6700 hinaus.
- Die Richtungshilfe schadet: Am Westrand des Central Park (x ≈ -800) endeten fast alle Versuche auf der Straße.

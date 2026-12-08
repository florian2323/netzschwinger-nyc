# Task 153: `?kissen=b`

Flache Wand, 20 m/s, 2 s ohne Schwerkraft und Seil. Winkel zwischen Anflug und Wandnormale (0° = senkrecht auf die Wand).
Je Zelle: Tempo zur Seite danach / Anteil des Anflugtempos entlang der Wand / größte Richtungsänderung.
Nachmessen: `TABELLE=1 npx vitest run --disableConsoleIntercept tests/kissen.test.js`

| Winkel | heute | `?kissen=b` |
| --- | --- | --- |
| 0° | 0.0 m/s / 0 % / 0° | 0.0 m/s / 0 % / 0° |
| 10° | 3.5 m/s / 17 % / 75° | 0.0 m/s / 0 % / 0° |
| 20° | 12.0 m/s / 60 % / 67° | 0.0 m/s / 0 % / 0° |
| 30° | 16.7 m/s / 84 % / 57° | 10.0 m/s / 50 % / 56° |
| 45° | 20.0 m/s / 100 % / 43° | 14.2 m/s / 71 % / 42° |
| 60° | 20.0 m/s / 100 % / 27° | 19.2 m/s / 96 % / 27° |
| 70° | 20.0 m/s / 100 % / 17° | 20.0 m/s / 100 % / 17° |
| 80° | 19.9 m/s / 100 % / 6° | 19.9 m/s / 100 % / 6° |

Regeln: bis 20° wirkt kein Polster, an der Wand bleibt man stehen. Ab 70° volles Tempo. Dazwischen fällt nur der
Anteil zur Wand hin weg, ab 45° ansteigend bis zum vollen Tempo. Kein Abstoß. Knapp gestreifte Ecken wie `?ecke=b`.
Läuft das Seil durch das Haus, wird wie bisher nur gebremst.

Nicht gemessen: Hausecken und echte Gebäude unter `?kissen=b`, Anflüge mit Seil. Noch von niemandem gespielt.

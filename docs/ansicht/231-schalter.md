# Task 231: Adress-Schalter, Stand 2026-12-11

Regel: Hat Florian eine Variante verworfen, ist sie samt Code weg. Ohne klare Antwort bleibt sie („offen“). Werkzeuge bleiben.

## Entfernt

| Schalter | wofür | Florians Entscheidung | Standard |
|---|---|---|---|
| `?kissen=a` | altes Polster | Kissen c ist Standard (2026-12-09, Sitzung zu #12) | c |
| `?kissen=b` | Polster mit Ecken- und Stufenregel (153, 154) | #12: „sollte noch mehr sein“, danach c | c |
| `?abprall=a\|b\|d` | ältere Abstoßregeln | Pult 2026-12-07 zu 90: „nicht mit abstoß-effekten“ | Kissen c, kein Abstoß |
| `?wand=b` | Polster ohne Extraschub | Pult 2026-12-07 zu 86: „es ist immer noch komisch“ | Kissen c |
| `?ecke=b` | an Ecken vorbeischieben | Pult 2026-12-07 zu 87: an anderen Kanten schlecht, lösen über die Kissenform | Kissen c |
| `?schweben=b` | Seil durchs Haus löst sich | Pult 2026-12-07 zu 88: „nein, das ist nicht gut“ | Seil bleibt, legt sich um Kanten |
| `?seil=a` | Seil geht durch Häuser | Pult 2026-12-07 zu 92 „Passt so“, #19 | Seil um Kanten |
| `?kreuzung=b`, `?kurve=b` | Ausrichten, Abbiegen mit A/D, Weiterdrehen | #13, Variante A (Task 93) | aus |
| `?halt=a` | ohne Wassertürme, Kräne, Ballons | #15: „die sind richtig cool“ | mit |
| `?ring=a` | alte Lage des Chrysler-Rings | #26 „Passt so“ | Öffnung Nord/Süd |
| `?luft=b` | am Seil weniger Verschieben mit WASD | Task 239, #29 „Alle weg“ | normal |
| `?gefuehl=b\|c`, `?schwung=aus`, `?sprung=aus` | Spielgefühl | Task 239, #29 „Alle weg“ | a, beides an |
| `?anker=aus` | Seil ohne Mast-Wahl | Task 239, #29 „Alle weg“ | an |

Im Code bleiben, obwohl das Spiel sie nicht mehr nutzt:
- Das alte Polster in `update` (ohne `tune.kissen`): der aufgezeichnete Nordflug (`tests/fixtures/route-play.js`, Task 201) und ältere Physik-Tests fliegen damit.
- `align` und `turn` in `src/physics/rope.js`: Nordflug, Bots (`flow`), `tests/crossing.test.js`.

## Offen (keine Antwort von Florian)

| Schalter | wofür | Stand | Standard |
|---|---|---|---|
| `?fassade=a\|b` | ältere Fassadenfarben | eigene Wahl (Task 19) | c |
| `?inwood=a` | ohne Masten an der Nordspitze | eigene Wahl (Task 79) | mit |
| `?comic=1\|2` | schwächere Comic-Stufen | Florian wählte Stufe 3 gegen Stufe 1; Stufen stecken im selben Shader | 3 |

## Bleiben als Werkzeug oder Wunsch

| Schalter | Grund |
|---|---|
| `?menu=aus` | Browserprüfung und Bilder |
| `?voll` | Vergleich volles Material |
| `?wahrzeichen=a`, `?bruecke=a` | „schlicht“ in `scripts/perf.mjs` |
| `?comic=3`, `?welt=0.5` | direkt in der Comic-Welt starten, Übergang anhalten |
| `?licht=abend\|mittag` | Florian 2026-12-01: bleibt |
| `?figur=a…h` | ein Design für alle Figuren |
| `?musik=0` | Musik aus |
| `?bot=aus`, `?bots=`, `?botnach=`, `?botstart=b` | Bots, für das Bot-Projekt |

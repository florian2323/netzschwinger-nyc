# Übergabe: die Bots von Netzschwinger NYC

Stand 2026-12-11. Seit diesem Tag gehören die Bots in ein eigenes Projekt (Florian); hier werden sie nicht weiter verbessert.

> „ich will den bot eh nochmal neu denken. bisher sind sie ziemlich dumm, was ich so sehe.“ (Florian, 2026-12-06, zu Task 102)

## Worum es geht

Netzschwinger NYC ist ein Browserspiel (JavaScript, three.js): Man schwingt an Fäden durch Manhattan, Start auf dem Empire State Building. Die Bots sind Mitspieler zum Zuschauen (Taste B) mit derselben Physik, derselben Stadt und derselben Steuerung wie der Mensch. Ein Bot kann nichts, was ein Spieler nicht auch könnte.

## Anfangen

1. `npm install`, dann `npm run dev` (http://localhost:5173). B folgt einem Bot, oben rechts steht sein Lernstand.
2. `src/game/bot.js` lesen (rund 500 Zeilen, der ganze Bot). Der Kopfkommentar erklärt die Idee.
3. Ohne Grafik fliegen lassen: `node scripts/bot-routes.mjs 30 kurz`. Am 2026-12-11 rund 20 s: Sitzung 1 kein Ziel in 30 Versuchen, Sitzung 2 (andere Zufallswerte) 2 von 2 Zielen, 162,4 s Streckenzeit. So stark hängt das Ergebnis am Zufall.
4. Vorschlag für das neue Denken (nicht gemessen): zuerst eine Messung bauen, die über viele Startwerte in Minuten sagt, ob ein Bot besser ist; dann erst den Bot ändern. Beides fehlte hier (siehe „Was die Messungen gelehrt haben“).

## Was die Bots heute können

| Aufgabe | Stand | Beleg |
|---|---|---|
| Freie Ziele (Ringe und Dächer, `src/game/goals.js`) | geprüft: über sechs Startwerte mindestens 2 Ziele in je 10 Minuten | `tests/bot.test.js` |
| Strecke `kurz` (2 Ziele) | alle Ziele, geprüft | `tests/race-route.test.js` |
| Strecke `midtown` (4 Ziele) | alle Ziele bei Versuch 229, aber 949 s Rechenzeit bei 900 s Grenze: ungeprüft | Kommentar in `tests/race-route.test.js` (Task 197) |
| Strecke `downtown` (3 Ziele) | meist 2 von 3, ungeprüft | `docs/ansicht/152-downtown-suche.md`, `docs/ansicht/198-dach-loesen.md` |
| Strecke `bruecken` (4 Ziele) | 1 von 4, ungeprüft | `docs/ansicht/196-bruecken.md` |
| Inselende Ost und West | erreicht, geprüft | `tests/island-route.test.js` |
| Inselende Süd | seit 2026-12-09 ungeprüft (nach 1501 Versuchen nicht erreicht) | `tests/island-route.test.js` |
| Inselende Nord | nie von Bots erreicht; der Test spielt eine aufgezeichnete Eingabefolge | `tests/fixtures/island-nord.json` |

Die Strecken stehen in `src/game/race.js`, die Inselenden in `tests/fixtures/islands.js`.

**Gedächtnis:** Im Browser bleibt das Wissen in `localStorage` und die nächste Sitzung macht dort weiter: freie Ziele unter `netzschwinger.bots` (höchstens 8 Einträge), jede Strecke unter `netzschwinger.bots.route.<id>`. Alte oder kaputte Daten ergeben frisches Lernen (`loadPool`, `savePool` in `bot.js`).

## Wie sie lernen

Ein Bot fliegt nach einer festen Regel: im Fallen schräg nach vorn oben auf einen Mast schießen, nach dem tiefsten Punkt im Aufschwung loslassen. Gelernt werden nur die Zahlen darin: Richtung, Zielhöhe, wie lange fallen, wie lange halten, wie der erste Schuss geht und ein paar mehr (`RANGES` in `bot.js`). Jedes Leben ist ein Versuch mit leicht veränderten Zahlen; ist er besser als der bisher beste, werden sie behalten. Er plant nichts voraus und wählt nicht je Schwung neu.

**Beispiel freie Ziele:** Bewertung = 1000 je erreichtem Ziel + weiteste Entfernung vom Start in m + 3 je neu besuchtem 40-m-Feld. Drei Bots standen in einem Lauf nach 60 simulierten Sekunden bei 584 und 158 Punkten, nach 300 Sekunden bei 1650, 631 und 351 (`docs/ansicht/82-bot-wissen.md`). Der mit 1650 hat also ein Ziel erreicht. Nach 6 Versuchen ohne Besserung probiert ein Bot etwas ganz Neues; jeder zehnte Versuch startet vom Besten eines anderen.

**Beispiel Strecke `kurz`:** Erreicht ein Bot zum ersten Mal die Bank of America, wird sein Weg dorthin samt Zufallswerten festgehalten. Alle Bots fliegen ihn danach genau nach und probieren nur noch am zweiten Abschnitt (zum Rockefeller Center). Auf Abschnitten ab 2 km gibt es zusätzlich Zwischenstände alle 200 m; geht es von einem aus 100 Versuche lang nicht weiter, wird er verworfen.

## Dateien

Der Bot:
- `src/game/bot.js`: Fliegen, Lernen, Speichern
- `src/game/goals.js`, `src/game/race.js`: Ziele, Strecken, Zeitnahme
- `src/main.js`: Bots im Spiel (`makeBots`, `flyBots`, Taste B). Schalter in der Adresse: `?bot=aus`, `?bots=`, `?botnach=`, `?botstart=b`

Was er braucht (beim Umzug mitnehmen): `src/player/movement.js`, `src/player/web.js`, `src/physics/` und aus `src/world/` die Stadt, das Suchgitter und die Masten (`city.js`, `grid.js`, `poles.js`) samt dem, was `city.js` importiert, vor allem `data/`. `poles.js` braucht three.js. Die Skripte laden alles über Vite.

Tests (`npm run check:bots`, rund 25 Minuten): `tests/bot.test.js`, `tests/race-route.test.js`, `tests/island-route.test.js`. Die Tests `tests/bot-seeds.test.js` und `tests/bot-umsehen.test.js` sind kurz. Hilfen dazu in `tests/fixtures/`: `route-bots.js` (sechs Bots fliegen eine Strecke), `tune.js` (Steuerung wie im Spiel), `route-play.js` und `route-search.js` (Eingaben abspielen und suchen).

Messskripte in `scripts/` (Aufruf jeweils oben in der Datei):
- `bot-routes.mjs`, `bot-seeds.mjs`: Strecken, Startwerte
- `bot-island-seeds.mjs`, `bot-island-session.mjs`, `island-ends.mjs`: Inselenden
- `bot-relearn.mjs`: Neulernen nach geänderter Physik
- `downtown-suche.mjs`, `mast-gap.mjs`: wo Downtown-Versuche enden
- `bench.mjs`: Rechenzeit je Bild mit Bots

## Wo sie scheitern

| Stelle | Gemessen | Datei |
|---|---|---|
| Nordspitze (15 km) | beste Variante nach 35 Minuten noch rund 7,6 km entfernt; Läufe bleiben an einem Zwischenstand stehen | `docs/ansicht/99-bot-inselenden.md`, `docs/ansicht/102-bot-nordspitze.md` |
| Südspitze | mit früherer Steuerung 7 von 12 Startwerten, mit mehreren Ständen zurückgehen 12 von 12; mit der heutigen 1 von 3 ohne und 0 von 3 mit Zurückgehen | `docs/ansicht/121-suedspitze.md`, `docs/ansicht/123-suedspitze-haengen.md`, `docs/ansicht/128-suedspitze-zurueck.md`, `docs/ansicht/151-zurueckgehen.md` |
| Südspitze, zweite Sitzung | mit Strecken-Wissen kommt keine von drei im ersten Flug an | `docs/ansicht/150-suedspitze-sitzung.md` |
| Downtown, vor Ziel 3 | Stürze nahe z 2300, wo wenige Masten stehen; Anker wären teils hinter dem Bot | `docs/ansicht/144-downtown-heute.md`, `docs/ansicht/158-mastluecke.md`, `docs/ansicht/164-umsehen.md` |
| Brücken | nach 500 m kein Mast voraus; mit Umsehen dann zweite Sturzstelle bei x 1500–1590, z 750–835 | `docs/ansicht/196-bruecken.md` |

Entscheidungen und Abbrüche mit Varianten stehen in `PROBLEME.md` (Einträge zu den Tasks 102, 93, 156, 182, 151).

## Was die Messungen gelehrt haben

- **Das Ergebnis hängt oft mehr am Startwert als an der Änderung.** Bot-Prüfungen mit einem einzelnen Startwert wurden bei kleinen Änderungen rot (`docs/ansicht/182-gegenlenken.md`).
- **Messungen dauern lange.** Ein Downtown-Lauf mit 600 Versuchen braucht 20 bis 45 Minuten; Midtown wurde in 2 Stunden nicht fertig (`directives/task-lauf.md`, Learnings). Tasks 151, 164 und 198 kosteten je 2 bis 3,5 Stunden und blieben meist ohne Beleg (`TASKS.md`).
- **Zahlen veralten.** Sie gelten für Steuerung, Gebäude und Masten ihres Tages. Vor jeder Entscheidung neu messen.

## Offene Tasks

Volltext in `TASKS.md`, Abschnitt „Ausgelagert ins Bot-Projekt“.

- **102, Nordspitze:** Die Bots sollen sie selbst erreichen; Vorschläge reichen von „Aufzeichnung behalten“ bis „Einstellungen je Schwung statt je Abschnitt“.
- **121, Südspitze mit mehreren Startwerten:** Der Test soll ohne den ausgesuchten Startwert 4000 auskommen (derzeit ist Süd ganz übersprungen).
- **151, Zurückgehen bei Stillstand:** Gebaut, nicht übernommen, weil unter der heutigen Steuerung kein Nutzen belegt ist.
- **200, `midtown` wieder prüfen:** Rechenzeit unter 900 s bringen, ohne die Grenze anzuheben.
- **201, fester Nordflug mit heutiger Steuerung:** `route-play.js` spielt noch die alte Steuerung, der Flug muss neu gesucht werden (dauert Stunden).
- **202, Brücken:** die zweite Sturzstelle nach 1,8 km aufklären.

Beim Lesen der alten Task-Texte: `?kissen=a` (Task 200) gibt es seit Task 231 nicht mehr als Adress-Schalter, und `TUNE=93` aus den Messdateien ist heute der Standard (`bot-routes.mjs` kennt nur noch `TUNE=alt`).

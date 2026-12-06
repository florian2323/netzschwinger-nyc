# Directive: Ein Task-Lauf

Gilt, wenn: ein Task aus `TASKS.md` erledigt wird.

## Ablauf
1. Obersten offenen, nicht blockierten (⛔) Task in `TASKS.md` nehmen. Nur diesen.
2. Akzeptanzkriterium lesen. Ist es nicht prüfbar: abbrechen (siehe unten).
3. Umsetzen. Höchstens 1–2 Dateien plus zugehöriger Test.
4. `npm run check` ausführen (Tests, Gebäudedaten, Browser). Rot: Ursache beheben, nicht den Test aufweichen. Den Screenshot (`dist/screenshot.png`) ansehen. Ändert der Task Bot oder Physik (`src/game/bot.js`, `goals.js`, `race.js`, `src/player/`, `src/physics/`, Gebäude oder Masten in `src/world/` und den Daten, die drei Bot-/Streckentests oder ihre Fixtures), zusätzlich `npm run check:bots` (rund 25 Minuten, im Hintergrund).
5. Hat sich Aufbau, Datenfluss oder Steuerung geändert: `docs/architektur.md` nachziehen (Regeln oben in der Datei).
6. Task abhaken mit Datum und Commit, committen nach `directives/dokumentation.md`.

## Abbrechen statt raten
Passt etwas nicht zum Task oder zur Directive: nach `directives/problem-lauf.md` in `PROBLEME.md` eintragen, den Task blockieren und mit dem nächsten unabhängigen Task weitermachen.

## Autonomie
Aktuelle Stufe: 4 (Florian, 2026-12-02: „nur noch wenig selber eingreifen“). Dauerbetrieb (Florian, 2026-12-02): Ein Lauf folgt ohne Pause auf den nächsten. Jeder Lauf wählt zuerst, was dran ist, macht genau das und hört auf:
1. **Vorlage für Florian**, wenn es nach 18 Uhr ist und „Letzte Vorlage“ nicht heute ist.
2. **Kontroll-Lauf**, wenn seit „Letzte Kontrolle“ 5 oder mehr Commits dazugekommen sind (`git rev-list --count <commit>..HEAD`).
3. **Taskliste pflegen**, wenn weniger als 5 offene, nicht blockierte (⛔) Tasks oberhalb von „Später“ stehen und der letzte Lauf keine Pflege war (das Skript zählt; nie zweimal hintereinander, damit es weitergeht, wenn der Zielpunkt nichts mehr hergibt).
4. Sonst **Task-Lauf**: ein Task, lokal committen. Gepusht wird nur vom Kontroll-Lauf, nach grüner Prüfung. Veröffentlichen weiterhin nur nach Rückfrage.

### Geschmacksfragen ohne Florian
Nicht warten: selbst wählen nach den Grundsätzen unten. Wie Florian prüft, hängt von der Art ab (Florian, 2026-12-04):
- **Gameplay** (Steuerung, Physik, Tempo, Regeln, alles, was man erst beim Spielen merkt): gewählte Variante als Standard, die anderen per URL-Schalter (`?name=a|b|c`) behalten, damit Florian sie anspielen kann.
- **Grafik** (Aussehen, Farben, Modelle, Licht): nur die gewählte Variante bauen, keine Schalter; andere Varianten nur vorübergehend zum Vergleichen, dann wieder raus. Florian prüft an Screenshots.

**Screenshots bei Grafik:** je Variante, die Florian sehen soll (in der Regel nur die gewählte), genau drei, alle auf dieselbe Stelle gerichtet: `weit` (von weit oben, Überblick), `mittel`, `nah` (dicht am Gebäude oder an der Stelle, um die es geht). Ablage `docs/ansicht/<task>-<variante>-weit.png`, `-mittel.png`, `-nah.png`. Aufnehmen mit `node scripts/browser-check.mjs <pfad> --eval "window.netzschwinger.place(x, y, z); window.netzschwinger.look(lx, ly, lz)"`.

Jede Entscheidung bleibt in der Liste „Geschmacksentscheidungen“ in `TASKS.md` (Florian achtet darauf besonders): Datum, was, gewählte Variante, ausschlaggebender Grundsatz, verworfene Varianten in einem Satz, dazu der Schalter (Gameplay) oder die Screenshot-Pfade (Grafik). Ein 🎨-Task gilt dann als erledigt; will Florian etwas anders, wird das ein neuer Task.

### Vorlage für Florian (täglich ab 18 Uhr)
Alle Geschmacksentscheidungen seit der letzten Vorlage (Zeile „Letzte Vorlage: <Datum>“) als kurze Liste melden: was, warum, Screenshot-Pfade (weit, mittel, nah). Dazu, was sonst auf Florian wartet. Nichts bauen. Danach das Pult abgleichen (Abschnitt „Pult für Florian“). Was Florian umstellt, wird zum Task; wiederholt sich ein Widerspruch zu einem Grundsatz, den Grundsatz nachschärfen (Florian fragen).

### Zielpunkt: Version 2
Version 1 ist erreicht (2026-12-02). Ziel seit 2026-12-04 (Florian), vier Teile, Abschnitt „Version 2“ in `TASKS.md`:
1. **Bots, die dazulernen:** Die Bots erreichen auf jeder Strecke alle Ziele. Was sie lernen, bewahren sie über die Sitzung hinaus auf; jede neue Sitzung macht dort weiter, wo die letzte aufgehört hat.
2. **Unverkennbar New York:** Wer sich auf dem Empire State Building einmal im Kreis dreht, erkennt in jeder Himmelsrichtung (Nord, Ost, Süd, West) mehrere Wahrzeichen: Brücken, Türme, berühmte Gebäude.
3. **Schwingen mit Richtung:** Jedes Ende der Insel ist schwingend erreichbar, machbar, aber nicht geschenkt. Abprallen wirft niemanden mehr in eine überraschende Richtung. An Kreuzungen ist Geradeaus der natürliche Fluss: Richtung halten ist leicht, Abbiegen verlangt Absicht und Geschick.
4. **Avatare selbst gestalten:** Gesichter und Muster lassen sich frei von Hand zeichnen, wie auf einem Zeichenblatt, und legen sich dann auf Kopf und Körper der Figur (Florians Töchter zeichnen Gesichter gern frei).

Erreicht, wenn alle Tasks im Abschnitt „Version 2“ erledigt sind oder nur noch auf Florian warten (Spieltests, Freigaben), `npm run check` grün ist und alles gepusht ist. Vorher werden die offenen Tasks aus „Nach Version 1“ zu Ende gemacht. Die Taskliste-Pflege schneidet nur Tasks für diese vier Teile, unter dem passenden Unterabschnitt, mit prüfbarem „Fertig, wenn“ (z. B. Bots: nach Neustart mit gespeichertem Wissen alle Ziele im Testlauf; Inselenden: Bot oder fester Testflug kommt hin; Abprallen und Kreuzungen: vorher/nachher gemessen, Gameplay-Varianten per Schalter für Florian). Neue Ideen kommen nach „Später“.

### Start
Auf dem Mac mini läuft `scripts/dauerbetrieb.sh` als launchd-Dienst (einmalig `scripts/dauerbetrieb-einrichten.sh`; startet nach Neustart, hält den Mac wach, Ausgabe in `dauerbetrieb.log`). Das Skript prüft Regel 1 bis 3 selbst, wählt das Modell (Task-Läufe `MODELL_TASK`; Vorlage, Kontrolle und Taskliste-Pflege `MODELL_STEUER`, weil sie steuern, was gebaut wird (Florian, 2026-12-04); Standardwerte im Skript), startet `claude -p` mit `--permission-mode auto` und höchstens `BUDGET_USD` je Lauf und schreibt jeden Lauf nach `docs/laeufe.tsv`. Was als Nächstes käme: `scripts/dauerbetrieb.sh --probe`. Anhalten: Datei `STOP` anlegen, das Skript hört nach dem laufenden Lauf auf.

**Modell-Probe (seit 2026-12-04, Florian: „erst messen“):** Task-Läufe mit Sonnet, Steuerung (Vorlage, Kontrolle, Taskliste pflegen) mit Opus. Jeder Kontroll-Lauf bewertet die Task-Läufe seit der letzten Kontrolle je Modell (erledigt, zurückgenommen, nachgebessert, Kosten aus `docs/laeufe.tsv`) und hängt eine Zeile unter „Modell-Probe“ in `TASKS.md` an. Nach 10 Sonnet-Task-Läufen: Vergleich mit den bisherigen Opus-Läufen unter „Zur Ansicht“, Florian entscheidet.

### Aufhören
Das Skript legt `STOP` selbst an, wenn nach einem Pflege-Lauf kein offener, nicht blockierter Task übrig ist (Ziel erreicht oder ohne Florian nichts mehr machbar). Sonst Datei `STOP` mit dem Grund anlegen (beendet `scripts/dauerbetrieb.sh`) und Florian Bescheid geben, wenn:
- Version 2 erreicht ist, oder
- drei Task-Läufe hintereinander nichts erledigt haben, oder
- `npm run check` oder `npm run check:bots` in zwei Kontroll-Läufen hintereinander rot bleibt.

### Grundsätze für künftige Entscheidungen
Abgeleitet aus Florians bisherigen Entscheidungen (in Klammern Beispiele, nicht die Regel). Widersprechen sich zwei, gewinnt die kleinere Nummer.

1. **Flüssig schlägt schön.** Was ruckelt, laut wird oder hakt, ist ein Fehler, egal wie gut es aussieht. (60 fps, Schatten, Lüfter)
2. **Der Spieler behält die Kontrolle.** Das Spiel tut nie etwas Überraschendes gegen seinen Willen; jede Eingabe wirkt sofort und spürbar. (Hochschießen, Mond, WASD, Anker-Wahl)
3. **Helfen statt bestrafen.** Die Welt fängt Fehler ab und hält den Spieler im Fluss, statt ihn ausbremsen oder festsitzen zu lassen. (Polster, Masten, Seil nachgreifen)
4. **Echt als Ausgangspunkt, Spaß als Maßstab.** Echte Daten und echte Physik zuerst; wo sie das Spielen stören, wird gebogen, nicht die Wirklichkeit nachgebaut. (Schwerkraft echt, Schwung-Zug, Masten erfunden)
5. **Aufwand dahin, wo der Blick hinfällt.** Was man sieht, kennt und erlebt, wird schön; Unsichtbares und Beliebiges bleibt einfach. (Wahrzeichen, Flüsse, Luftbild über Wasser gröber)
6. **Erst groß, dann schlank.** Umfang und Erlebnis wachsen zuerst; Kosten werden danach gemessen und gesenkt, nicht vorher begrenzt. (ganz Manhattan, dann Speicher)
7. **Nur sichtbare Unterschiede zählen.** Varianten müssen sich auf den ersten Blick unterscheiden; was man nicht unterscheiden kann, fliegt raus. Im Zweifel kräftiger und lebendiger statt brav und eintönig. (Fassaden zu ähnlich, Dunst entfernt, Glas und Glanz)
8. **Lieber deutlich ausprobieren als vorsichtig tasten.** Einen Wert klar verändern, spielen, dann nachjustieren. (WASD verdoppelt, Einholen 5 auf 10 %)
9. **Messen statt raten.** Gefühlte Fehler mit Bots und Kennzahlen belegen, vorher/nachher vergleichen. Bots spielen nach denselben Regeln wie der Spieler. (Mondsprung, Abprallen)
10. **Eigenständig.** Eigene Figur, eigener Stil; nichts Geschütztes nachbauen.
11. **Fortschritt vor Perfektion.** Spielbar und gut genug jetzt, besser später.
12. **Schwingen muss fetzen.** Es soll Spaß machen und sich wie Spiderman anfühlen; Feinabstimmung statt Hilfen stapeln. Kein Festhängen an Kanten, Ecken und Wänden; kein Richtungswechsel, den der Spieler nicht versteht; nie in der Luft stecken bleiben. Zielen ist Sache des Spielers: Schüsse werden nicht korrigiert, um die Ecke kommt nur, wer genau zielt; kleine Ungenauigkeiten der Flugbahn an Ecken werden verziehen. Frontal gegen ein Haus ist selbst schuld, aber man hängt nicht ewig. Gilt beim Schwingen vor den Grundsätzen 3, 4 und 8. (Florian 2026-12-05 nach Tasks 67–84; Feinabstimmung ab Task 85)

### Kontroll-Lauf (alle 5 Commits)
Prüft die Arbeit der Task-Läufe seit der letzten Kontrolle (Zeile „Letzte Kontrolle: <Commit>“ unter „Zur Ansicht“ in `TASKS.md`). Baut selbst nichts Neues.
1. `npm run check` und `npm run check:bots` auf dem aktuellen Stand, Screenshot ansehen. Rot: Ursache beheben oder den schuldigen Commit mit `git revert` zurücknehmen.
2. Jeden neuen Commit gegen die Grundsätze prüfen: Ruckelt etwas, nimmt es dem Spieler Kontrolle, wurde ein Test aufgeweicht, mehr als ein Task gemacht, etwas gebaut, das auf Florian wartet?
3. Stimmt `TASKS.md` mit dem Code überein (abgehakt = wirklich erledigt, jede eigene Geschmackswahl unter „Zur Ansicht“ mit Grundsatz)? Stimmen die Bilder in `docs/architektur.md` noch mit Imports und `package.json` überein?
4. Kleines selbst richtigstellen; Größeres als ⛔ blockieren und unter „Zur Ansicht“ beschreiben. Wiederkehrende Fehler als Learning in die passende Directive.
5. Modell-Probe auswerten (siehe „Start“). „Letzte Kontrolle“ auf den aktuellen Commit setzen, mit `docs/laeufe.tsv` committen.
6. Pult abgleichen (Abschnitt „Pult für Florian“).
7. Nur wenn `npm run check` und `npm run check:bots` jetzt grün sind: `git push` (bei großen Dateien siehe `directives/dokumentation.md`). Nie Force-Push. In 2 Sätzen melden, was geprüft und gepusht wurde.

### Pult für Florian (im Kontroll-Lauf und in der Vorlage)
Florian sieht alles, was auf ihn wartet, auf einer Seite: https://claude.ai/artifact/FpZoLjeukszR9o567owmLY (Quelle `docs/pult/index.html`, Daten in der Datenbank der Seite, Werkzeug `ArtifactData` mit `url` der Seite; es ist verzögert geladen: zuerst `ToolSearch` mit `select:ArtifactData`, dann aufrufen, z. B. `action: "list"`, `collection: "items"`. Learning 2026-12-06: Die Anleitung nannte die alten Namen `mcp__claude-artifacts__db_*`, die es nicht mehr gibt; seit 2026-12-05 blieb das Pult deshalb ungepflegt und Florians Antworten lagen unbearbeitet. Mit `select:ArtifactData` findet es auch ein `claude -p`-Lauf, geprüft). Die Liste „Wartet auf Florian“ in `TASKS.md` bleibt die Ablage im Repo; das Pult zeigt sie zum Abhaken.
1. **Antworten holen:** `list` auf `items`. Jeder Eintrag mit `answer` und ohne `synced: true`: umsetzen (Geschmackswahl → unter „Geschmacksentscheidungen“ vermerken, „Bitte ändern“ mit `note` → neuer Task mit prüfbarem „Fertig, wenn“, Modellwahl → `MODELL_TASK` in `scripts/dauerbetrieb.sh`, Ja zu Abhängigkeit oder README → Task), die Zeile unter „Wartet auf Florian“ streichen, dann den Eintrag mit `synced: true` aktualisieren (mit `if_version`). Ohne `note` heißt „Bitte ändern“: Florian fragen, also neuen Eintrag „Was genau stört?“ anlegen.
2. **Neues eintragen:** Jede Zeile unter „Wartet auf Florian“, die noch keinen Eintrag hat, als Dokument in `items` anlegen. Felder: `kind` (`entscheiden` = Frage mit Antwortknöpfen, `ausprobieren` = im Spiel anfühlen, `kenntnis` = nur lesen), `title` (Frage oder Was, kurz), `text` (2–3 Sätze, ohne Fachjargon, was Florian tun oder wählen soll), optional `why`, `task`, `added` (TT.MM.), `order`, `links` (`[{label, query}]`, `query` ohne `?`, z. B. `abprall=b`; ohne `query` = Spiel normal), `options` (Knöpfe; ausprobieren: „Passt so“, „Bitte ändern“), optional `recommended` (eine der `options`). Bei `entscheiden` (und bei `ausprobieren` mit Wahl zwischen Varianten) Pflicht: `details` = `{hintergrund, optionen: [{name, pro: [...], contra: [...]}], empfehlung, rueckgaengig}`. Hintergrund mit belegten Zahlen (Geratenes als geschätzt kennzeichnen), je Option ehrliche Vor- und Nachteile, damit Florian ohne Nachfragen entscheiden kann. Doc-Id: kurz und stabil, z. B. `t84-boden`. Mehrere Zeilen zum selben Thema zu einem Eintrag zusammenfassen.
3. **Überholtes:** Ist eine Frage durch Code oder eine spätere Antwort erledigt, Eintrag löschen.
4. **Stand:** `status/aktuell` neu setzen: `updated` (ISO-Zeit), `runsToday`, `tasksToday`, `costToday`, `runsTotal`, `costTotal` (aus `docs/laeufe.tsv`), `openTasks`, `recent` (die letzten 6 Task-Commits als `[{task, title}]`, Titel in Klartext), `next` (ein Satz). Kein `now`-Feld (wäre bis zum nächsten Abgleich veraltet).

### Taskliste pflegen (wenn weniger als 5 machbare Tasks)
Sorgt dafür, dass immer mindestens 5 Tasks bereitliegen, die ohne Florian machbar sind.
1. Erledigtes und Überholtes prüfen; nichts von Florians Ideen löschen, nur einordnen.
2. Aus den Zielen (Abschnitte in `TASKS.md`, „Später“) neue Tasks schneiden: je einer pro Lauf machbar, mit prüfbarem „Fertig, wenn“.
3. Reihenfolge nach den Grundsätzen (kleinere Nummer zuerst), Abhängigkeiten beachten.
4. Fragen, die nur Florian beantworten kann, unter „Zur Ansicht“ sammeln statt Tasks zu blockieren.
5. Committen, in 2 Sätzen melden, was dazukam.

### Was weiter auf Florian wartet
Veröffentlichen (Task 21; ab dann veröffentlicht jeder Push, vorher fragen), neue Abhängigkeiten, neue Directives, `CLAUDE.md`, `.claude/`, Texte unter Florians Namen (README, Task 22: Entwurf schreiben, nicht freigeben). Solche Tasks überspringen und unter „Zur Ansicht“ vermerken.

## Befehle
- Prüfung jedes Laufs: `npm run check` (Exit 0 = grün; alles außer den Bot- und Streckenflügen)
- Bot- und Streckenflüge: `npm run check:bots` (`tests/bot.test.js`, `race-route.test.js`, `island-route.test.js`; Kontroll-Lauf vor jedem Push, Task-Lauf bei Bot oder Physik; Task 105). Neue lange Bot-Tests gehören in eine dieser Dateien
- OSM-Kacheln holen, umrechnen, prüfen: `npm run osm` (siehe `directives/osm-kachel.md`)
- Kennzahlen: `npm run metrics` (schreibt `public/dashboard/metrics.json`, läuft nach jedem Lauf von selbst; ansehen unter http://localhost:5173/dashboard/index.html)
- Tests: `npm test`
- Gebäudedaten: `node scripts/check-buildings.mjs [datei]`
- Entwicklungsserver: `npm run dev` (http://localhost:5173)
- Bauen: `npm run build`
- Browserprüfung: `npm run check:browser` (baut, öffnet Chrome ohne Fenster, Exit 1 bei Konsolenfehlern, Screenshot nach `dist/screenshot.png`)
- Leistung (Zeichenaufrufe, Dreiecke an drei Stellen, mit und ohne Details): `node scripts/perf.mjs`
- Zwei Seitenaufrufe nacheinander (was bleibt im Speicher des Browsers?): `node scripts/browser-check.mjs --eval "<js>" --reload "<js>"`; Werte vom ersten zum zweiten Aufruf über `sessionStorage`. Testzugang für die Bots: `learn(sekunden)` rechnet sie ohne Zeichnen weiter, `bots()` zeigt Wissen und Flug (Beispiel: `docs/ansicht/82-bot-wissen.md`)
- Browserprüfung mit Aktion: `node scripts/browser-check.mjs --eval "window.netzschwinger.place(0, 381, -10.5)"` (Testzugang `window.netzschwinger` in `src/main.js`: `place`, `look`, `shoot`, `release`)

## Learnings
- Gegen Ende eines Zielpunkts lassen sich nicht immer 5 machbare Tasks schneiden, ohne Arbeit außerhalb des Ziels zu erfinden. Dann einmal den Stand notieren und weiterarbeiten statt jede Runde neu zu pflegen (2026-12-02).
- Liegen beim Start uncommittete Änderungen da, stammen sie meist von einem abgebrochenen Task-Lauf (`docs/laeufe.tsv`, Exit ≠ 0): zuerst mit `git diff` prüfen und diesen Task fertigmachen, nicht neu bauen (2026-12-04, Task 59).
- `npm run check` nicht gleichzeitig mit `npm run check:bots` starten: beide rechnen voll, `check` lief dabei in zwei 60-s-Zeitgrenzen (`nyc.test.js`); nacheinander grün (2026-12-06, Kontrolle bis 9fb8746).
- Bilder für `docs/ansicht/` mit genau einem Pfad ohne Leerzeichen aufnehmen, Koordinaten nur in `--eval`. Zweimal landeten Koordinaten im Dateinamen (113, 119); `scripts/browser-check.mjs` bricht jetzt dabei ab (2026-12-06, Kontrolle bis 384e7d3).

# Architektur

Die Karte über dem Code: was es gibt, wie es zusammenarbeitet und wo man eingreifen kann. Für Florian: Wenn er nicht versteht, was passiert, lernt er nichts und kann nicht eingreifen.
Stand: 2026-12-09, mit Dingen zum Festhalten (`holds.js`), mit Rückmeldungen als GitHub-Issues (Abschnitt 7) und Comic-Welt (Abschnitt 3).

> **Pflege (für Claude).** Nachziehen im selben Commit, wenn eine Datei in `src/`, `scripts/`, `directives/` oder `.claude/` dazukommt, wegfällt oder ihre Aufgabe ändert, oder wenn sich Imports, Datenfluss, `npm run`-Befehle, Ablauf der Läufe, Modelle, Hooks oder Rechte ändern. Dann „Stand“ setzen. `tests/architektur.test.js` prüft, dass jede Datei hier vorkommt; die Pfeile prüft der Kontroll-Lauf gegen die Imports.
> Regeln: ein Mermaid-Bild je Frage, höchstens etwa 25 Kästen (sonst zusammenfassen), Pfeil = „benutzt / liefert an“, Kasten = Dateiname + eine Zeile Zweck, unter dem Bild höchstens drei Sätze zum Warum. Nur Belegtes (Datei, `public/dashboard/metrics.json`, `docs/laeufe.tsv`, `git log`), Unbelegtes als „nicht im Repo belegt“. Keine Details, die der Code zeigt. Neue Stellschrauben in Abschnitt 9.

Die Bilder sind Mermaid. GitHub zeigt sie direkt an, VS Code in der Markdown-Vorschau (Erweiterung „Markdown Preview Mermaid Support“).

Lesereihenfolge: 1 gibt den Überblick, 2–4 das Spiel, 5–8 den Agenten (7: wie du und der Agent miteinander reden), 9 sagt, wo du eingreifst.

---

## 1. Das Ganze auf einen Blick

```mermaid
flowchart LR
  subgraph Quellen["Quellen im Netz"]
    NYC[NYC Open Data<br/>Grundrisse + Höhen]
    OSM[OpenStreetMap<br/>ESB, Brücken]
    ORTHO[NYS Luftbilder]
  end
  subgraph Skripte["scripts/ (Node, einmalig)"]
    FETCH[holen] --> CONV[umrechnen] --> PACK[packen]
  end
  subgraph Daten["data/ + public/ (im Git)"]
    D[(Gebäude, Brücken,<br/>Luftbilder, Wahrzeichen)]
  end
  subgraph Spiel["src/ (im Browser)"]
    G[Three.js-Spiel]
  end
  Quellen --> FETCH
  PACK --> D
  D --> G
  G -->|npm run build| DIST[dist/]
  DIST -->|Push auf main → GitHub Action| PAGES[GitHub Pages<br/>öffentlich]

  CHECK{{npm run check<br/>Tests ohne Bot-Flüge · Gebäude · Browser}}
  D -.geprüft von.-> CHECK
  G -.geprüft von.-> CHECK
```

Zwei Welten: **Skripte** laufen selten und von Hand (Daten holen, umrechnen). Das **Spiel** liest nur fertige Dateien und rechnet nichts aus dem Netz.

---

## 2. Datenpipeline (scripts → data)

```mermaid
flowchart TD
  nf[nyc-fetch.mjs] --> raw[(data/nyc/raw.json<br/>data/nyc/pluto.json)]
  raw --> nc[nyc-convert.mjs<br/>Umrisse aufs 1-m-Raster → Quader]
  nc --> bj[(data/nyc/buildings.json)]
  bj --> bp[buildings-pack.mjs] --> bin[(public/buildings.bin<br/>Binärformat)]

  of[osm-fetch.mjs] --> oraw[(data/osm/raw/0_0.json)] --> oc[osm-convert.mjs] --> o00[(data/osm/0_0.json<br/>ESB mit Stufen)]

  bf[bridges-fetch.mjs] --> braw[(data/bridges/raw.json)] --> bc[bridges-convert.mjs] --> bb[(data/bridges/bridges.json)]
  bj --> bc

  bj --> orf[ortho-fetch.mjs] --> oimg[(data/ortho/*.jpg + *.json)]

  hand[von Hand] --> lm[(data/landmarks/*.json<br/>Chrysler, One WTC, Liberty)]

  geo[osm-geo.mjs<br/>GROUND, ORTHO_TILES, Umrechnung Grad→Meter] -.-> nc & oc & bc & orf
```

| Befehl | macht |
|---|---|
| `npm run nyc` | NYC holen → umrechnen → packen → Brücken umrechnen → check |
| `npm run bridges` | Brücken holen → umrechnen → check |
| `npm run ortho` | Luftbilder neu holen |
| `npm run osm` | OSM-Kacheln holen → umrechnen → check |

Regel: Umgerechnete Dateien nie von Hand ändern, nur die Regel im Skript (`directives/osm-kachel.md`).

Sonstige Skripte: `check-buildings.mjs` (prüft Gebäudedaten), `browser-check.mjs` (Chrome ohne Fenster, Screenshot; mit `--reload` ein zweiter Seitenaufruf mit demselben Speicher), `perf.mjs` (Zeichenaufrufe, Dreiecke), `bench.mjs` (Rechenzeit je Bild auf dem festen Testflug, spielt die Eingabefolge `tests/fixtures/route-midtown.json` mit `tests/fixtures/route-play.js` ab), `island-ends.mjs` (Bots fliegen vom ESB zu den vier Inselenden), `bot-routes.mjs` (Bots fliegen die Strecken des Zeitrennens mit der Standard-Steuerung aus `tests/fixtures/tune.js`, `TUNE=alt` die frühere, alle 100 Versuche ein Zwischenstand, Task 199; `STELLEN=1` zählt Endstellen, Task 138; `TRACE=1` zeichnet die letzten 10 s vor Enden in Dachhöhe auf, Task 139; `TRACE=2` alle Enden nach Ziel 2 in jeder Höhe mit Zahl der Dach-Regel-Griffe, Task 142; `DACH=0` stellt zum Gegenmessen ab, dass der Bot auf dem Dach das Seil löst, Option `roofRelease` in `createBot`, Standard an seit Task 198; `UMSEHEN=1` oder `0` schaltet `lookAround` ein oder aus: ohne Mast im Fallen auch zur Seite und nach hinten zielen, Task 164; ohne `UMSEHEN` gilt der Eintrag der Strecke in `race.js`, an nur auf „Brücken“, Task 196; `AB=<n>` zählt die Endstellen schon ab dem n-ten Ziel, mit `STELLEN=1` stehen die festgehaltenen Zwischenstände in jeder Zwischenzeile; `VERSATZ=<Zahl>` wählt einen anderen Startwertsatz, Startwerte in `bot-seeds.mjs`, Task 141), `mast-gap.mjs` (Masten in Reichweite beim häufigsten Absturz auf Downtown und Wege durch die Mastlücke, Task 158), `downtown-suche.mjs` (Downtown mit 3 Bots und der Standard-Steuerung: höchste Zielzahl, Art und Ort der Versuchsenden je Startwertsatz, `DACH=0` als Gegenprobe, Task 152), `bot-relearn.mjs` (wie oft ein Bot nach geänderter Physik neu ans Ziel kommt), `bot-island-seeds.mjs` (wie oft Bots je Startwert ein Inselende erreichen), `bot-island-session.mjs` (zwei Sitzungen nacheinander mit gespeichertem Strecken-Wissen am Inselende, Task 150), `zeichnung-messen.mjs` (Anteil der Zeichenfarben auf einem Spielbild, Task 129), `uno-messen.mjs` (Helligkeit der UNO-Scheibe gegen ihre Umgebung im ESB-Ostbild, Task 126), `bild-vergleich.mjs` (wie viele Pixel ein Bauwerk im Bild deutlich ändert, Task 145), `kissen-fluege.mjs` (Flugtest Standard, ?kissen=b, ?kissen=c auf zwei Blöcken, Ergebnis in `docs/ansicht/kissen-c-fluege.md`), `kissen-skizze.mjs` (Grundriss-Karte eines echten Blocks mit dem unsichtbaren Kissen und Flugbahnen aus dem Spielcode, Vorlage `kissen-skizze.html`, ergibt `docs/ansicht/kissen-skizze.html`), `esb-kreisen.mjs` (Sprung vom ESB, Seil an die Wand, WASD gehalten: Kreisen um das Haus statt Fallen, Task 189), `ring-suchen.mjs` (Stellen für freie Zielringe: Ring samt Flugbahn frei von Gebäuden, Task 190), `luecke-messen.mjs` (streifende Anflüge an echten Fassaden: wie oft man in eine schmale Lücke gelenkt wird, Task 188), `metrics.mjs` (Tokens und Kosten, siehe 8).

Zwei Prüfbefehle: `npm run check` (alle Tests außer den drei Dateien mit langen Flügen, Gebäude, Browser) und `npm run check:bots` (`tests/bot.test.js`, `race-route.test.js`, `island-route.test.js`; rund 25 Minuten). Den zweiten fährt der Kontroll-Lauf vor jedem Push, ein Task-Lauf nur bei Änderungen an Bot oder Physik.

Strecken-Tests (`tests/race-route.test.js`, `tests/island-route.test.js`): Bots mit festem Zufall fliegen Strecken und Inselenden (`tests/fixtures/route-bots.js`, Zielpunkte `islands.js`); nach Physikänderungen ist nichts neu zu suchen. Die Bots der Tests fliegen mit der Standard-Steuerung des Spiels (`tests/fixtures/tune.js` aus `tuneFrom`, Task 197). Ausnahme mit aufgezeichneten Eingaben (Suche mit `SUCHE=<id>`): Nordspitze, noch mit der alten Steuerung (Task 201).

---

## 3. Code-Module (src)

Pfeil = „importiert / benutzt“. `main.js` verdrahtet alles; die anderen Module kennen sich kaum.

```mermaid
flowchart TD
  main[main.js<br/>Einstieg, Szene, Spielschleife, Eingaben]
  fps[fps.js<br/>Bildrate messen]
  main --> fps

  subgraph physics["physics/ – reine Funktionen, kennt keine Szene"]
    gravity[gravity.js<br/>Schwerkraft G]
    rope[rope.js<br/>Seil: Länge halten, einholen,<br/>Schwung, Loslass-Sprung,<br/>Ausrichten, Abbiegen]
    wrap[wrap.js<br/>Seil um Hauskanten,<br/>Schalter ?seil=a (aus)]
  end

  subgraph player["player/ – die Figur"]
    movement[movement.js<br/>update: ein Physikschritt,<br/>Dächer, Wände, Polster,<br/>Einholen mit Kollision]
    web[web.js<br/>Faden zielen, Anker finden]
    controls[controls.js<br/>Maus/Tastatur, Pointer Lock]
    follow[follow.js<br/>Kamera hinter der Figur]
  end

  subgraph game["game/ – Spielregeln"]
    bot[bot.js<br/>lernender Bot,<br/>gespeichertes Wissen]
    goals[goals.js<br/>Ziele, freie Ringe (auch<br/>als Streckenziele: raceGoals) + Fortschritt]
    race[race.js<br/>Zeitrennen, Bestzeit]
    ghost[ghost.js<br/>Geist der Bestzeit]
    avatar[avatar.js<br/>gespeichertes Aussehen]
    rift[rift.js<br/>Riss in die Comic-Welt:<br/>Ort, Durchflug, offen ab erster Strecke]
  end

  subgraph world["world/ – was man sieht"]
    city[city.js<br/>alle Gebäude laden,<br/>Startpunkt]
    bbin[buildings-bin.js]
    buildings[buildings.js<br/>Quader → Meshes, Detailstufen]
    grid[grid.js<br/>Gebäude in der Nähe finden]
    deco[facade · windows · merge<br/>landmarks · tower-shape<br/>bridges · bridge-details<br/>lamps · rooftops · poles · holds · park · sky · ortho]
    figure[figure.js + face.js<br/>Figur und Gesicht]
    marks[goal-marks.js]
    comic[comic.js<br/>Comic-Look als Nachbearbeitung,<br/>Überblendung in Punkten]
    riftlook[rift-look.js<br/>Aussehen des Risses]
  end

  subgraph ui["ui/"]
    menu[menu.js<br/>Startmenü, Streckenwahl<br/>(Strecken und Tour)]
    editor[editor.js<br/>Avatar-Editor]
    zeichenblatt[zeichenblatt.js<br/>Zeichenblatt]
    wayfinder[wayfinder.js<br/>Pfeil zum nächsten Ziel]
    sound[sound.js<br/>Ton: Seil, Wind, Ziele]
    music[music.js<br/>Hintergrundmusik, 2 Welten]
  end

  main --> city & buildings & grid & deco & figure & marks
  main --> controls & follow & movement & web
  main --> bot & goals & race & ghost & avatar
  main --> menu & editor & wayfinder & sound
  sound --> music
  main --> rope
  main --> rift & comic & riftlook
  rift --> race & movement
  riftlook --> rift
  main --> wrap

  city --> bbin
  city --> movement
  city -.freie Masten.-> deco
  movement --> gravity & rope
  rope --> gravity
  web --> movement
  bot --> movement & web & rope & wrap & goals & race
  goals --> movement
  race --> goals
  editor --> figure & avatar & zeichenblatt
  zeichenblatt --> avatar
  zeichenblatt --> face
  editor --> face
  figure --> avatar & face
  marks --> goals
  deco -.rooftops: Zielring-Abstand.-> goals
  deco -.poles.-> movement
  deco -.ortho.-> geo[scripts/osm-geo.mjs]
```

Wichtig zum Verstehen:
- **Bot und Spieler teilen dieselbe Physik** (`movement.update`, `rope`, `web.autoPole`). Ein Bot ist ein Spieler ohne Hände. Darum kann man Spielgefühl mit Bots messen.
- **Bot-Wissen bleibt im Browser:** Bei jeder Verbesserung speichert `bot.js` die besten Einstellungen in `localStorage` (mit Versionsnummer, höchstens 8 Einträge); beim nächsten Start machen die Bots dort weiter. Kaputte oder alte Daten ergeben frisches Lernen.
- **Strecken lernen die Bots abschnittsweise** (nur `createBot` mit `route`): Der Weg zu einem erstmals erreichten Ziel wird mit Einstellungen und Zufallswerten festgehalten (`pool.legs`, für alle Bots) und genau nachgeflogen; verändert wird nur der offene Abschnitt. Auf Abschnitten ab 2 km kommen Zwischenstände alle 200 m dazu; führt von dort in 100 Versuchen nichts weiter, wird der letzte verworfen. Gespeichert je Strecke (`loadPool(storage, id)`, `localStorage` `netzschwinger.bots.route.<id>`); die nächste Sitzung fliegt die Abschnitte nach und verwirft einen, der nicht mehr ans Ziel führt, samt allen danach. Die verworfenen bleiben für die Sitzung als Vorlage (`pool.old`): die Hälfte der Versuche am offenen Abschnitt wandelt sie ab. Ist die ganze Strecke geschafft, wandelt die Hälfte der Versuche einen Abschnitt von Ziel zu Ziel ab (neue Zufallswerte ab einem Schwung oder andere Einstellungen); nur wer schneller ans letzte Ziel kommt, ersetzt den festgehaltenen Weg. Die andere Hälfte fliegt den schnellsten nach (Anteil per `?botnach=`, Task 106: 0,5 gemessen am besten). Im Spiel fliegen sie die Strecke, solange ein Zeitrennen läuft (`flyBots` in `main.js`): je Strecke eigene Bots und eigenes Wissen, danach wieder die freien. Beim nächsten Rennen machen sie dort weiter, wo sie waren (`?botstart=b`: sie starten jedes Mal neu mit dem Spieler). Ihre Zeiten zählen nicht als Bestzeit.
- **`grid.js` ist der Engpass-Schutz:** Die Physik fragt pro Schritt nur die Gebäude im Umkreis von 10 m ab, nie alle 140 000.
- **Comic-Welt:** Nach der ersten geschafften Strecke öffnet sich ein Riss nahe am Start (`rift.js`, gespeichert in `localStorage` `netzschwinger.riss`). Durchschwingen oder Taste K wechselt die Welt: `comic.js` malt die Szene dann in ein Zwischenbild und macht daraus Umrisse, flächige Farben, Rasterpunkte und Farbversatz. In der normalen Welt kostet das nichts, weil direkt gerendert wird.
- **Gemalte Zeichnungen:** Der Avatar liegt in `localStorage` `netzschwinger.avatar`; „Zeichnung speichern“ im Editor hängt sie zusätzlich an die Sammlung `netzschwinger.zeichnungen` an (Gesicht, Anzug und Hinterkopf getrennt, `avatar.js`), nur im selben Browser.
- **Daten kommen fertig an:** `city.js` lädt `public/buildings.bin` und die JSON-Dateien, ersetzt NYC-Blöcke durch Wahrzeichen (`REPLACED`) und liefert eine Liste von Quadern.

---

## 4. Ein Bild im Browser (Spielschleife)

```mermaid
sequenceDiagram
  participant B as Browser (bis 60 Bilder/s)
  participant M as main.js frame()
  participant P as Physik (movement, rope)
  participant Bots as bot.js
  participant W as Welt (ortho, buildings, sky)
  participant R as Renderer

  B->>M: neues Bild
  M->>M: Eingaben lesen, Zeit sammeln
  loop so oft wie feste Physikschritte (PHYSICS_DT) angefallen sind
    M->>Bots: step() für jeden Bot
    M->>P: Seil einholen / nachgreifen
    M->>P: update(Spieler, Eingabe, Gebäude in der Nähe)
    P-->>M: neuer Zustand
    M->>M: Ziele prüfen
  end
  M->>M: zwischen den letzten zwei Schritten einblenden (kein Ruckeln)
  M->>W: Sonne/Schatten nachführen, scharfe Luftbilder nur nah, Detailstufen
  M->>R: render(scene, camera), in der Comic-Welt über comic.js
```

**Pause (Esc):** Wird die Maus frei, zeigt `main.js` das Menü mit „Weiter“ und sammelt keine Zeit mehr an: Physik, Bots und ihre Uhr stehen, gezeichnet wird weiter. Weiter geht es erst, wenn die Maus wirklich wieder gefangen ist, weil der Browser das kurz nach Esc ablehnen kann.

Physik und Bild sind entkoppelt: Physik rechnet in festen Schritten, das Bild zeigt eine Zwischenstellung. Das ist der Grund für Grundsatz 1 („flüssig schlägt schön“) im Code.

---

## 5. Wie Claude sich steuert: Dokumente

```mermaid
flowchart LR
  CM[CLAUDE.md<br/>Grundregeln, Grenzen] --> DIR[directives/<br/>je Aufgabentyp:<br/>wann, wie, Learnings]
  DIR --> TASKS[TASKS.md<br/>Backlog, Zur Ansicht,<br/>Letzte Kontrolle/Vorlage]
  DIR --> PROB[PROBLEME.md<br/>Blockiertes]
  CM --> ARCH[docs/architektur.md<br/>diese Karte]
  TASKS --> RUN((ein Lauf))
  ISS[GitHub-Issues<br/>feedback: Florian meldet<br/>florian: Agent fragt] <-->|liest, kommentiert, legt an| RUN
  RUN -->|schreibt zurück| TASKS & PROB & DIR
  RUN -->|Code + Tests| CODE[src/ scripts/ tests/]
```

| Directive | gilt, wenn |
|---|---|
| `task-lauf.md` | ein Task aus `TASKS.md` erledigt wird (auch Dauerbetrieb, Grundsätze, Kontroll-Lauf) |
| `code.md` | `src/` oder `tests/` geändert wird |
| `dokumentation.md` | committet oder ein Dokument geändert wird |
| `problem-lauf.md` | etwas in `PROBLEME.md` landet |
| `osm-kachel.md` | Gebäude aus OSM/NYC geholt werden |
| `pilot.md` | ein neuer Aufgabentyp zum ersten Mal läuft |

---

## 6. Wie Claude sich steuert: ein Lauf

Dauerbetrieb, Stufe 4 (`directives/task-lauf.md`). Jeder Lauf entscheidet zuerst, was dran ist, macht genau das und hört auf.

```mermaid
flowchart TD
  LD[[launchd-Dienst auf dem Mac mini<br/>scripts/dauerbetrieb-einrichten.sh<br/>startet nach Neustart, hält Mac wach]] --> SH
  SH[[scripts/dauerbetrieb.sh<br/>Schleife bis Datei STOP]] --> S
  S([Lauf startet<br/>claude -p, Modell je Art]) --> A{nach 18 Uhr und<br/>Letzte Vorlage ≠ heute?}
  A -->|ja| V[Vorlage für Florian<br/>Geschmacksentscheidungen melden,<br/>nichts bauen]
  A -->|nein| B{≥ 5 Commits seit<br/>Letzte Kontrolle?}
  B -->|ja| K[Kontroll-Lauf<br/>check + check:bots, Commits gegen Grundsätze,<br/>TASKS stimmt? → push]
  B -->|nein| C{Rückmeldung offen oder < 5 offene Tasks,<br/>und letzter Lauf keine Pflege?}
  C -->|ja| T[Taskliste pflegen<br/>zuerst Rückmeldungen → Tasks,<br/>dann neue Tasks schneiden]
  C -->|nein| L[Task-Lauf<br/>oberster offener Task]

  L --> L1[umsetzen, 1–2 Dateien + Test]
  L1 --> L2{npm run check grün?<br/>bei Bot/Physik auch check:bots}
  L2 -->|nein| L3[Ursache beheben]
  L3 --> L2
  L2 -->|ja| L4[abhaken, lokal committen]
  L1 -->|passt nicht / blockiert| PR[PROBLEME.md, Task ⛔,<br/>nächster Task]
  L1 -->|Geschmacksfrage| GE[selbst wählen nach Grundsätzen,<br/>Gameplay per ?schalter, Grafik mit<br/>3 Screenshots, unter „Zur Ansicht“]

  K -->|grün| PUSH[git push → GitHub Pages<br/>veröffentlicht automatisch]
  V & K & T & L4 & PR --> E([Lauf endet<br/>Zeile in docs/laeufe.tsv])
  E --> SH
```

Die Fragen „Vorlage?“, „Kontrolle?“ und „Taskliste oder Task?“ beantwortet das Skript (feste Regeln, Code antwortet; offene Rückmeldungen zählt es per `gh`, Abschnitt 7), danach wählt es das Modell. Das Skript hält auch selbst an: nach 3 Task-Läufen ohne Commit, nach 3 abgebrochenen Läufen oder wenn nach einer Pflege kein offener Task übrig ist (Ziel erreicht).

**Aufhören** (alle Läufe beenden, Florian Bescheid geben): Version 2 erreicht, oder 3 Task-Läufe ohne Ergebnis, oder `npm run check` zweimal hintereinander rot im Kontroll-Lauf.

---

## 7. Wie du und der Agent miteinander reden: Issues

Zwei Richtungen, beide als GitHub-Issues, weil `gh` in jedem `claude -p`-Lauf geht (die Pult-Datenbank ging dort nicht, Learning 2026-12-07).

```mermaid
flowchart LR
  F([Florian<br/>oder Gast an seinem Laptop]) -->|Issue anlegen<br/>Vorlage .github/ISSUE_TEMPLATE/feedback.md| FB[(Issues feedback<br/>nur von florian2323)]
  FB -->|Skript zählt unbearbeitete| SH[[scripts/dauerbetrieb.sh]]
  SH --> P[Taskliste pflegen]
  P -->|klar| T[Task oben in TASKS.md<br/>Florians Rückmeldungen]
  P -->|Kern: Steuerung, Gefühl| V[Task: Variante per ?schalter]
  P -->|unklar| NF[🤖 Nachfrage im Issue]
  NF --> F
  T & V --> L[Task-Lauf] -->|🤖 Ergebnis im Issue| FB
  L & K[Kontroll-Lauf, Vorlage] -->|Frage, Ausprobieren, Kenntnis| FL[(Issues florian<br/>Wartet auf Florian)]
  F -->|Kästchen, Kommentar| FL -->|Kontroll-Lauf holt ab| T
```

Fremde Issues zählen nicht: Das Projekt ist öffentlich, bearbeitet wird nur, was von `florian2323` kommt; Gäste melden über Florian, er siebt beim Eintippen aus. Weil die Läufe mit Florians Konto schreiben, beginnt jeder Lauf-Kommentar mit 🤖. Florians Antwort ist ein Kommentar von `florian2323` ohne 🤖; Kommentare anderer in Florians Issues lässt das Skript vor dem Zählen weg (kommentieren kann jeder). Bot-Rückmeldungen (Bots melden auffällige Stellen) sind noch nicht gebaut und kämen später als dritte Quelle in dieselbe Liste.

---

## 8. Wie Claude sich steuert: Modelle, Helfer, Schutz

```mermaid
flowchart LR
  subgraph Sitzung["Claude-Code-Sitzung im Projektordner"]
    O[Hauptmodell<br/>claude-opus-5-5<br/>plant, schreibt Code, entscheidet]
    O -->|reine Suchaufgaben| H[Subagent „sucher“<br/>claude-haiku-5-5<br/>nur Read, Grep, Glob]
  end
  O -->|vor jedem Edit/Write| HK1[Hook schutz.py<br/>blockiert .env und .git/]
  O -->|Bash| PERM{Rechte<br/>.claude/settings.json}
  PERM -->|erlaubt| OK[npm run/test, vitest, node scripts/,<br/>git status/diff/log/add/commit/revert/stash/checkout,<br/>git push, push mit großem Puffer,<br/>gh issue list/view/comment/close,<br/>gh issue create nur mit florian]
  PERM -->|fragt Florian| ASK[npm install, CLAUDE.md, .claude/]
  PERM -->|verboten| NO[.env lesen, force-push, reset --hard]
  Sitzung -->|nach jedem Lauf| HK2[scripts/dauerbetrieb.sh<br/>ruft scripts/metrics.mjs<br/>→ public/dashboard/metrics.json]
```

| Wer | Modell | Wofür | Festgelegt in |
|---|---|---|---|
| Task-Lauf | Sonnet (Probe seit 2026-12-04, vorher Opus) | ein Task | `MODELL_TASK` in `scripts/dauerbetrieb.sh` |
| Kontroll-Lauf, Vorlage, Taskliste pflegen | Opus | prüfen, pushen, Florian berichten, Modell-Probe auswerten, neue Tasks schneiden | `MODELL_STEUER` in `scripts/dauerbetrieb.sh` |
| Sitzung mit Florian | was in der Sitzung eingestellt ist | Gespräche, Umbauten wie diese Karte | keine Regel |
| `sucher` | Haiku (`claude-haiku-5-5`) | Code und Daten durchsuchen, nichts ändern | `.claude/agents/sucher.md` |
| Skripte | kein Modell | alles Deterministische | `scripts/` |
| Pilot-Regel | erst groß, dann Skript, kleines Modell nur für Lücken | neue Aufgabentypen | `directives/pilot.md` |

Belegt durch `public/dashboard/metrics.json`: bis 2026-12-04 nur Opus, Haiku in zwei Sitzungen (als `sucher`).

**Start:** `scripts/dauerbetrieb.sh` auf dem Mac mini, als launchd-Dienst (`scripts/dauerbetrieb-einrichten.sh`, Ausgabe in `dauerbetrieb.log`), `claude -p --permission-mode auto`, höchstens `BUDGET_USD` (5 $) je Lauf, jeder Lauf als Zeile in `docs/laeufe.tsv` (Art, Modell, Commits, Kosten). Verweigert `claude -p` einen Befehl (keine Freigabe ohne Mensch), zählt der Lauf als Abbruch (exit 77), auch wenn claude mit 0 endet; die verweigerten Befehle stehen in `dauerbetrieb.log`. Ist das Abo-Limit erschöpft (exit 78), wartet das Skript 30 Minuten und versucht es erneut, ohne das als Abbruch zu zählen; nach 3 echten Abbrüchen hintereinander legt es `STOP` an. Bis 2026-12-04 von Hand gestartet, ohne festes Modell (die Lücke, die diese Karte gezeigt hat). Keine Cloud-Routine.
**Modell-Probe:** Nach 10 Sonnet-Task-Läufen vergleicht der Kontroll-Lauf mit Opus (erledigt, zurückgenommen, Kosten); Florian entscheidet (`directives/task-lauf.md`, „Start“).

---

## 9. Wo du eingreifen kannst

| Du willst … | Stellschraube |
|---|---|
| Reihenfolge oder Inhalt der Arbeit ändern | `TASKS.md`: Task verschieben, ändern, ⛔ setzen |
| eine Geschmacksentscheidung umstellen | Liste „Geschmacksentscheidungen“ in `TASKS.md`; Grafik an den Screenshots `docs/ansicht/<task>-<variante>-weit/mittel/nah.png` prüfen, Gameplay per URL-Schalter (`?name=a`) anspielen; Wunsch als Task in `TASKS.md` |
| wie der Agent Geschmack entscheidet | Grundsätze in `directives/task-lauf.md` |
| wie viel er allein darf | „Autonomie“ in `directives/task-lauf.md`, Grenzen in `CLAUDE.md`, Rechte in `.claude/settings.json` |
| ein anderes Modell für Suchen | `model:` in `.claude/agents/sucher.md` |
| eine Datenregel (z. B. Rand, Raster) | Regelblock oben im jeweiligen `scripts/*-convert.mjs`, danach `npm run nyc` |
| das Spielgefühl | Konstanten in `src/physics/rope.js`, `src/player/movement.js`; zum Ausprobieren `?gefuehl=a|b|c`, alte Abprallregeln `?abprall=a` (erste) und `?abprall=b` (vor Task 80), fester kleiner Abstoß `?abprall=d`, Seil um Hauskanten (Standard seit Task 93, `?seil=a` aus), am Seil im Schwung nur ein Zehntel Verschieben mit WASD `?luft=b` (Task 189), Ausrichten und Abbiegen mit A/D `?kreuzung=b` (Standard seit Task 93: aus), Weiterdrehen in der Luft `?kurve=b` (Standard: aus); `tuneFrom` in `src/player/movement.js` setzt die Standardwerte, Polster ohne Extraschub `?wand=b`, an knapp gestreiften Hausecken seitlich vorbei `?ecke=b`, unsichtbares Kissen: Standard ist Variante c (gespannt über Häuser bis 5 m Abstand, schräge Ecken, lenkt mit vollem Tempo um, Karte `scripts/kissen-skizze.mjs`), das alte Polster `?kissen=a`, frontal keine Hilfe und streifend kein Tempoverlust `?kissen=b` (enthält die Ecken-Regel), Seil durch ein Haus löst sich, wenn man fast steht, `?schweben=b`, ohne freie Masten an der Nordspitze `?inwood=a` (`parkPoles` in `src/world/poles.js`), Wassertürme, Kräne und Ballons (Standard seit Task 187, auf den langen Strecken (auch „Brücken“, Task 191) und von Downtown bis zur Südspitze in drei Höhenstufen, im Central Park nur Ballons auf zwei Wegen längs und quer (Task 195); `?halt=a` schaltet sie ab; `src/world/holds.js`, von `city.js` dazugeladen, `check-buildings.mjs` überspringt sie beim Grundflächen-Vergleich, `tests/holds.test.js` prüft sie in 3D) |
| den Ton | Konstanten (`WIND`, `HISS_*`, `CHIME`) in `src/ui/sound.js`; im Spiel Taste M |
| die Musik | `src/ui/music.js` (Akkorde, Takt, Lautstärke `MUSIC_GAIN`); `?musik=0` aus; Welt kommt je Bild aus `comic.on` |
| die Comic-Welt | Aussehen in `src/world/comic.js` (Stufen `?comic=1|2|3`, startet darin und öffnet den Riss), Übergang anhalten `?welt=0.5`; Lage des Risses in `src/game/rift.js`, sein Aussehen in `src/world/rift-look.js`; im Spiel Taste K, sobald der Riss offen ist |
| Läufe starten | einmalig `scripts/dauerbetrieb-einrichten.sh` (Dienst); `scripts/dauerbetrieb.sh --probe` zeigt, was als Nächstes käme |
| Läufe anhalten | `touch STOP` im Projektordner (hält nach dem laufenden Lauf, auch nach Neustart) |
| wieder anwerfen | `rm STOP && launchctl kickstart gui/$(id -u)/de.netzschwinger.dauerbetrieb` |
| Dienst ganz entfernen | `scripts/dauerbetrieb-einrichten.sh --weg` |
| Modell oder Budget je Lauf | `MODELL_TASK`, `MODELL_STEUER`, `BUDGET_USD` in `scripts/dauerbetrieb.sh` oder beim Start setzen |
| sehen, was auf Florian wartet, und antworten | GitHub-Issues mit der Markierung `florian`, verlinkt vom Pult https://claude.ai/artifact/FpZoLjeukszR9o567owmLY (Seite `docs/pult/index.html`: Spiel, Dashboard, Fragen). Der Kontroll-Lauf gleicht sie per `gh` mit „Wartet auf Florian“ in `TASKS.md` ab (`directives/task-lauf.md`, „Fragen an Florian“) |
| selbst etwas melden (Fehler, Wunsch, Idee, auch für einen Gast) | neues Issue mit der Vorlage „Rückmeldung“ https://github.com/florian2323/netzschwinger-nyc/issues/new?labels=feedback&template=feedback.md (Markierung `feedback`, Link auf dem Pult); der nächste Lauf macht daraus einen Task ganz oben, Antworten kommen im Issue mit 🤖 (Abschnitt 7, `directives/task-lauf.md`, „Rückmeldungen von Florian“) |
| sehen, was die Läufe gemacht und gekostet haben | `docs/laeufe.tsv` |
| was veröffentlicht wird | jeder Push auf `main` geht live (`.github/workflows/pages.yml`) |

- **Sightseeing-Tour** (Task 192): `TOURS` in `race.js` neben `ROUTES`, gleiche Mechanik (`createRace`), aber `tour: true`: Uhr steht, keine Bestzeit, kein Geist, kein Riss, `flyBots(null)`. Halte sind Namen oder `{ name, nth, label }`. Bots, Bestzeitspeicher und Bot-Tests laufen nur über `ROUTES`.

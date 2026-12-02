# Tasks

Ablauf: `directives/task-lauf.md`. Dauerbetrieb seit 2026-12-02 (Stufe 4).

## Zur Ansicht für Florian

Letzte Kontrolle: f6ce0cb
Letzte Vorlage: 2026-12-01
Stand Version 1 (2026-12-02, Taskliste): außer den Avatar-Tasks warten alle offenen Tasks von Version 1 auf Florian (21 Veröffentlichen, 22 README-Freigabe, 26 Spieltest). Nach den Avatar-Tasks ist Version 1 erreicht, die Läufe hören dann auf.

### Geschmacksentscheidungen

- **2026-12-02, Task 19 Fassaden:** gewählt **c „Kräftig“** (satte Farben: tiefes Blau, Türkis, Gold, leuchtender Backstein, helles Weiß; Regeln nach Baujahr wie bisher). Grundsatz 7: im Zweifel kräftiger und lebendiger. Bisherige Fassung bleibt über `?fassade=a`. Eine dritte Variante „Glasstadt“ (mehr Glastürme) sah fast gleich aus wie a und flog raus (ebenfalls Grundsatz 7). Screenshots: `docs/ansicht/19-fassade-a.png`, `docs/ansicht/19-fassade-c.png`. Seit Task 20 Standard. Das rotbraune ESB ist seit Task 31 behoben.

- **2026-12-02, Task 24 Ziele:** roter Ring (Radius 6 m) mit schwachem roten Lichtstrahl (120 m) darüber, erreicht wird beides grün; Anzeige „Ziele 2 / 11 · Name“ oben in der Mitte. Grundsatz 2 (der Spieler soll sehen, wohin er kann) und 5 (Ziele auf den bekannten Gebäuden). Ohne Schalter: der Strahl ist die einzige Zutat über Florians „rote Kreise“ hinaus. Screenshot: `docs/ansicht/24-ziele.png`.

- **2026-12-02, Task 27 Bots:** Tafel oben rechts (je Bot: Versuch, bestes Ergebnis, Zeitpunkte der Ziele), Bots tragen reihum die Muster a, b, c (`?figur=` setzt eins für alle; eigene Designs folgen mit Task 28). Das Startziel auf dem ESB wird erst nach dem Wegfliegen eingeblendet, sonst lag am Start ein großer roter Ring im Bild (Grundsatz 1/7). Screenshot: `docs/ansicht/27-bots.png`.

- **2026-12-02, Task 28 Bot-Designs:** zu den drei bisherigen Mustern fünf neue: Grün/Gold-Zickzack, Orange/schwarze Waben, Lila/pinke Streifen, Weiß/blaue Waben, Gelb/schwarze Streifen. Jeder Bot hat eine eigene kräftige Erkennungsfarbe für Faden und Tafel. Grundsatz 7 (auf den ersten Blick unterscheidbar, kräftig) und 10 (eigene Figuren). `?figur=a..h` setzt ein Design für alle. Screenshot mit 8 Bots: `docs/ansicht/28-bots.png` (`?bots=8`).

- **2026-12-02, Task 29 Brücken:** gewählt **b „detailreich“**: Brooklyn-Türme als Steintürme mit zwei gotischen Spitzbögen, Geländer an allen Fahrbahnen, Fachwerk unter den Hängebrücken, bei `?licht=abend` Lichterketten an den Tragseilen. Grundsatz 5 (Wahrzeichen schön) und 7 (deutlich sichtbar). Schlicht bleibt über `?bruecke=a`. Screenshots: `docs/ansicht/29-bruecke-a.png`, `29-bruecke-b.png`, `29-bruecke-b-abend.png`.

- **2026-12-02, Task 35 Startmenü:** dunkle Tafel mitten über der laufenden Stadt (Bots schwingen schon im Hintergrund), Titel im Blau-Rot-Verlauf der Figur, roter Knopf „Spielen“, blauer Knopf „Avatar gestalten“. Grundsatz 7 (kräftig) und 11. Ohne Varianten; `?menu=aus` überspringt es. Screenshot: `docs/ansicht/35-menue.png`.

- **2026-12-02, Task 30 Chrysler:** gewählt **b**: silberne Krone aus gestaffelten Bögen (abwechselnd silber und dunkel) mit Spitze bis 319 m, Schaft und Sockel als Stufen. Grundsatz 5 (Wahrzeichen schön) und 7. Schlicht (nur Stufen) über `?wahrzeichen=a`. Maße der Stufen geschätzt. Screenshots: `docs/ansicht/30-chrysler-a.png`, `30-chrysler-b.png`.

- **2026-12-02, Task 31 ESB:** gewählt **b**: silberner Ankermast (330–390 m) mit Nadel bis 443 m, oberste Stockwerke (ab 290 m) leuchten warm gelb. Grundsatz 5 und 7. Farbe des Leuchtens frei gewählt (das echte ESB wechselt die Farben). Schlicht über `?wahrzeichen=a` (Kalkstein gilt für beide). Screenshots: `docs/ansicht/31-esb-a.png`, `31-esb-b.png`.

- **2026-12-02, Task 32 One WTC:** gewählt **b**: Sockelwürfel, darüber acht Glasdreiecke vom Quadrat zum gedrehten Quadrat, hellblaues Glas ohne Fensterraster, silberne Spitze mit Ring. Grundsatz 5 (erkennbare Silhouette). Schlicht über `?wahrzeichen=a`. Screenshots: `docs/ansicht/32-wtc-a.png`, `32-wtc-b.png`.

- **2026-12-02, Task 33 Freiheitsstatue:** gewählt **b**: Sternfort mit elf Zacken, leicht verjüngter Sockel, grüne Kupferfigur mit Krone aus sieben Strahlen, erhobener Fackel mit leuchtender Flamme und Tafel (bewusst grob, aus einfachen Körpern). Grundsatz 5 und 11. Schlicht (drei Quader) über `?wahrzeichen=a`. Screenshots: `docs/ansicht/33-liberty-a.png`, `33-liberty-b.png`.

- **2026-12-02, Task 34 Flatiron:** gewählt **b**: glatter Keil mit Spitze nach Norden, Kalkstein mit Fensterraster, Gesims oben. Grundsatz 5 und 7. Treppenform über `?wahrzeichen=a`. Screenshots: `docs/ansicht/34-flatiron-a.png`, `34-flatiron-b.png`.

- **2026-12-02, Task 45 ESB-Ring:** Florian wollte den Ring über Kopfhöhe, gern senkrecht. Über der Antennenspitze (443 m) wäre er unerreichbar, weil die Hilfen seit Task 44 höchstens 20 m über den Anker tragen und es dort oben keinen Anker gibt. Deshalb steht er neben dem Ankermast über der obersten Terrasse: 15 m über dem Dach (Sprung reicht 4,4 m), im Schwung am Mast oder an den Terrassen-Masten erreichbar. Grundsatz 2 und 3. Screenshot: `docs/ansicht/45-esb-ring.png`.

- **2026-12-02, Task 37a Editor:** links die Figur groß und langsam drehend auf dunklem Blau-Lila-Verlauf, rechts eine dunkle Leiste mit Titel, darunter „Abbrechen“ (grau) und „Fertig“ (rot, wie „Spielen“). Grundsatz 7 und 11. Screenshot: `docs/ansicht/37a-editor.png`.

- **2026-12-02, Task 37 Gesicht:** Comic-Gesicht mit kräftigen Linien, Teile und Namen frei gewählt (z. B. Augen Punkte/Rund/Mandel/Müde/Groß/Sterne, Haare Kurz/Glatze/Pony/Lang/Iro/Locken). „Maske“ bleibt Standard, damit Bots und bisherige Figur gleich aussehen. Vorschau schwenkt ±35° statt sich ganz zu drehen, damit das Gesicht sichtbar bleibt. Grundsatz 7 und 10. Bilder: `docs/ansicht/37-gesicht-1.png` bis `-3.png`.

### Wartet auf Florian

- **Task 26 Abprallen:** gemessen besser (877 -> 37 von 3000 Fällen zu hoch); bitte einmal spielen.
- **Task 21 GitHub Pages:** wartet auf Freigabe zum Veröffentlichen.
- **Task 22 README:** Entwurf liegt in `docs/ansicht/22-readme-entwurf.md`; nach Freigabe ersetzt er `README.md` (Spiel-Link erst nach Task 21).

## Woche 1: Stadt sichtbar

- [x] **1. Szene:** (2026-11-30; Boden und Konsole in Chrome ohne Fenster geprüft, Maus von Florian geprüft) `src/main.js` mit Renderer, Kamera, Licht und grauem Boden (1000 × 1000 m); `index.html` lädt das Skript. Kamera per OrbitControls drehbar.
  - Fertig, wenn: `npm run dev` zeigt den Boden, Maus dreht die Kamera, keine Fehler in der Konsole.
- [x] **2. Gebäudedaten:** (2026-11-30; kaputte Datei getestet: scheitert) `data/buildings.json` mit 3 Quadern von Hand (`id`, `x`, `z`, `width`, `depth`, `height`) und `tests/buildings.test.js` als Schema-Check.
  - Fertig, wenn: Test grün; ein absichtlich kaputter Eintrag (z. B. Höhe fehlt) lässt ihn scheitern.
- [x] **3. Gebäude zeigen:** (2026-11-30; Lage und Höhe per Test, Bild per Browserprüfung) `src/world/buildings.js` erzeugt aus der JSON-Datei Quader in der Szene.
  - Fertig, wenn: die 3 Quader stehen an den richtigen Stellen und Höhen.
- [x] **4. Empire State Building:** (2026-11-30; neues Feld `base` nach Florians Wahl; Blockmaße geschätzt, Gesamthöhe 381 m per Test) im Ursprung als 3–4 gestapelte Quader, Gesamthöhe 381 m (ohne Antenne).
  - Fertig, wenn: es ist das höchste Gebäude der Szene und steht bei (0, 0, 0).
- [x] **5. Mehr Gebäude:** (2026-11-30; 20 Gebäude plus Empire State Building, alle `source: estimate`; Prüfung `scripts/check-buildings.mjs`) auf etwa 20 Gebäude rund um das Empire State Building erweitern (Höhen grob geschätzt, als Schätzung markiert).
  - Fertig, wenn: Schema-Test grün, keine Überschneidungen am Boden.

## Woche 2: Bewegen

- [x] **6. Maussteuerung:** (2026-11-30; von Florian geprüft) `src/player/controls.js` mit Pointer Lock, Maus dreht den Blick (Ego-Perspektive).
  - Fertig, wenn: Klick ins Bild sperrt die Maus, Esc gibt sie frei.
- [x] **7. Schwerkraft:** (2026-11-30; dazu Tests für Bildraten-Unabhängigkeit und Wurf; eine vereinfachte Rechnung fällt durch) `src/physics/gravity.js` als reine Funktion `step(state, dt)` und `tests/gravity.test.js`.
  - Fertig, wenn: Test prüft freien Fall (nach 1 s etwa 4,9 m gefallen, Geschwindigkeit etwa 9,81 m/s).
- [x] **8. Laufen und Absturz:** (2026-11-30; Tests für Landen und Neustart, von Florian geprüft; Schwerkraft bleibt echt) WASD auf dem Dach, über die Kante fällt man; unter y = 0 Neustart oben auf dem Empire State Building.
  - Fertig, wenn: von Hand geprüft, Neustart passiert jedes Mal.

## Woche 3: Schwingen von A bis Z

Ziel: einmal komplett belegt, dass der Kern trägt, bevor die Stadt wächst.

- [x] **9. Kollision:** (2026-11-30; Gegenprobe: ohne Kollision fallen 3 Tests durch) Spieler kommt nicht in Gebäude hinein; läuft er schräg gegen eine Wand, gleitet er daran entlang. Zustand bekommt `vx`, `vz` (Schwung in der Luft bleibt erhalten, Landung stoppt ihn).
  - Fertig, wenn: Tests für Wand stoppt, Entlanggleiten, Fallen dicht an einer Fassade; bisherige Tests grün.
- [x] **10. Faden schießen:** (2026-11-30; Linie per `check:browser --eval` fotografiert) `src/player/web.js` findet per Strahl aus der Blickrichtung den ersten Gebäudepunkt (höchstens 300 m weit); Linksklick hängt den Faden dort ein, Rechtsklick löst ihn; der Faden ist als Linie sichtbar.
  - Fertig, wenn: Tests für Treffer, Fehlschuss (Himmel, zu weit) und verdecktes Ziel; Linie im Screenshot.
- [x] **11. Pendel:** (2026-11-30; feste Physikschritte 1/120 s, nach 20 s noch 97,7 % Energie) `src/physics/rope.js`: Faden hält die Länge (nur Zug, kein Druck), Gebäude bremsen weiter. Nach dem Lösen fliegt man mit dem Schwung weiter.
  - Fertig, wenn: Tests für Fadenlänge, Energie (höchstens wenige Prozent Verlust) und Schwingungsdauer etwa 2π·√(L/g) bei kleinem Ausschlag.
- [x] **12. Durchlauf A bis Z:** (2026-11-30; Test grün, Florian hat es selbst geschafft) Test spielt eine feste Eingabe ab: vom Empire State Building Faden schießen, schwingen, lösen, auf einem anderen Dach landen. Dazu von Hand gespielt.
  - Fertig, wenn: Test grün, und Florian hat es selbst geschafft.

## Woche 4: OSM-Pilot (echte Gebäude)

Ablauf nach `directives/pilot.md`: eine Kachel komplett, danach übernimmt das Skript die übrigen.

- [x] **13. Rohdaten holen:** (2026-11-30; Kachel 0_0, 90 Elemente; Overpass-Server oft ausgelastet, Skript wechselt Server und wiederholt) `scripts/osm-fetch.mjs <kachel>` lädt Gebäude und Gebäudeteile einer Kachel (250 × 250 m) über die Overpass-API nach `data/osm/raw/`. Vorhandene Dateien werden nicht neu geladen.
  - Fertig, wenn: Rohdaten der Kachel mit dem Empire State Building liegen im Repo; Quellenangabe (ODbL) in der README.
- [x] **14. Umrechnen:** (2026-11-30; 188 Quader; unregelmäßige Grundrisse in Rechtecke zerlegt; Empire State Building laut OSM: Dach 390 m, Antenne 443 m) `scripts/osm-convert.mjs` macht aus Rohdaten Quader im eigenen Format (`source: "osm"`): Meter um das Empire State Building, Achsen am Straßenraster von Manhattan ausgerichtet, Höhe aus `height` oder `building:levels`, Gebäudeteile gestapelt über `min_height`.
  - Fertig, wenn: Referenzdatei der Pilot-Kachel (Golden File) und Tests: gute Rohdaten ergeben sie, kaputte (ohne Höhe, ohne Umriss) werden gemeldet; Empire State Building etwa 381 m.
- [x] **15. Einbauen:** (2026-11-30, 615c334; Florian ist geschwungen) Spiel lädt die OSM-Kacheln statt der geschätzten Gebäude; Start und Durchlauf A bis Z passen sich an.
  - Fertig, wenn: `npm run check` grün, Florian ist von Hand geschwungen.
- [x] **16. Übergabe:** (2026-11-30; statt 25 OSM-Kacheln eine Abfrage bei NYC Open Data, 4310 Quader; Empire State Building bleibt aus OSM; `npm run nyc`) Die übrigen Kacheln des Bodens (1250 × 1250 m) laufen nur noch über die Skripte.
  - Fertig, wenn: alle 25 Kacheln drin, ohne Handarbeit, `npm run check` grün.

## Woche 5: Schön und spielbar

Ziel: die echte Stadt flüssig, ohne Bildfehler und mit Gesicht; danach öffentlich spielbar. 🎨 = Florian wählt aus Varianten.

- [x] **17. Eine Zeichnung für alle Gebäude:** (2026-11-30; dazu Raster `src/world/grid.js`: Physik und Gebäudeprüfung vergleichen nur Nachbarn) `src/world/buildings.js` baut die über 4000 Quader als ein `InstancedMesh` statt als einzelne Meshes (eine Zeichnung statt Tausender).
  - Fertig, wenn: Test prüft Anzahl, Lage und Größe der Instanzen gegen die Daten; `npm run check` grün; Screenshot unverändert.
- [x] **18. Kamera bleibt draußen:** (2026-11-30; Kollision prüft den ganzen Körper bis 1,9 m, Kopf stößt an Unterseiten; Gegenprobe: ohne Korrektur fallen 2 von 5 Tests in `tests/camera.test.js` durch) Das Auge (1,8 m über den Füßen) gerät nie in einen Quader, auch nicht beim Schwingen unter Vorsprünge oder dicht an Fassaden; sonst sieht man die dunkle Unterseite gestapelter Quader.
  - Fertig, wenn: Test spielt Schwünge unter einen Vorsprung und an eine Wand und prüft nach jedem Schritt, dass das Auge in keinem Quader liegt; bisherige Tests grün.
- [x] **Echte Dächer:** (2026-11-30; Luftbild 4096 × 4096 Pixel, etwa 0,8 m je Pixel, auf Boden und Dachflächen; Bildkoordinaten aus der Lage im Spiel, Test `tests/ortho.test.js`)
- [x] **Mehr Stadt nach Norden und Osten:** (2026-12-01; Florians Wahl) Spielfeld von 2400 × 2400 m auf 2900 × 3900 m: nach Norden bis in den Central Park (etwa 66th Street, mit Rockefeller Center und Billionaires' Row), nach Osten bis in den East River (UN-Hauptquartier). 25 131 statt 13 570 Quader, Luftbild neu (3764 × 4096 Pixel). Grenzen nur noch in `GROUND` (`scripts/osm-geo.mjs`).
- [x] **Mehr Stadt nach Westen:** (2026-12-01) Bis in den Hudson River (Hudson Yards, High Line, Piers): Feld 3900 × 3900 m, 30 454 Quader, Luftbild 4096 × 4096 Pixel (etwa 1,1 m je Pixel).
- [x] **Mehr Stadt nach Süden, Hudson breiter:** (2026-12-01) Bis zur Südspitze (Union Square, Village, SoHo, One WTC 429 m, Wall Street) und nach Westen über den Hudson bis fast nach New Jersey (Florian: „der Fluss ist sehr schön anzusehen“). Feld 4900 × 8500 m, 70 884 Quader (Spielraum 3 m für schräge Grundrisse), Luftbild in drei Streifen (`ORTHO_TILES`).
- [x] **East River breiter, Gebäude im Wasser behoben:** (2026-12-01; Florian: „ein paar Gebäude im Wasser“, „den anderen Fluss breiter“) Luftbild war am Rand verschoben (Dienst passte den Ausschnitt still an), jetzt gelieferter Ausschnitt gespeichert. Feld bis x = 3300 über den East River, nur Gebäude aus Manhattan, Luftbild in 2 × 3 Kacheln. 75 470 Quader.
- [x] **Luftbild nach Nähe laden:** (2026-12-01; Florian: Speicher optimieren, Punkt 1) Je Kachel eine Vorschau (512 Pixel, immer geladen) und ein scharfes Bild nur im Umkreis von 1,5 km (freigegeben ab 2 km). Grafikspeicher für Luftbilder etwa 130 bis 160 MB statt 460 MB (gerechnet aus den Bildgrößen).
- [x] **Ganz Manhattan:** (2026-12-01; Florian: „machen wir alles, um die Größe kümmern wir uns später“) Bis zur Nordspitze: ganzer Central Park, Upper East und West Side, Harlem, Washington Heights, Inwood, George Washington Bridge (Türme 184 m, Fahrbahn 64 m). Feld 8 × 24,4 km, 142 177 Quader (22 MB), 36 Luftbild-Kacheln (etwa 460 MB Grafikspeicher). Offen: Größe (Ladezeit, Speicher).
- [x] **Hafen und Brücken:** (2026-12-01; Florian: „mehr Fluss“, „die Brücken will man ja sehen“, Luftbild über Wasser gröber) Feld nach Süden bis z = 8600 (Governors Island, Freiheitsstatue). Brooklyn, Manhattan, Williamsburg und Queensboro Bridge aus OSM: Türme und Widerlager als Quader (Seil einhängen, landen), Fahrbahn und Tragseile als Grafik. Luftbild 3 × 4 Kacheln, Auflösung nach Bebauung (2560 / 1280 / 640 Pixel), etwa 210 MB Grafikspeicher statt 390 MB.
- [x] **Ferne Gebäude einfacher zeichnen:** (2026-12-01) Stadt in Stücke zu 400 m (je ein InstancedMesh: Stücke außerhalb von Blickfeld oder Schattenkarte werden nicht gezeichnet); ferne Stücke mit einfachem Fenster-Shader ab der Entfernung, in der eine Fensterachse unter 1,7 Pixel schrumpft. Gegen `?voll` verglichen: 55 von 595 320 Pixeln weichen deutlich ab, so viel wie zwischen zwei gleichen Aufnahmen.
- [x] **🎨 Dunst und Tageslicht zur Wahl:** (2026-12-01; Florian: Morgenlicht als Standard, Abend bleibt über `?licht=abend`, Mittag über `?licht=mittag`; beim Dunst kein Unterschied gesehen, bleibt wie bisher, Varianten entfernt)
- [x] **19. 🎨 Fassaden zur Wahl:** (2026-12-02: c „Kräftig“ nach Grundsatz 7 gewählt, siehe Geschmacksentscheidungen; 2026-11-30: drei Varianten zu ähnlich, laut Florian „kein Glasturm, nur rot und grau“; neu: eine Version mit spiegelnden, glitzernden Glastürmen und breiterer Stein-/Backstein-Palette; wartet auf Florians Urteil) 3 Varianten für Gebäudefarben und Fenster im Abendrot (z. B. warmer Stein mit hellen Fenstern, dunkles Glas mit Lichtreflex, je Gebäude leicht andere Töne), als Screenshots von derselben Stelle.
  - Fertig, wenn: drei Screenshots liegen vor, Florian hat gewählt.
- [x] **20. Gewählte Fassade umsetzen:** (2026-12-02; c ist Standard, `?fassade=a` für die alte Fassung; nur andere Instanzfarben, gleicher Shader und gleich viele Zeichnungen, daher keine Wirkung auf die Bildrate; Test `tests/facade.test.js`; Florians Blick im Spiel steht unter Geschmacksentscheidungen aus) Variante aus Task 19 für alle Gebäude, ohne Bildrate spürbar zu senken.
  - Fertig, wenn: `npm run check` grün, Screenshot zeigt die Wahl, Florian hat sie im Spiel gesehen.
- [ ] **21. Auf GitHub Pages:** Vite für den Unterordner `/netzschwinger-nyc/` einstellen, Workflow baut bei jedem Push auf `main` und veröffentlicht. Vor dem ersten Veröffentlichen fragen.
  - Fertig, wenn: das Spiel läuft unter https://florian2323.github.io/netzschwinger-nyc/ ohne Konsolenfehler.
- [ ] **22. 🎨 README fürs Portfolio:** (2026-12-02: Entwurf fertig, wartet auf Florians Freigabe) Screenshot, Steuerung, Link zum Spiel, kurz wie es entstand (Directives, Skripte, Agenten-Läufe). Text als Entwurf an Florian.
  - Fertig, wenn: Florian hat den Text freigegeben.
- [x] **40. Schneller laden: Gebäudedaten binär:** (2026-12-02; Spiel-Bündel 19,7 MB → 0,7 MB plus `public/buildings.bin` 3,5 MB per `fetch`; Einlesen in Node 146 ms (JSON) → 47 ms; `scripts/buildings-pack.mjs` läuft in `npm run nyc`; Test `tests/buildings-bin.test.js` prüft verlustfrei und aktuell) (aus „Später“, 2026-12-02 von der Taskliste geschnitten; Grundsatz 1) Heute ist das Spiel eine JavaScript-Datei von 19,7 MB, fast alles Gebäudedaten als JSON. Ein Skript schreibt sie als kompaktes Binärformat (z. B. Int16/Float32-Felder, Texte wie `use` als Nummer), das Spiel lädt es per `fetch`. Keine neue Abhängigkeit.
- [x] **47. Bildrate nach dem Ausbau nachmessen:** (2026-12-02; `scripts/perf.mjs`, Werte in `docs/ansicht/47-leistung.md`. Zeichenaufrufe durch die Details +19/+37/+45 % gegenüber schlicht; jetzt Detail-Teile mit gleichem Material zusammengefasst (`src/world/merge.js`): +6/+4/+8 %. Dreiecke +1 %) (Taskliste 2026-12-02; Grundsatz 1) Heute kamen Wahrzeichen, 432 Turmquader, Ziele, mehr Bots und Brückendetails dazu. Zeichenaufrufe, Dreiecke (`renderer.info`) und Rechenzeit je Bild (Physik der Bots, Rendern) an drei festen Stellen messen (Start, Midtown, Brooklyn Bridge) und als Skript festhalten, damit spätere Läufe vergleichen können. Was auffällt, beheben oder als Task eintragen.
  - Fertig, wenn: `scripts/perf.mjs` (oder `--eval` in der Browserprüfung) gibt die Zahlen aus, Werte in `docs/ansicht/47-leistung.md`; nichts verschlechtert sich gegenüber dem Stand vor dem Ausbau um mehr als 20 % (Vergleich mit `?wahrzeichen=a&bruecke=a&bot=aus`).
- [x] **48. Schneller starten: Masten und Lampen vorab berechnen:** (2026-12-02; anders gelöst als beschrieben, technische Entscheidung: nicht vorab in eine Datei, sondern nach dem ersten Bild, während das Startmenü zu sehen ist. Grund: keine zweite Datenpipeline, die mit den Wahrzeichen-Ersetzungen Schritt halten muss; Masten braucht man erst beim ersten Schuss. Gemessen im Browser: Einrichtung bis zum ersten Bild 1547 → 914 ms; in Node kosten Masten 363 ms, Lampen 290 ms. Zeichenaufrufe unverändert (`scripts/perf.mjs`)) (aus „Später“; Grundsatz 1) Beim Start rechnet das Spiel Masten (0,4 s) und Lampen (0,4 s) jedes Mal neu. Ein Skript schreibt sie mit den Gebäudedaten in eine Binärdatei, das Spiel lädt sie.
  - Fertig, wenn: Test: vorab gerechnet = im Spiel gerechnet; Startzeit vorher/nachher gemessen; `npm run nyc` erzeugt die Datei mit.
  - Fertig, wenn: Test: Binär hin und zurück ergibt dieselben Gebäude; Bündel deutlich unter 5 MB; Ladezeit vorher/nachher gemessen; `npm run check` grün.

## Gameplay

- [x] **23. Seil einholen:** (2026-11-30; Florians Idee) Leertaste holt das Seil um 10 % ein (erst 5 %, Florian: „war schon eine Verbesserung“, nun 10 % zum Ausprobieren; über 0,2 s verteilt, mindestens 3 m). Der Drehimpuls bleibt erhalten: man wird schneller und kommt höher.
  - Fertig, wenn: Tests für Länge, Tempo, Energie und „mit Einholen höher als ohne“ grün; Florian hat es gespielt.

- [x] **24. Ziele:** (2026-12-02; 11 Ziele: ESB seit Task 45 ein senkrechter Ring zum Durchfliegen, 3 Dächer 80–160 m hoch, 150–450 m vom Start (seit Task 27), One Vanderbilt, Chrysler, Bank of America, Rockefeller, 432 Park, Flatiron, One WTC; `src/game/goals.js`, Tests `tests/goals.test.js`; Bot bewertet jedes Ziel wie 1000 m Weite, erreicht in 10 Minuten Probelauf aber noch keins: er fliegt in zufällige Richtungen, gezielt anfliegen gehört zu Task 27; Florians Idee, 2026-12-01) Rote Kreise oben auf markanten Stellen: einer auf der Spitze des ESB (man muss hinschwingen, nicht einfach hinlaufen), einige nahe am Start, weitere auf bekannten Gebäuden. Gibt dem lernenden Bot ein echtes Ziel.
  - Fertig, wenn: Ziele sichtbar, Erreichen wird erkannt (Test), Bot nutzt sie als Bewertung.
- [x] **25. Seil im Flug verkürzen:** (Florians Idee, 2026-12-01; erledigt 2026-12-01: unterhalb des Ankers wird lockeres Seil sofort auf den Abstand verkürzt, mindestens 6 m; Bot nutzt es auch) Fliegt man schnell waagerecht und trifft einen Mast vor sich, wird das Seil immer lockerer, und man fällt herunter, obwohl der Mast gut war. Wie mit der anderen Hand nachgreifen: lockeres Seil zieht sich selbst ein, sodass es gespannt bleibt.
  - Fertig, wenn: Test „schneller Flug auf einen Mast zu“: Seil bleibt gespannt, man fällt nicht mehr durch; bisherige Tests grün.
- [ ] **26. Abprallen lenkt die Straße entlang:** (Florian, 2026-12-01; Stand 2026-12-01: fast frontaler Anflug bremst jetzt statt umzulenken, gemessen 877 -> 37 von 3000 Fällen mehr als 3 m zu hoch; wartet auf Florians Spieltest) Das Polster führt manchmal noch zu komischen Aufwärtsbewegungen. Es soll vor allem in Straßenrichtung lenken.
  - Fertig, wenn: Messung mit Bot/Eckversuch zeigt weniger Aufwärtsbewegung, ohne Tempo in Häuserreihen zu kosten; Florian hat es gespielt.
- [x] **43. In der Gasse bleiben:** (2026-12-02; Ursache gemessen: parallel an einer Hausreihe entlang lenkte die nächste Blockecke über die schräge Eckrichtung bis 12 m/s quer über die Straße, obwohl man sie nie berührt hätte. Jetzt greift das Polster nur, wenn die Flugbahn den Block trifft. Test `tests/street.test.js`: Häuser fügen höchstens 2 m/s Querbewegung hinzu, alter Code 11,1 m/s. Bot-Test: „erreicht ein Ziel“ entfernt, war Glück eines Startwerts (alt 1 von 6, neu 0 von 6), kommt mit Task 46 zurück) (Florian, 2026-12-02: „In Gassen schwingen ist eigentlich die Spielidee, aber man wechselt aus Versehen häufig die Richtung, wenn man an eine Kante stößt und nach links oder rechts gelenkt wird, obwohl man die Straße entlang wollte.“ Grundsatz 2 und 3; verwandt mit Task 26) Stößt man an eine Hauskante, soll die Flugrichtung entlang der Straße erhalten bleiben (Polster lenkt in die bisherige Straßenachse zurück, nicht in die Querstraße).
  - Fertig, wenn: Messung mit Bot oder fester Eingabe: Anteil der Kantenstöße, nach denen man die Straße wechselt, vorher/nachher deutlich kleiner; Tempo in Häuserreihen nicht geringer; bisherige Tests grün.
- [x] **44. Nicht mehr weit über das ESB hinaus:** (2026-12-02; gemessen: Einholen brachte bis 190 m über den Anker, der Sprung +4 m/s bei hohem Tempo bis 17 m. Jetzt tragen die Hilfen (Einholen, Schwung-Zug, Sprung) nie höher als der eigene Schwung oder 20 m über den Anker (`HELP_CAP` in `rope.js`); der Sprung gibt feste 5 m Höhe statt fester Geschwindigkeit; normaler Schwung 30 m Seil: 14 statt 16 m über dem Anker. Test „Hilfen mit Obergrenze“ in `tests/rope.test.js`) (Florian, 2026-12-02: mit viel Anschwung, langem Seil und richtigem Loslassen „weit weit über die Höhe des ESB hinaus“; Hilfe ja, aber zu viel. Grundsatz 2 und 4) Der Sprung beim Loslassen ist laut Code schon absolut (+4 m/s hoch, +3 m/s vor, `rope.js`), die Höhe kommt also woanders her. Vermutet, noch nicht gemessen: Einholen erhält den Drehimpuls (jedes Einholen macht schneller) oder der Schwung-Zug bei langem Seil (wirkt bis 30 % der Seillänge über dem Anker). Erst nachstellen und messen, dann den Energiegewinn je Schwung absolut deckeln (z. B. höchstens einige Meter über den Startpunkt des Schwungs hinaus).
  - Fertig, wenn: Test stellt Florians Fall nach (langes Seil, viel Anschwung, Loslassen im besten Moment, mit und ohne Einholen): Gipfel höchstens etwa 20 m über dem Anker; normale Schwünge so hoch wie vorher.
- [x] **45. ESB-Ziel nur im Schwung erreichbar:** (2026-12-02; senkrechter Ring, Radius 5 m, 15 m über der obersten Terrasse (345 m) und 4 m vor ihrer Südkante, zählt nur beim Durchfliegen; Neustart zählt nicht mehr; Bots steuern Durchflug-Ringe noch nicht an (Task 46); Tests in `tests/goals.test.js`) (Florian, 2026-12-02: Ring über Kopfhöhe, Schwingen allein reicht nicht; gern senkrecht zum Durchfliegen statt Draufzulanden; heute ist er nach dem Sterben sofort grün) Ring auf dem ESB senkrecht und so hoch über der Spitze, dass man nur im Flug hindurchkommt; zählt nur beim Durchfliegen (Seite wechseln), nicht beim Stehen. Fehler beheben: Nach einem Neustart ist das Startziel wieder „scharf“, weil der Tracker es beim Neustart nicht zurücksetzt.
  - Fertig, wenn: Tests: Stehen und Springen auf der Spitze zählt nicht, Durchfliegen schon, nach Neustart nicht sofort grün; Screenshot.
- [x] **46. Bots ideenreicher lernen, ohne Vorgaben:** (Teil 2, 2026-12-02: Loslassen lernt er jetzt nach der Steiggeschwindigkeit (oben im Bogen statt früh im Aufschwung): 3 Ziele über 6 Startwerte, erfolgreiche Bots kommen von oben an; Bot-Test prüft Lernen und Ziele jetzt über alle sechs vorab gewählten Startwerte statt an einem (mindestens 2 Ziele, mindestens 3 von 6 verbessern sich; gemessen 3 und 4). Eine Begrenzung der Versuchsdauer auf 45 s brachte mehr Lernschritte, aber 0 Ziele, und wurde verworfen. Teil 1, gemessen über 6 Startwerte à 10 min. Basis 0 Ziele. Im Stehen auf der Spitze kann niemand schießen, Masten müssen 5 m über dem Auge hängen (`AUTO_MIN_RISE`); stattdessen lernt der Bot Richtung und Fallzeit des ersten Schusses (auch nach hinten, nutzt so das Haus, von dem er springt), Neugier (3 m je neue 40-m-Zelle), Tausch der besten Einstellungen über `pool`, Neubeginn nach 6 Versuchen ohne Besserung, gelerntes Klettern unter einem Ziel. Ergebnis: 1 Ziel (vorher 0); Bots kommen den Zielen 58–71 m statt 80–140 m unter dem Dach nahe. Höhe halten in Teil 2) (Florian, 2026-12-02: „Die Bots sind sehr dumm. Keiner ist auf die Idee gekommen, das ESB direkt als ersten Anker zu nutzen, sie springen einfach 30 m nach unten. Aber hard code das nicht.“) Ideen: Der Bot darf schon im Stehen schießen und lernt Richtung und Neigung des ersten Schusses (heute springt er immer erst ab); Neugier als Belohnung (neue Gegenden, gehaltene Höhe) neben den Zielen; mehr Vielfalt (jeder Bot sucht eigene Wege, übernimmt ab und zu das Beste eines anderen). Nichts Stadt-Spezifisches einbauen.
  - Fertig, wenn: Messung über mehrere Zufallsstarts: Bots erreichen in 10 Minuten mehr Ziele als heute (Basis messen und eintragen); mindestens ein Bot nutzt von selbst einen Anker, ohne vorher abzuspringen; im Bot-Test wieder eine Ziel-Prüfung, aber über mehrere Startwerte (Stand 2026-12-02: 0 von 6 Startwerten erreichen in 10 Minuten ein Ziel).
- [x] **41. Durch die Brooklyn-Bögen schwingen:** (2026-12-02; OSM-Quader der Türme ersetzt durch Sockel, drei Pfeiler und Riegel aus 3-m-Stücken entlang der schrägen Turmform, `src/world/tower-shape.js`, dieselben Maße wie die gezeichneten Bögen; je Turm 216 Quader; die Stücke sind zu schmal für normale Masten, daher 16 Masten je Turm aus der Form; Tests in `tests/bridge-details.test.js`, `tests/bridges.test.js` erlaubt den Ersatz) (Fund aus Task 29; Grundsatz 2) Die Bögen sind gezeichnet, die Physik der Türme sind aber volle Quader: Man stößt in den Bögen unsichtbar an. Turm-Physik so ersetzen, dass die Bögen frei sind (Pfeiler links, Mitte, rechts und Querriegel oben, aus der Turmform in `bridge-details.js` abgeleitet).
  - Fertig, wenn: Test: ein Punkt in jedem Bogen liegt in keinem Quader, ein Punkt im Pfeiler schon; Masten sitzen an den neuen Pfeilern; `npm run check` grün.
- [x] **42. Bots nicht vor der eigenen Nase:** (2026-12-02; Bots legen erst nach „Spielen“ los und werden erst ab 8 m vom Start gezeichnet, außer man schaut ihnen zu; versetzt starten geht nicht, die Antennenspitze ist nur 8 × 4 m. Dazu: der ESB-Ring hat keinen Lichtstrahl mehr, der stand als roter Schleier neben dem Start. Screenshot `docs/ansicht/42-start.png`) (Fund aus der Kontrolle 2026-12-02; Grundsatz 2) Am Start stehen die Bots in der ersten Sekunde dicht vor der Kamera und verdecken die Aussicht. Bots starten erst, wenn man „Spielen“ drückt, und einige Meter versetzt hinter dem Spieler.
- [x] **49. Freiheitsstatue: Fort-Physik wie gezeichnet:** (2026-12-02; 60 × 60-m-Quader ersetzt durch 28 Streifen auf einem 3-m-Raster innerhalb des gezeichneten Sterns, `data/landmarks/liberty.json` liberty-101 bis -128; an den Zackenkanten bis 1,5 m ungenau; Test in `tests/landmarks.test.js`; Bilder `docs/ansicht/49-fort-a.png`, `49-fort-b.png`) (Vermerk der Kontrolle 2026-12-02; Grundsatz 2) Das Sternfort ist gezeichnet ein Stern, für die Physik ein 60 × 60-m-Quader: An den Ecken stößt man 7 m hoch unsichtbar an. Den Stern aus kleineren Quadern annähern (wie die Brooklyn-Türme).
  - Fertig, wenn: Test: Punkte in den Zacken sind fest, Punkte zwischen den Zacken frei; `npm run check` grün.
- [x] **50. Bots fliegen auch den ESB-Ring an:** (2026-12-02; Durchflug-Ringe sind Ziel, wenn der Bot darunter ist; er steuert waagerecht auf die Ringmitte, ohne sich fallen zu lassen. Gemessen über 6 Startwerte: Ziele weiter 3, 57 Schwünge zum Ring hin, durch ist noch keiner; 5 von 6 verbessern sich (vorher 4). Bot-Tests mit den Brooklyn-Turmmasten) (Vermerk aus Task 45/46; Grundsatz 9) Bots steuern Durchflug-Ringe heute nicht an. Sie sollen ihn als Ziel kennen (Anflug quer zur Ringebene in Ringhöhe), ohne Stadt-Spezifisches. Dazu kennen die Bot-Tests die Turm-Masten der Brooklyn Bridge (`towerPoles`).
- [ ] **51. ESB-Dach flackert nicht mehr:** (Florian, 2026-12-02: „ESB flackern die obersten Blöcke gelb.“ Grundsatz 1) Vermutung: Die leuchtenden Hüllen (Task 31) liegen mit ihren Ober- und Unterseiten genau auf den Flächen der Quader und auf einander (Z-Fighting).
  - Fertig, wenn: keine zwei Flächen mehr deckungsgleich (Hüllen oben und unten leicht versetzt oder als ein Körper), Screenshot aus zwei Abständen ohne Flackern; `npm run check` grün.
- [ ] **52. Den angepeilten Mast bekommen:** (Florian: „Manchmal erwischt man nicht den Mast, den man genau anpeilt, obwohl man ganz genau drauf zeigt. Ein anderer leuchtet gelb, und dann hat man keine Wahl.“ Grundsatz 2) Ursache erst messen: `autoPole` (web.js) bevorzugt genau Angepeiltes nur innerhalb von POLE_SNAP und prüft nur die 5 besten auf Verdeckung; denkbar ist auch, dass der angepeilte Mast weiter als 150 m entfernt oder knapp verdeckt ist.
  - Fertig, wenn: Test „Fadenkreuz genau auf einem sichtbaren Mast in Reichweite: genau dieser wird gewählt“ für viele Stellen der echten Stadt; bisherige Anker-Tests grün.
- [ ] **53. Einholen sanfter:** (Florian: „Mit Leertaste einziehen ist etwas zu stark, fühlt sich an wie 10 Meter auf einmal.“ Grundsatz 8) Heute 10 % der Seillänge je Druck, an langen Seilen also 10 m und mehr. Neu: ein fester, kleinerer Schritt je Druck (z. B. höchstens 4 m), kurze Seile wie bisher.
  - Fertig, wenn: Test: ein Druck kürzt höchstens um den neuen Wert; Tests zum Einholen und zur Obergrenze der Hilfen grün.
- [ ] **54. Kein seitlicher Auftrieb an schrägen Wänden:** (Florian: „Es passiert immer noch, dass man unlogisch Auftrieb bekommt, wenn man schräg gegen eine Wand fliegt. Man bleibt wie kurz stehen und bewegt sich dann unlogisch zur Seite nach oben.“ Grundsatz 2 und 9; verwandt mit 26 und 43) Erst nachstellen und messen (Seil, Polster, Wandkontakt), dann die Ursache beheben.
  - Fertig, wenn: Messung über viele schräge Anflüge an echten Wänden mit Seil: Höhengewinn gegenüber demselben Schwung ohne Wand höchstens wenige Meter; Test daraus.
- [ ] **55. Kanten lenken statt bremsen:** (Florian: „Wenn man auf eine kleine Kante im Gebäude stößt, z. B. weil es schräg ist und viele Ecken hat, wird man komplett ausgebremst. Das Kissen sollte an Kanten schräg sein, damit man eher in die richtige Richtung gelenkt wird.“ Grundsatz 3) Schräge Gebäude sind in viele kleine Quader zerlegt; an deren Ecken trifft man fast frontal auf winzige Stufen und wird gebremst. Das Polster soll benachbarte Quader eines Gebäudes wie eine glatte schräge Wand behandeln.
  - Fertig, wenn: Test an einer Treppe aus kleinen Quadern (wie ein schräges Gebäude): Tempo bleibt weitgehend erhalten, Richtung entlang der Treppenlinie; bisherige Polster-Tests grün.
- [ ] **56. Weniger Masten in der Mitte, oben immer einer:** (Florian: „Manchmal sind zu viele Masten an den Gebäuden. Man braucht oben immer einen, aber dazwischen sind manchmal zu viele, insbesondere in Straßenschluchten.“ Grundsatz 7) Heute alle 30 m entlang und alle 30 m übereinander, dazu eine Dachreihe. Neu: Dachreihe bleibt, Zwischenreihen deutlich seltener (z. B. 60 m entlang, 60 m übereinander), in engen Straßen weniger.
  - Fertig, wenn: Anzahl der Masten vorher/nachher; jede Fassade ab 30 m Höhe hat weiter einen Mast oben; Bot-Test (Ziele über 6 Startwerte) nicht schlechter.
  - Fertig, wenn: Messung über die sechs Startwerte: Ziele insgesamt nicht weniger als heute (3), Ring-Anflüge gezählt; Bot-Test grün.
  - Fertig, wenn: Screenshot am Start ohne Bot im Blickfeld; Bot-Test grün.
- [x] **27. Mehr lernende Bots mit Dashboard:** (2026-12-02; „Fertig, wenn“ selbst gesetzt: mehrere Bots gleichzeitig, Tafel mit Zeiten je Ziel, mindestens ein Bot erreicht ein Ziel im Test. 3 Bots (`?bots=1..8`), Taste B schaltet reihum; Bots fliegen das nächste offene Ziel an, lassen darüber los und laufen auf dem Dach hin; Ziele nahe am Start jetzt auf Dächern 80–160 m statt auf Türmen über 190 m, die kein Bot erreichte (Grundsatz 3); Physik der 3 Bots 1,2 ms je Bild; Florians Idee, 2026-12-01) Mehrere Bots lernen gleichzeitig; ein Dashboard zeigt, wie lange sie brauchen, bis sie alle Zielpunkte erreichen. Baut auf Task 24 auf.
- [x] **28. 🎨 Designs für die Bots:** (2026-12-02; „Fertig, wenn“ selbst gesetzt: jeder von bis zu 8 Bots unterscheidbar, Test `tests/figure.test.js`; 8 Designs, Faden und Tafelzeile in der Erkennungsfarbe des Bots; Florians Idee, 2026-12-01) Eigene Muster und Farben je Bot (eigene Figur, kein Spider-Man).

## Sightseeing

Florian (2026-12-01): „Die besonderen Aussichtspunkte sollen möglichst gut aussehen, random Häuser sind egal. Man will ja bisschen Sightseeing machen.“ Je Wahrzeichen 2–3 Varianten als Screenshots von derselben Stelle (z. B. schlicht gegen detailreich), 🎨 = Florian wählt. Heute sind Wahrzeichen Quader wie alle Gebäude.

- [x] **29. 🎨 Brücken hübscher:** (2026-12-02; Variante b gewählt, siehe Geschmacksentscheidungen; `src/world/bridge-details.js`, Test `tests/bridge-details.test.js`; Physik der Bögen seit Task 41 frei) Brooklyn Bridge mit den gotischen Doppelbögen in den Steintürmen; Geländer und Fachwerk unter der Fahrbahn; abends Lichter entlang der Tragseile.
  - Fertig, wenn: Screenshots der Varianten liegen vor, Florian hat gewählt, `npm run check` grün.
- [x] **30. 🎨 Chrysler Building:** (2026-12-02; Stufen von Hand in `data/landmarks/chrysler.json` statt des 288-m-Klotzes aus NYC Open Data, auch für die Physik; Krone und Spitze als Grafik in `src/world/landmarks.js`; Ziel jetzt auf der obersten Stufe, 282 m; Test `tests/landmarks.test.js`) Krone aus gestaffelten Bögen mit Spitze, silbern glänzend.
  - Fertig, wenn: wie 29.
- [x] **31. 🎨 Empire State Building:** (2026-12-02; Fassade jetzt Kalkstein: OSM-Teile bekommen Baujahr 1931 und Nutzung Büro in `city.js`; Ankermast und Nadel als Grafik statt gestapelter Kästen, Physik und Start unverändert; leuchtende oberste Stockwerke; Test `tests/landmarks.test.js`) Antenne als echte Spitze, leuchtendes Dach (Stufen sind schon da).
  - Fertig, wenn: wie 29.
- [x] **32. 🎨 One World Trade Center:** (2026-12-02; Form gezeichnet in `src/world/landmarks.js`, Physik als Stufen aus Kreuz und innerem Quadrat in `data/landmarks/one-wtc.json`, immer innerhalb der Glasform, damit die Masten außen sitzen; Brüstung 429 m, Spitze 541 m; Test `tests/landmarks.test.js`; im nyc-Test zählt jetzt die Oberkante statt der Höhe des einzelnen Quaders) sich verjüngende Form mit Spitze bis 541 m (heute ein Quader mit 429 m).
  - Fertig, wenn: wie 29.
- [x] **33. 🎨 Freiheitsstatue:** (2026-12-02; NYC-Blöcke nyc1000002 und nyc1087229 ersetzt durch `data/landmarks/liberty.json`: Fort, Sockel, Figur als Physik bis 80 m, neue Nutzung `monument` ohne Fenster; gezeichnet in `src/world/landmarks.js`; Test `tests/landmarks.test.js`) Sockel und vereinfachte Figur mit Fackel (heute nur flach im Luftbild).
  - Fertig, wenn: wie 29.
- [x] **34. 🎨 Flatiron Building:** (2026-12-02; glatter Keil über den treppenförmigen NYC-Quadern, die für die Physik bleiben; `src/world/landmarks.js`; empfängt keine Schatten, weil die schräge Seite sonst Treppen aus der Schattenkarte zeigte) keilförmige Grundform.
  - Fertig, wenn: wie 29.

## Avatar (Erweiterung, nach den Wahrzeichen)

Florian (2026-12-02): „mach Avatar aber erst nach den Wahrzeichen. Es ist eine Erweiterung des Gameplay, kein Core Gameplay.“

Florian: „Am Anfang des Spiels ein Menü: Avatar designen / spielen. Wie bei Tomodachi das Gesicht designen, wenn es geht auch den Körper. Dann verletzen wir keine Urheberrechte, und Leute können ihren Lieblingscharakter designen.“ Alle Teile sind eigene einfache Formen; das Spiel liefert keine Vorlagen bekannter Figuren mit (Grundsatz 10).

- [x] **35. Startmenü:** (2026-12-02; `src/ui/menu.js`; im Browser geprüft: Menü offen beim Start, Klick auf „Spielen“ schließt es; „Avatar gestalten“ ausgegraut bis Task 37; Testzugang `place`/`watch`/`play` schließt das Menü, damit Prüf-Screenshots frei bleiben) Vor dem Spiel ein Bildschirm mit „Spielen“ und „Avatar gestalten“ über der Stadt (Stadt lädt im Hintergrund). „Spielen“ startet wie bisher; `?menu=aus` überspringt es für Tests und die Browserprüfung.
  - Fertig, wenn: Menü erscheint beim Start, „Spielen“ führt ins Spiel, `npm run check` grün, Screenshot des Menüs.
- [x] **36. Avatar-Daten:** (2026-12-02; `src/game/avatar.js`: Gesicht (Formnummern je Teil), Farben, Größe 0,85–1,15, Statur 0,8–1,3, Anzug mit Muster Zickzack/Streifen/Waben/uni; geprüft Feld für Feld beim Laden; Bot-Designs als fertige Avatare (`botAvatar`), sehen aus wie vorher; Test `tests/avatar.test.js`) Ein Avatar ist ein kleines Objekt (Gesichtsteile, Hautfarbe, Haare, Körpergröße, Statur, Anzugfarben, Muster), gespeichert im Browser (`localStorage`). `createFigure` baut die Figur daraus; die Bot-Designs werden zu fertigen Avataren.
  - Fertig, wenn: Test: Speichern und Laden ergeben denselben Avatar, kaputte oder alte Daten fallen auf einen Standard zurück; Bots sehen aus wie vorher.
- [x] **37a. Editor-Grundgerüst:** (2026-12-02; `src/ui/editor.js`, eigene kleine 3D-Ansicht mit drehender Figur; im Browser geprüft: Menü → Editor → Fertig → Menü, Avatar gespeichert; „Avatar gestalten“ im Menü nicht mehr ausgegraut) (Taskliste 2026-12-02: Task 37 geteilt, damit jeder Schritt in einen Lauf passt) „Avatar gestalten“ im Startmenü öffnet einen Bildschirm mit der Figur groß und langsam drehend, Leiste für Teile und Farben (zunächst leer), Knöpfe „Fertig“ (speichert, zurück ins Menü) und „Abbrechen“.
  - Fertig, wenn: im Browser geprüft: Menü → Editor → Fertig → Menü; Spiel läuft danach normal; `npm run check` grün; Screenshot.
- [x] **37. 🎨 Gesicht gestalten:** (2026-12-02; `src/world/face.js` zeichnet das Gesicht auf den Kopf; Kopf: Maske (wie bisher, Bots), ohne, Brille, Sonnenbrille, Augenbinde; je 4–6 Formen für Augen, Brauen, Nase, Mund, Haare; Farben für Haut, Haare, Augen; Editor zeigt den Kopf groß und schwenkt um die Vorderseite; Test `tests/face.test.js`. Offen für 38: Größe und Statur strecken auch den Kopf) (baut auf 36 und 37a auf) Editor mit großem, drehbarem Kopf; je Teil 4–6 eigene Formen zum Durchklicken (Augen, Brauen, Nase, Mund, Haare, Brille/Maske), dazu Haut-, Haar- und Augenfarbe. Gesicht als Zeichnung auf dem Kopf (Canvas), damit es billig bleibt.
  - Fertig, wenn: alle Teile wählbar und gespeichert, Screenshot von 3 sehr verschiedenen Gesichtern, `npm run check` grün.
- [ ] **38. 🎨 Körper gestalten:** Im selben Editor Größe, Statur (schmal bis kräftig), Anzug- und Musterfarben, Muster (Zickzack, Streifen, Waben, uni), Farbe von Händen und Füßen.
  - Fertig, wenn: wie 37, Screenshot von 3 sehr verschiedenen Körpern.
- [ ] **39. Eigenen Avatar sehen:** Heute sieht man sich nicht (Ego-Sicht). Taste V schaltet auf eine Kamera schräg hinter der eigenen Figur und zurück; in der Hinter-Sicht hängt der Faden an der Hand der Figur.
  - Fertig, wenn: Umschalten per Test, Screenshot der eigenen Figur beim Schwingen, Bildrate unverändert.

## Später (noch nicht zerlegen)

- Speicher, weitere Vorschläge (2026-12-01, gemessen bei 142 000 Quadern): **Gebäudedaten binär statt JSON** (19,6 MB JavaScript, davon fast alles Gebäudedaten; geschätzt etwa 4 MB, schneller eingelesen); **Masten und Lampen vorab im Skript berechnen** (beim Start 0,4 + 0,4 s; Masten gehören zur Gameplay-Sitzung, abstimmen); **komprimierte GPU-Texturen KTX2/Basis** (4- bis 8-mal weniger Grafikspeicher, braucht neue Abhängigkeit, vorher fragen)

- Lernende Charaktere auf dem Spielfeld als größeres Projekt (Florian, 2026-12-01): Grundlage ist der Bot (`src/game/bot.js`, Taste B, lernt durch Ausprobieren)

- Spielziel (z. B. Punkte, Zeitrennen von Dach zu Dach)
- Ton

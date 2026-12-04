# Directive: Code

Gilt, wenn: `src/` oder `tests/` geändert wird.

## Konventionen
- Einheiten: Meter und Sekunden. Ursprung (0, 0, 0) ist der Fuß des Empire State Building, y zeigt nach oben.
- Gebäude (`data/osm/<kachel>.json` fürs Spiel, `tests/fixtures/simple-city.json` als einfache Teststadt): `x`, `z` sind die Mitte der Grundfläche; `base` (optional, Standard 0) ist die Höhe, auf der der Quader beginnt; `height` seine eigene Höhe; `source` sagt, woher die Maße stammen (`estimate` = geschätzt, `osm` = OpenStreetMap, `nyc` = NYC Open Data). Optional für die Fassaden: `year` (Baujahr), `use` (`office`, `residential`, `hotel`, `retail`, `other`, `bridge` = Brueckenstuetze ohne Fenster, `monument` = Denkmal ohne Fenster), `floors` (Stockwerke). Teile eines gestapelten Gebäudes heißen `<gebäude>-<n>` (z. B. `esb-1` bis `esb-4`, `osm34633854-12`), Einzelgebäude enden nicht auf `-<zahl>` (z. B. `m01`, `osm265260794`). Überlappung bis 1 m ist erlaubt (gemeinsame Wände). Prüfen: `node scripts/check-buildings.mjs [datei ...]`. Das Spiel lädt die NYC-Gebäude aus `public/buildings.bin` (Binärformat, `src/world/buildings-bin.js`); Quelle bleibt `data/nyc/buildings.json`, nach jeder Änderung daran `node scripts/buildings-pack.mjs`. Wahrzeichen von Hand in `data/landmarks/`, sie ersetzen ihre NYC-Blöcke (`REPLACED` in `city.js`).
- Bezeichner, Dateinamen und JSON-Schlüssel englisch und ASCII; Texte für Menschen deutsch.
- ES-Module, eine Datei hat eine Aufgabe. Keine Abstraktionen auf Vorrat.
- Physik (`src/physics/`) als reine Funktionen: bekommt Zustand und Zeitschritt, gibt den neuen Zustand zurück, kennt die Szene nicht. So bleibt sie testbar.
- Die Figur ist eine eigene („Netzschwinger“), keine geschützte Figur und kein fremdes Logo.
- Bestehenden Stil beibehalten. Jede geänderte Zeile muss auf den Task zurückführbar sein.

## Stolperfallen
- OSM-Koordinaten (Breite/Länge) erst in Meter um den Ursprung umrechnen.
- Pointer Lock funktioniert erst nach einem Klick in die Seite.

## Learnings
- Vitest mit Standard-Pool (forks/threads) liess ab 2026-12-01 jede Testdatei mit „Cannot read properties of undefined (reading 'config')“ scheitern, ohne Aenderung an Paketen, Node oder Code; Cache und Sandbox waren es nicht. Behoben mit `--pool=vmThreads` in `package.json`. Ursache unbekannt; taucht es mit anderem Pool wieder auf, dort weitersuchen.
- Strahl gegen alle ~13 500 Gebaeude (`src/player/web.js`) kostete 38 ms: Hilfsobjekte je Quader. Ohne Zuteilungen und mit Vorfilter auf das Rechteck um die Strecke 0,5 ms. Schleifen ueber die ganze Stadt, die oft laufen, ohne Objekte je Durchlauf schreiben und vorher grob aussortieren (2026-12-01).
- Seltene Spielgefuehl-Fehler („manchmal fuehlt es sich an wie auf dem Mond“) nicht raten, sondern messen: einen Bot mit festem Zufallsstartwert viele Schwuenge durch die echte Stadt fliegen lassen und eine Kennzahl auswerten (hier: Hoehengewinn ueber das Erlaubte). Vorher/nachher vergleichen, daraus einen festen Test machen (2026-12-01).
- Bei Kombinationen aus Seil und Wand nicht nur Energie pruefen: Ein Umlenken, das das Tempo erhaelt (frueher das Polster), erzeugt keine Energie, lenkt aber Seitwaertsschwung zusammen mit dem Seil steil nach oben. Gegenprobe: derselbe Schwung mit und ohne Haus. Ein Seil, das sich an Kanten verhakt, erzeugte dagegen Energie (der Drehpunkt springt) und wurde verworfen (2026-12-01).
- Bot erreicht ein Ziel nicht: Anflug Schritt für Schritt protokollieren (Abstand, Höhe, Seil) statt Parameter zu raten. Hier lag es an der Höhe: Ein Bot verliert beim Schwingen schnell an Höhe und kommt nicht auf Türme über 190 m zurück; Ziele müssen vom Start aus abwärts erreichbar sein (2026-12-02).
- Python-Heredocs über das Bash-Werkzeug: `\n` in einem Python-String kam als echter Zeilenumbruch in der JS-Datei an (Build-Fehler „Unterminated string“). JS mit Escapes per Edit-Werkzeug schreiben (2026-12-02).
- `element.hidden = true` versteckt nichts, wenn das Element ein `display` im Inline-Stil hat (Startmenü blieb nach „Spielen“ stehen, Task 35). Sichtbarkeit über `style.display` setzen und im Browser mit `getComputedStyle(...).display` prüfen, nicht über das Attribut (2026-12-02).
- Schräge Flächen fast parallel zur Sonne zeigen Treppen aus der Schattenkarte (deren Raster ist achsparallel). Bei schrägen Wahrzeichen (Flatiron) `receiveShadow` aus; die übrige Stadt liegt auf dem Raster und ist nicht betroffen (2026-12-02).
- Gegenprobe gegen alten Code: nur die geänderte Quelldatei mit `git stash push <datei>` beiseitelegen, Test laufen lassen, `git stash pop`. Nie `git checkout <datei>` auf Dateien mit nicht committeten Änderungen (würde neue Tests verwerfen; 2026-12-02 vom Schutz blockiert). Geht es nicht sauber, die Messung vor der Änderung als Gegenprobe nennen.
- Entscheidungen, die vom eigenen Ergebnis abhängen, nicht in jedem Physikschritt neu treffen: Das Polster las den Anflugwinkel aus der Geschwindigkeit, die es selbst gerade umgelenkt hatte, und schaukelte frontal zu seitwärts auf. Solche Größen beim Eintritt festhalten (2026-12-02, Task 54). Für Spielgefühl-Fehler Energie messen (Höhe + v²/2g), nicht nur Höhe: Pendeln allein hebt einen schon wieder hoch.
- Tests über die ganze Stadt (140 000 Gebäude) brauchen allein 2–4 s und reißen unter Last die Vitest-Grenze von 5 s (`TestTimeoutError` an der Zeile `it(`). Solchen Tests eine eigene Grenze geben (`it(..., 30000)`), nicht die Prüfung kürzen (2026-12-02).
- Dateien immer über `import.meta.env.BASE_URL` laden, nie über `/datei`: Das Spiel liegt auf GitHub Pages unter `/netzschwinger-nyc/` (`vite.config.js`, gilt auch für die Vorschau der Browserprüfung; 2026-12-02).
- Browserprüfung ohne Grafikkarte: Ein Bild kann länger als 300 ms dauern. „Es bewegt sich nichts“ beweist nach `setTimeout` allein nichts; in `--eval` auf einige `requestAnimationFrame` warten (Promises werden abgewartet) und eine Gegenprobe machen, bei der sich etwas bewegen muss. Maussperre lässt sich nachstellen: `document.pointerLockElement` überschreiben und `pointerlockchange` auslösen (2026-12-04, Task 57).

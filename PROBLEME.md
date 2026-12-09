# Probleme

Hier trägt ein Lauf ein, was er nicht lösen darf oder kann. Format und Ablauf: `directives/problem-lauf.md`.

## 2026-11-30 – Task 16, OSM-Kacheln: Gebäudeprüfung rot

- **Art:** Regel (Rand), Daten (Überschneidungen)
- **Status:** erledigt
- **Was nicht passt:** 15 Kacheln geladen und umgerechnet, 9 davon bestehen `check-buildings` nicht.
- **Gefunden:**
  - 53 Gebäude ragen über den Boden (±625 m) hinaus: Ein Gebäude gehört zur Kachel seiner Mitte; in den äußeren Kacheln reicht es dann über den Rand. Fehler in der Regel, nicht in den Daten.
  - 2 Überschneidungen über 1 m in Kachel 1_0 (`osm265260926`/`osm265260956-4`, `osm265274858-7`/`osm265274863`).
- **Stand:** Rohdaten der 15 Kacheln liegen lokal in `data/osm/raw/` (nicht committet); das Laden der übrigen läuft weiter, `npm run osm` holt Fehlendes nach.
- **Entscheidung:** Boden ±700 m (technisch, 0c3d250). Überschneidungen kamen von der 95-%-Abkürzung der Umrechnung (ganzes Rechteck ragt bei schrägen Gebäuden in den Nachbarn); Quelle gewechselt auf NYC Open Data, dort immer aufs 1-m-Raster, echte Überlagerungen der Quelldaten: höheres Gebäude gewinnt. Regeln in `scripts/nyc-convert.mjs`, Learning in `directives/osm-kachel.md`.

## 2026-12-05 – Task 86, Kriterium „weniger Herumreißen“

- **Art:** Regel
- **Status:** erledigt
- **Was nicht passt:** Ohne Extraschub soll das Testflug-Paket bei Wandtreffern weniger „Herumreißen“ zählen.
- **Gefunden:** Mit `?wand=b` unverändert 21 von 27 (`tests/swing-probe.test.js`): Wer an der Wand weiterrutscht, fliegt parallel zu ihr, die Richtung dreht um den Anflugwinkel.
- **Varianten:** gewählt: „Tempo danach“ messen (45°: 100 % → 71 %), weil es genau den Extraschub zeigt. Nicht gewählt: Task blockieren.
- **Entscheidung:** technisch im Lauf entschieden (2026-12-05).


## 2026-12-05 – Task 87, Kriterium „weniger Herumreißen an Ecken“

- **Art:** Regel
- **Status:** erledigt
- **Was nicht passt:** Das Testflug-Paket soll an Ecken weniger „Herumreißen“ zählen.
- **Gefunden:** An der Blockecke zählt schon der Standard 0 von 39 (`docs/ansicht/85-testflug.md`), weniger geht nicht.
- **Varianten:** gewählt: bei 0 bleiben, zusätzlich Richtungsänderung höchstens 2° testen (`tests/corner.test.js`). Nicht gewählt: Task blockieren.
- **Entscheidung:** technisch im Lauf entschieden (2026-12-05).

## 2026-12-06 – Task 102, Bots schaffen die Nordspitze nicht

- **Art:** Geschmack (Ziel: wie viel Aufwand ist das wert?)
- **Status:** offen
- **Was nicht passt:** Die Bots erreichen die Nordspitze in der Rechenzeit eines Tests nicht.
- **Gefunden:** Ursache der Stillstände belegt, vier Änderungen am Bot gemessen, keine kommt an; beste Variante nach 35 Minuten noch rund 7,6 km von 15 km entfernt (`docs/ansicht/102-bot-nordspitze.md`). `npm run check` dauert schon über 20 Minuten (Learning in `directives/code.md`); ein Nord-Flug der Bots käme nach diesen Werten mit weit über einer Stunde dazu (geschätzt).
- **Varianten:** (1) Ausnahme behalten: Nord fliegt weiter die aufgezeichnete Eingabefolge (Vorschlag; kostet nichts, nach Physikänderungen aber stundenlange Neusuche). (2) Bots außerhalb von `npm run check` stundenlang lernen lassen (offen, ob sie je ankommen). (3) Bot grundlegend klüger machen, z. B. Einstellungen je Schwung statt je Abschnitt (mehrere Läufe, Erfolg offen).
- **Nachtrag 2026-12-07 (Task 128):** An der Südspitze hilft Variante A (mehrere Stände zurückgehen) deutlich: 12 statt 7 von 12 Startwerten kommen an (`docs/ansicht/128-suedspitze-zurueck.md`). Für die Nordspitze ändert das nichts am Befund oben.
- **Entscheidung:** offen

## 2026-12-07 – Task 93, neue Steuerung als Standard: Bot-Tests rot

- **Art:** Geschmack (Spielgefühl) und Daten
- **Status:** offen
- **Was nicht passt:** Ohne Ausrichten auf die Flugbahn (wie verlangt) werden Bot-Tests rot, die laut Task grün bleiben müssen.
- **Gefunden:** (Stand auf dem lokalen Zweig `task-93`; `npm run check` dort grün, 435 Tests)
  - `npm run check:bots`: 4 von 12 Tests in `tests/bot.test.js` rot. Strecken- und Inselflüge nicht zu Ende gelaufen (nach rund 50 Minuten abgebrochen).
  - Gegenprobe mit zwei Tests (`-t "zweite Ziel|erste Ziel in weniger"`): Ausrichten an und Seil um Kanten an: beide grün. Beides aus: „zweite Ziel“ rot. Es liegt also am fehlenden Ausrichten, nicht nötig dafür ist das Seil um Kanten. Die Bots drücken nie A/D und können nicht gegenlenken.
  - Testflug-Paket „Kreuzung“ (nur W, Faden automatisch): vorher 0 von 10 Flügen mit Festhängen, ohne Ausrichten 10 von 10 (`docs/ansicht/85-testflug.md` auf `task-93`).
- **Varianten:**
  - A: Wie entschieden ohne Ausrichten; die Bots lernen zuerst gegenzulenken (neuer Task, Bot-Umbau, hängt an #10). + Florians Wunsch bleibt. − dauert, Ausgang offen.
  - B: Nur das Seil um Hauskanten (`?seil=b`) wird Standard, Ausrichten bleibt vorerst. + sofort machbar, „Passt so“ ist umgesetzt. − A/D biegt weiter ab.
  - C: Ohne Ausrichten Standard, die roten Bot-Tests fliegen mit `?kreuzung=b`. + sofort. − Bots spielen nicht mehr nach denselben Regeln wie du (Grundsatz 9).
  - Vorschlag: erst selbst anspielen (`?kreuzung=a&seil=b` ist genau der geplante Stand), dann B oder A.
- **Entscheidung:** offen

## 2026-12-08 – Task 156, Fangen ganz weg: Downtown-Streckentest wird nicht fertig

- **Art:** Daten (Bot-Tests gegen entschiedene Spielregel)
- **Status:** erledigt (2026-12-09)
- **Was nicht passt:** Florians Entscheidung ist klar (#3), aber ohne Fangen schaffen die Prüfungen „Downtown lang“ nicht mehr in der Zeit.
- **Gefunden:** (Stand auf dem lokalen Zweig `task-156`)
  - Grün: `tests/bot.test.js` (12 Tests), Streckenflüge `kurz` (227 s) und `midtown` (839 s, Grenze 900 s, also knapp; parallel gemessen).
  - `downtown`: nach über 40 Minuten ohne Ergebnis abgebrochen (Grenze 900 s). Südspitze (`island-route.test.js`): ebenso abgebrochen, Ausgang unbekannt.
  - `tests/crossing.test.js`: Der feste Testflug auf der Park Avenue schlägt von 60 m Höhe an zwei Starts jetzt auf die Straße (294 statt 400 m, 383 statt 400 m). Auf dem Zweig als benannte Ausnahme `low` geführt; `npm run check` danach nicht noch einmal ganz gelaufen.
- **Varianten:**
  - A: Messen, wo die Downtown-Bots ohne Fangen enden (zusammen mit 152 und 158), dann den Bot nachbessern, dann `task-156` übernehmen. + Prüfung bleibt streng. − Fangen bleibt so lange im Spiel.
  - B: `task-156` übernehmen und Downtown als offene Ausnahme führen. + Entscheidung sofort im Spiel. − eine Strecke ist ungeprüft.
  - Vorschlag: B, weil Florians Entscheidung eindeutig ist; die Ausnahme braucht aber Florians Ja.
- **Entscheidung:** B (Florian, #14)

## 2026-12-08 – Task 182, Gegenlenken: Bots besser, aber 12 von 12 Prüfungen nicht erreicht

- **Art:** Regel
- **Status:** erledigt (2026-12-09)
- **Was nicht passt:** „Mit A/D gegenlenken“ und „alle 12 Bot-Prüfungen grün, nicht gelockert“ gelingen nicht zusammen.
- **Gefunden:** `docs/ansicht/182-gegenlenken.md`. W plus gelerntes A/D ist über 24 Startwerte besser als heute (19/14/6 gegen 14/10/3), 2 von 12 Prüfungen bleiben rot; beide hängen an einem festen Startwert. Nur W (ohne A/D) ist 12/12 grün, lenkt aber nicht gegen. Weitere Schwellen durchzuprobieren, bis die Startwerte passen, wäre Würfeln.
- **Varianten:** (A) W + gelerntes A/D (Zweig `task-182`) und die Startwert-Prüfungen auf mehrere Startwerte umstellen, mit gleicher Aussage (Vorschlag; die Prüfungen ändern sich, darum nicht ohne Zustimmung). (B) Nur W: Prüfungen bleiben, aber es ist kein Gegenlenken, und auf Strecke 1 nicht besser als heute (9 gegen 10). (C) Bot grundlegend neu (#10).
- **Entscheidung:** A (Florian, #17)

## 2026-12-09 – Task 151, Zurückgehen bei Stillstand: Wirkung unter heutiger Steuerung nicht belegt

- **Art:** Regel
- **Status:** offen
- **Was nicht passt:** Task 151 baut Variante A ein, weil sie in Task 128 an der Südspitze 12 statt 7 von 12 Startwerten ans Ziel brachte. Diese Messung stammt von vor Task 93/182 (andere Steuerung).
- **Gefunden:** `docs/ansicht/151-zurueckgehen.md`: Südspitze mit heutiger Steuerung ohne A 1 von 3 (Startwerte 5, 11, 1000), mit A 0 von 3; kurz und downtown identisch; midtown mit `bot-routes.mjs` in über 50 CPU-Minuten nicht fertig (mit und ohne A).
- **Varianten:** (A) Alle zwölf Startwerte der Südspitze ohne und mit A messen (rund 2 h), danach entscheiden. (B) A trotzdem einbauen, weil 128 sie belegt. − widerspricht Grundsatz 9, die Zahlen gelten für eine alte Steuerung.
- **Entscheidung:** Lauf: A, als eigener Mess-Task (technisch, kein Geschmack); Code nicht übernommen.

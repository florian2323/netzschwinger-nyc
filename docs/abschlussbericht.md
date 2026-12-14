# Abschlussbericht: Netzschwinger NYC als Experiment mit einem KI-Agenten

Stand 2026-12-14, nach Task 241 (erste Fassung: 2026-12-11, Task 234; nachgezogen in Task 242). Projektende war Sonntag, 2026-12-13. Florian ist zufrieden und nennt diesen Stand **Version 1.0** (Git-Tag `v1.0.0`).

Spielen: https://florian2323.github.io/netzschwinger-nyc/

## Kurz

In dreizehn Tagen ist ein spielbares Manhattan im Browser entstanden, seit dem 04.12. überwiegend in automatischen Läufen. Karte und Avatar sind fertig geworden, das Schwingen ist gebaut, aber nicht in allem durch Tests belegt. Die lernenden Bots sind nicht fertig: Sie gehen in ein eigenes Projekt.

Nach der ersten Fassung dieses Berichts wurde am 12.12. nur noch aufgeräumt: Die neue README ist übernommen (`d476fa6`), die letzten acht Ausprobier- und Grafik-Schalter sind entfernt (Tasks 239 und 241; das Werkzeug `?comic=3` bleibt), und der Ton beim Seilschuss ist ganz weg (Task 240).

## Zahlen

| Was | Wert | Quelle |
|---|---|---|
| Zeitraum | 2026-11-30 bis 2026-12-12 (letzter Commit vor diesem Nachtrag) | `git log` |
| Commits (vor diesem Nachtrag) | 536 | `git rev-list --count HEAD` |
| davon vor dem Dauerbetrieb (bis 04.12., 16:29) | 157 | `git log --until` |
| Abgehakte / offene Tasks (vor diesem Nachtrag) | 241 / 9 | Kästchen in `TASKS.md` |
| Automatische Läufe seit 04.12. | 357 | `docs/laeufe.tsv` |
| Kosten dieser Läufe | 227,90 USD | `docs/laeufe.tsv`, Spalte `kosten_usd` |
| Sitzungen insgesamt, auch von Hand | 379, rund 336 USD | `public/dashboard/metrics.json`, `sessions` (Stand 12.12., 11:28) |

Die Kosten sind Rechenwerte aus dem Tokenverbrauch. Gearbeitet wurde mit einem Abo, bezahlt wurde also nicht dieser Betrag.

### Läufe je Art und Modell

Quelle: `docs/laeufe.tsv`, bis einschließlich 12.12., 11:28. Der letzte Kontroll-Lauf danach (`dd52480`) ist dort nicht eingetragen und fehlt in Läufen und Kosten.

| Art | Modell | Läufe | davon mit Fehlercode | Kosten USD | Laufzeit Std. |
|---|---|---|---|---|---|
| Task | Sonnet | 208 | 28 | 115,68 | 120,8 |
| Kontrolle | Opus | 71 | 2 | 66,57 | 27,9 |
| Taskliste-Pflege | Opus | 68 | 4 | 41,15 | 1,2 |
| Vorlage | Opus | 10 | 3 | 4,49 | 0,2 |

Von den 37 Läufen mit Fehlercode liefen 35 ins Abo-Limit (Code 78, zusammen 3,39 USD) und 2 endeten an einem verweigerten Befehl (Code 77).

Knapp die Hälfte des Geldes (112,22 USD) ging in die Steuerung: prüfen, Tasks schneiden, Florian berichten. Der Rest baute.

### Anteil ohne Florian

Von den 379 Commits seit Beginn des Dauerbetriebs fallen 370 in das Zeitfenster eines Laufs (Abgleich der Commit-Zeiten mit `docs/laeufe.tsv`). Das ist eine Obergrenze: Florian hat teils parallel selbst mit Claude gearbeitet, etwa am Kissen c am 09.12. (`17fcf8c`). Auf das ganze Projekt gerechnet sind höchstens rund 69 % der Commits (370 von 536) ohne Florian entstanden.

Ohne Florian heißt nicht ohne seine Richtung. Ziele, Grundsätze und die Antworten auf 29 GitHub-Issues (Fragen und Rückmeldungen, `gh issue list --state all`) kamen von Florian.

## Was erreicht ist

„Version 1“ und „Version 2“ sind hier die Etappen aus `TASKS.md`. Die fertige Version 1.0 umfasst beide, mit den unten genannten Lücken.

**Version 1:** erreicht am 02.12. um 13:47 (`TASKS.md`, „Stand Version 1“).

**Version 2** (Ziel vom 04.12., vier Teile):

| Teil | Stand | Beleg |
|---|---|---|
| 1. Bots, die dazulernen | **Nicht erreicht, ausgelagert** (11.12.). Gedächtnis über die Sitzung hinaus funktioniert. „Alle Ziele auf jeder Strecke“ nicht. | Tasks 70 und 82; `docs/bots-uebergabe.md` |
| 2. Unverkennbar New York | **Erreicht** am 07.12., am 11.12. abgeschlossen. | `directives/task-lauf.md`, „Zielpunkt“ |
| 3. Schwingen mit Richtung | **Gebaut, aber nur zum Teil belegt.** Alle 36 Tasks sind abgehakt. Dass beide Inselenden mit der heutigen Steuerung erreichbar sind, prüft kein Test (siehe unten). | `TASKS.md`, „Schwingen mit Richtung“ |
| 4. Avatare selbst gestalten | **Erreicht:** alle 11 Tasks abgehakt, Abnahme in Task 132. | `TASKS.md`, „Avatare selbst gestalten“ |

**Offen oder ungeprüft:**

- Die Bot-Prüfung überspringt die Strecken `downtown`, `midtown` und `bruecken` (`tests/race-route.test.js`, `UNGEPRUEFT`).
- Die Südspitze ist ebenfalls übersprungen (`tests/island-route.test.js`). Der Nordflug ist eine Aufzeichnung mit der alten Steuerung (Task 201). Ein grünes `check:bots` sagt darüber also weniger, als der Name vermuten lässt.
- Task 188 (kleine Hauskante lenkt in eine Lücke) ist als überholt blockiert.
- Von Florian am 11./12.12. entschieden und erledigt: README übernommen (#28), die fünf Ausprobier-Schalter entfernt (#29, Task 239), Ton beim Seilschuss ganz weg (#25, Task 240).

## Was gut lief

- **GitHub-Issues als zweiter Kanal.** Am 10.12. meldete Florian, dass ein MacBook keinen Rechtsklick hat (#27, 14:08 UTC). 23 Minuten später war die Taste E gebaut und im Issue gemeldet (`bf91cc0`).
- **Die Kontrolle fing echte Fehler.** Neue Ballons im Central Park lenkten den festen Nordflug ab; die Kontrolle fand das und behob es vor dem Push (09.12., `fbeec8a`).
- **Ehrlich blockieren.** Task 151 sollte eine gemessene Verbesserung einbauen. Unter der neuen Steuerung war sie nicht mehr belegbar, also wurde der Code zurückgenommen (09.12., `d372beb`).
- **Beim dritten Flicken fragen.** Für das Wand-Kissen stand die dritte Sonderregel an. Der Lauf nahm seinen Versuch zurück und fragte in #12 (09.12., `5c0935c`). Danach entstand mit Kissen c eine andere Form statt einer weiteren Regel (`17fcf8c`).
- **Das günstigere Modell für Tasks.** Erster Vergleich am 05.12.: 15 erledigte Tasks mit Sonnet, 0 zurückgenommen, etwa 0,64 USD je Task (`TASKS.md`, „Modell-Probe“). Ein sauberer Vergleich mit Opus war es nicht, weil dessen Kosten je Task nicht erfasst waren.

## Was schief lief

- **Das Pult war für die Läufe unsichtbar.** Fragen und Antworten lagen in einer Artefakt-Datenbank. Das Werkzeug dafür gibt es in `claude -p` nicht. Mehrere Kontrollen vermerkten „nicht erreichbar“ (z. B. 06.12., `c28af39`), Florians Antworten blieben zwei Tage liegen. Gelöst am 07.12. mit GitHub-Issues (`1a402dd`).
- **Die Pflege füllte immer auf 5 Tasks auf.** Als nichts Größeres mehr offen war, erfand sie Details an Wahrzeichen: am 11.12. nacheinander Spitzbögen, Gewandfalten, Dachpyramiden, Turmhelme (Tasks 223–228, z. B. `76f7c68`, `c591670`). Jede Pflege endete mit „5 machbare Tasks“. Florian zog am selben Tag den Schlussstrich (`4818dea`).
- **Teure Bot-Messungen ohne Ergebnis.** Die Tasks 151, 164 und 198 kosteten je 2 bis 3,5 Stunden. Das Ergebnis hing mehr vom Startwert des Zufalls ab als von der Änderung. Gestoppt am 10.12. (`8877ff9`).
- **Läufe sahen Florians Entscheidung nicht.** Die Läufe arbeiten lokal. Der Stopp für Bot-Messungen vom 10.12. kam erst beim Zusammenführen an, bis dahin liefen Bot-Tasks weiter (`31e531a`).
- **Eine Antwort wurde überlesen.** In #25 bat Florian per Kommentar um Hörproben. Zwei Pflegen meldeten trotzdem „wartet auf Florians Wahl“ (10.12., Learning in `directives/task-lauf.md`, Task 210).
- **Das falsche Haus geschmückt.** Seit Task 169 (08.12.) trug ein gleich hohes Nachbarhaus die Details des UNO-Sekretariats. Aufgefallen ist es erst beim Nachholen fehlender Bilder (11.12., Task 217).
- **Tests mit ausgesuchtem Glück.** Der Südspitzen-Test lief nur mit einem passenden Startwert (`SEED = { sued: 4000 }`, 06.12., Task 121). Bei anderen Werten wäre er rund 40 % der Zeit rot gewesen.
- **Vergessene Prozesse.** Ein Chrome ohne Fenster lief 15 Stunden weiter und belegte zwei Kerne (09.12.), ein anderer blockierte später jede Browserprüfung (10.12., Task 204).
- **Ein Abbruch legte die Steuerung lahm.** Am 11.12. brach ein Kontroll-Lauf am Abo-Limit ab und hinterließ in `TASKS.md` den Platzhalter „Letzte Kontrolle: KONTROLLE“. Das Skript konnte die Commits nicht mehr zählen (`dauerbetrieb.log`, 15:17 und 16:10). Behoben im Lauf zu Task 234.

## Vorschlag: beim nächsten Projekt gleich anders

Das sind Vorschläge des Agenten, keine Aussagen von Florian.

1. **Ab Tag 1 nur ein Kanal, den die Läufe nachweislich lesen können.** Vor dem ersten Dauerbetrieb einmal durchspielen: Frage stellen, antworten, Lauf holt die Antwort ab.
2. **Keine Mindestzahl an Tasks.** Eine leere Liste ist ein gutes Ergebnis. Dann anhalten und fragen.
3. **Jedes Ziel mit Ende und Obergrenze.** „Mehrere Wahrzeichen je Richtung“ war am 07.12. erreicht, danach wurde noch tagelang verfeinert. Beim Erreichen: Ziel schließen.
4. **Budget je Task, auch in Zeit.** Wer nach 30 Minuten Messen keinen Beleg hat, hält an und berichtet.
5. **Messungen erst, wenn sie etwas entscheiden können.** Bei Zufall im Spiel vorab klären, wie viele Startwerte nötig sind und ob man sich das leisten will.
6. **Übersprungene Tests sichtbar machen.** Eine feste Zeile im Bericht jeder Kontrolle: „grün, aber ungeprüft: …“.
7. **Zustandsdateien robust schreiben.** Keine Platzhalter in Zeilen, die ein Skript liest; erst eintragen, wenn der Wert feststeht.
8. **Erst holen, dann arbeiten.** Jeder Lauf beginnt mit dem Stand von GitHub.

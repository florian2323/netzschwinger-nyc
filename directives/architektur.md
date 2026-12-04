# Directive: Architektur aktuell halten

Gilt, wenn: eine Datei in `src/`, `scripts/`, `directives/` oder `.claude/` dazukommt, wegfällt oder ihre Aufgabe ändert; wenn sich ein Import zwischen Modulen, der Datenfluss, ein `npm run`-Befehl, der Ablauf der Läufe, ein Modell, ein Hook oder ein Recht ändert. Auch im Kontroll-Lauf.

`docs/architektur.md` ist die Karte über dem Code für Florian: was es gibt, wie es zusammenarbeitet, wo er eingreifen kann. Der Code kann gut sein; wenn Florian nicht versteht, was passiert, lernt er nichts und kann nicht eingreifen.

## Schritte
1. Im selben Commit wie die Änderung das passende Bild in `docs/architektur.md` nachziehen (Abschnitte: 1 Überblick, 2 Datenpipeline, 3 Module, 4 Spielschleife, 5–7 Steuerung von Claude, 8 Eingreifen).
2. Zeile „Stand:“ oben auf Datum und Commit setzen.
3. `npm test`: `tests/architektur.test.js` prüft, dass jede Datei in `src/`, `scripts/`, `directives/` und `.claude/agents/` in der Karte vorkommt.

## Wie die Karte geschrieben ist
- Bilder in Mermaid, ein Bild je Frage („Woher kommen die Daten?“, „Wer ruft wen?“). Höchstens etwa 25 Kästen je Bild; mehr: zusammenfassen (wie `deco` in Abschnitt 3).
- Pfeil heißt immer „benutzt / liefert an“. Kästen tragen den Dateinamen und in einer Zeile, wozu er da ist.
- Unter jedem Bild höchstens drei Sätze: das, was man aus dem Bild nicht sieht (warum es so gebaut ist).
- Steuerung von Claude gehört dazu: welcher Lauf wann, welches Modell wofür, welche Hooks und Rechte. Nur Belegtes (Datei, `docs/tokens.md`, `git log`); Unbelegtes als „nicht im Repo belegt“ kennzeichnen.
- Keine Details, die der Code selbst zeigt (Konstanten, Funktionssignaturen). Die Karte sagt, wo man nachsieht.
- Abschnitt 8 („Wo du eingreifen kannst“) bei jeder neuen Stellschraube ergänzen.

## Kontroll-Lauf
Zusätzlich prüfen: Stimmen die Bilder noch mit den Imports (`grep "^import" src -r`) und `package.json` überein? Abweichungen selbst richtigstellen.

## Learnings
(noch keine)

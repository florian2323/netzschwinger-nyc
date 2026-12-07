# Directive: Dokumentation

Gilt, wenn: committet oder ein Dokument angelegt oder geändert wird.

## Jedes Dokument hat eine Rolle
| Datei | Rolle |
|---|---|
| `TASKS.md` | Backlog und Stand: offen oder erledigt (mit Datum und Commit) |
| `docs/projektdokumentation.md` | Für Dritte: wie das Projekt Woche für Woche entstand, Entscheidungen und Gründe |
| `public/dashboard/` | Kennzahlen des Agenten-Systems (Tokens, Autonomie, Wachstum), Daten in `metrics.json` per Skript |
| `PROBLEME.md` | Abgebrochene Läufe und ihre Entscheidung |
| `docs/architektur.md` | Karte über dem Code für Florian: Aufbau, Datenfluss, Steuerung von Claude, Eingriffsstellen; Pflegeregeln oben in der Datei |

Andere Dokumente wiederholen den Stand nicht, sie verweisen darauf.

## Regeln
- Statusaussagen nur aus Code, Tests oder `git log`, mit Datum und Commit.
- Beschreiben, was gilt. Vorgeschichte gehört in die Commit-Nachricht.
- Nicht abschreiben, was Git oder der Code selbst zeigen.

## Tokens
- `npm run metrics` (alter Name `npm run tokens`) schreibt `public/dashboard/metrics.json`; läuft nach jedem Lauf in `scripts/dauerbetrieb.sh` (am Sitzungsende als Hook wurde es abgebrochen, es braucht auf dem Mac mini über 2 Minuten). Kosten je Lauf stehen in `docs/laeufe.tsv`, Florian sieht sie im Dashboard (verlinkt vom Pult). Sitzungen werden zusammengeführt, nicht überschrieben: so ergänzen sich mehrere Rechner. `metrics.json` mit dem nächsten Commit mitnehmen. Eine Sitzung zählt, sobald sie einmal im Projektordner gearbeitet hat; am sichersten im Ordner `netzschwinger-nyc` starten.
- Eingabe, Cache-Schreiben, Cache-Lesen und Ausgabe getrennt ausweisen; eine Summe täuscht.
- Lücken (z. B. Chats auf claude.ai, anderer Rechner) als Lücke kennzeichnen.

## Commit
- Direkt auf `main`. Nach jedem Push in einem Satz sagen, was sich geändert hat.
- Ein Commit, der einen Task erledigt, hakt ihn in `TASKS.md` im selben Commit ab.

## Learnings
- Push mit größeren Datendateien (`data/nyc/raw.json`, mehrere MB) bricht über HTTPS mit „remote end hung up“ ab: `git -c http.postBuffer=157286400 push` (2026-11-30).
- Arbeiten zwei Sitzungen im selben Ordner, teilen sie sich den Git-Index: Was eine mit `git add` vormerkt, nimmt der nächste `git commit` der anderen mit (2026-12-01: Morgenlicht landete in „Masten an der Dachkante, Bot“). Vormerken und Committen in einem Befehl: `git commit <dateien>` statt `git add` + `git commit`. Neue Dateien kennt `git commit <dateien>` nicht („pathspec did not match“): direkt davor `git add <neue dateien>` im selben Befehl (2026-12-02).

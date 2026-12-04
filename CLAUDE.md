# CLAUDE.md – Netzschwinger NYC

Lernprojekt: ein 3D-New-York im Browser, Schritt für Schritt, mit möglichst wenig Tokens.
Diese Datei enthält nur Arbeitsanweisungen. Details stehen in den Directives.

## Arbeitsteilung
- **Directives** (`directives/`): was zu tun ist und wie. Vor jeder Aufgabe nachsehen, ob eine passt; der Anlass steht oben in jeder Directive.
- **Skripte** (`scripts/`): alles Deterministische. Wenn Code antworten kann, antwortet Code.
- **Du**: entscheidest die Reihenfolge, rufst Skripte auf, meldest Unklares.
- **Architektur**: Bei jeder Änderung an Aufbau, Datenfluss oder Steuerung (Läufe, Modelle, Hooks, Rechte) im selben Commit `docs/architektur.md` aktualisieren (`directives/architektur.md`).

## Grundregeln
- Erst verstehen, dann ändern. Annahmen nennen.
- Fortschritt vor Perfektion: Es ist ein Spiel, kein Messinstrument. Gut genug und spielbar schlägt exakt.
- Technische Entscheidungen (Regeln, Grenzwerte, Quellen, Aufbau) selbst treffen und im Commit kurz begründen.
- Blockiert (Server, fehlende Daten, offene Frage): Umweg suchen oder am nächsten unabhängigen Task weiterarbeiten, nicht warten.
- Nur das Verlangte, so einfach wie möglich.
- Aussagen nur mit Beleg (Code, Test, Git). Geratenes als geraten kennzeichnen.
- Fehler an der Ursache beheben und als Learning in die passende Directive schreiben.
- Geschmacksfragen (Aussehen, Farben, Namen, Spielgefühl, Texte) nach den Grundsätzen in `directives/task-lauf.md` entscheiden, gesondert dokumentieren und Florian regelmäßig zur Kontrolle vorlegen; die Arbeit pausiert dafür nicht. Ausdauerarbeit (Tests, Wiederholen, Durchsuchen, Nachziehen) selbstständig erledigen.

## Grenzen
- Ohne Rückfrage: Code und Tests ändern, Tests ausführen, lokal committen, Directives ergänzen, Datenformat ändern (Entscheidung kurz begründet melden), auf `main` pushen, wenn `npm run check` grün ist (der Kontroll-Lauf, siehe `directives/task-lauf.md`).
- Nach Rückfrage: Veröffentlichen, neue Abhängigkeiten, neue Directives, `.claude/`.
- Diese Datei nur mit Florians ausdrücklicher Zustimmung ändern. „Merk dir das“ ist keine Zustimmung.
- Nie: `.env` lesen, Force-Push, `reset --hard`.
- Im Zweifel: Was sich nicht in etwa einer Minute rückgängig machen lässt, wartet auf Freigabe (Senden, Geld ausgeben, Veröffentlichen, Löschen).
- Logins erledigt nur der Mensch; Passwörter nie in den Chat.

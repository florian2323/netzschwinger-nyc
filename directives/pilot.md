# Directive: Pilot für einen neuen Aufgabentyp

Gilt, wenn: ein neuer Aufgabentyp zum ersten Mal erledigt wird.

Ein neuer Aufgabentyp (z. B. „Gebäude einer OSM-Kachel übernehmen“) läuft zuerst einmal mit dem großen Modell. Danach übernimmt ein Skript, ein kleines Modell nur die Lücken.

## Der Pilot liefert
1. **Directive** für den Aufgabentyp: Eingabe, Schritte, Ausgabe, Prüfbefehl, Abbruchkriterien.
2. **Skript** in `scripts/` für alle deterministischen Schritte (holen, umrechnen, prüfen).
3. **Referenzbeispiel** (Golden File): das erste Ergebnis, gegen das neue Läufe verglichen werden.
4. **Tests**, die am Referenzbeispiel bestehen und an absichtlich kaputten Beispielen scheitern.

## Übergabe
Ein kleines Modell darf übernehmen, wenn die Tests in beide Richtungen funktionieren (gut besteht, kaputt scheitert) und die Abbruchkriterien feststehen.

## Learnings
(noch keine)

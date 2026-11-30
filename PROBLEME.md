# Probleme

Hier trägt ein Lauf ein, was er nicht lösen darf oder kann. Format und Ablauf: `directives/problem-lauf.md`.

## 2026-11-30 – Task 16, OSM-Kacheln: Gebäudeprüfung rot

- **Art:** Regel (Rand), Daten (Überschneidungen)
- **Status:** offen
- **Was nicht passt:** 15 Kacheln geladen und umgerechnet, 9 davon bestehen `check-buildings` nicht.
- **Gefunden:**
  - 53 Gebäude ragen über den Boden (±625 m) hinaus: Ein Gebäude gehört zur Kachel seiner Mitte; in den äußeren Kacheln reicht es dann über den Rand. Fehler in der Regel, nicht in den Daten.
  - 2 Überschneidungen über 1 m in Kachel 1_0 (`osm265260926`/`osm265260956-4`, `osm265274858-7`/`osm265274863`).
- **Stand:** Rohdaten der 15 Kacheln liegen lokal in `data/osm/raw/` (nicht committet); das Laden der übrigen läuft weiter, `npm run osm` holt Fehlendes nach.
- **Entscheidung:** offen. Vorschlag: Boden etwas größer als das Kachelraster (z. B. ±700 m), die zwei Überschneidungen einzeln ansehen.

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

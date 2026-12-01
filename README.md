# Netzschwinger NYC

Ein Browser-Spiel in einem vereinfachten 3D-New-York: Man startet auf dem Empire State Building, schießt einen Netzfaden an Gebäude und schwingt durch die Stadt.

Entsteht in kleinen Schritten als Lernprojekt zu Struktur und Agenten-Abläufen. Stand und nächste Schritte: [TASKS.md](TASKS.md).

## Starten
```
npm install
npm run dev
```

Technik: Three.js, Vite, Vitest.

## Daten
Gebäude: [NYC Open Data, Building Footprints](https://data.cityofnewyork.us/Housing-Development/Building-Footprints/5zhs-2jue) (Stadt New York), umgerechnet von `scripts/nyc-convert.mjs`.

Dächer und Boden: Luftbild von [NYS ITS Geospatial Services](https://gis.ny.gov/orthoimagery) (Orthoimagery, Aufnahmen 2022–2025), geholt von `scripts/ortho-fetch.mjs`.

Empire State Building und Brücken: © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende, verfügbar unter der [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/). Rohdaten in `data/osm/raw/` und `data/bridges/raw.json`, umgerechnet von `scripts/osm-convert.mjs` und `scripts/bridges-convert.mjs`.

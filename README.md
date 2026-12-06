# Netzschwinger NYC

![Blick vom Empire State Building über Midtown](docs/ansicht/19-fassade-c.png)

Schwing dich an einem Netzfaden durch ganz Manhattan, im Browser und ohne Installation. Du startest auf dem Empire State Building, hängst den Faden an Hochhäuser und fliegst über Straßenschluchten, Flüsse und Brücken.

**Spielen:** https://florian2323.github.io/netzschwinger-nyc/

## Steuerung

| Taste | Wirkung |
|---|---|
| Klick ins Bild | Maus fangen, umsehen |
| WASD | laufen; in der Luft ausweichen |
| Linksklick | Faden schießen (der leuchtende Mast wird getroffen) |
| Rechtsklick | Faden lösen, mit Schwung weiterfliegen |
| Leertaste | auf dem Dach springen, am Faden einholen |
| V | eigene Figur von hinten sehen |
| B | dem lernenden Bot zuschauen |
| T | Zeitrennen starten (zweimal: neu starten) |
| M | Ton aus/an |
| Esc | Pause |

## Die Stadt

Über 140 000 echte Gebäude von der Südspitze bis Inwood, mit ihren echten Grundrissen und Höhen. Dächer, Straßen und Parks stammen aus Luftbildern, dazu kommen Hudson und East River, die Freiheitsstatue im Hafen und fünf Brücken von der Brooklyn Bridge bis zur George Washington Bridge.

## Wie es entstand

Ein Lernprojekt, an dem ich ausprobiere, wie man mit einem KI-Agenten (Claude Code) Schritt für Schritt etwas Größeres baut:

- **Directives** (`directives/`) beschreiben, was zu tun ist und wie: ein Task-Lauf, ein Kontroll-Lauf, wie Probleme eingeordnet werden.
- **Skripte** (`scripts/`) erledigen alles Deterministische: Daten holen und umrechnen, Gebäude prüfen, den Browser ohne Fenster testen.
- **Agenten-Läufe** arbeiten eine Taskliste ab. Jeder Task hat ein prüfbares „Fertig, wenn“; ein Kontroll-Lauf prüft die Arbeit, bevor sie auf GitHub landet. Geschmacksfragen entscheidet der Agent nach festgelegten Grundsätzen, ich sehe sie gesammelt durch.
- Gefühlte Fehler („fühlt sich an wie auf dem Mond“) werden mit einem Bot gemessen, der tausende Schwünge durch die echte Stadt fliegt.

Kennzahlen zum Agenten-System (Tokens, Kosten, Autonomie): `public/dashboard/`.

## Selbst starten

```
npm install
npm run dev
```

Technik: Three.js, Vite, Vitest.

## Daten

Gebäude: [NYC Open Data, Building Footprints](https://data.cityofnewyork.us/Housing-Development/Building-Footprints/5zhs-2jue) (Stadt New York), umgerechnet von `scripts/nyc-convert.mjs`.

Dächer und Boden: Luftbild von [NYS ITS Geospatial Services](https://gis.ny.gov/orthoimagery) (Orthoimagery, Aufnahmen 2022–2025), geholt von `scripts/ortho-fetch.mjs`.

Empire State Building und Brücken: © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende, verfügbar unter der [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/). Rohdaten in `data/osm/raw/` und `data/bridges/raw.json`, umgerechnet von `scripts/osm-convert.mjs` und `scripts/bridges-convert.mjs`.

<!-- Entwurf (Task 233). Beim Übernehmen nach README.md: Pfade „ansicht/…“ und „bots-uebergabe.md“ bekommen „docs/“ davor. -->

# Netzschwinger NYC

![Blick vom Empire State Building über Midtown nach Norden](ansicht/233-titel.png)

Schwing dich an einem Netzfaden durch ganz Manhattan, im Browser und ohne Installation. Du startest auf dem Empire State Building, hängst den Faden an Hochhäuser und fliegst über Straßenschluchten, Flüsse und Brücken.

**Spielen:** https://florian2323.github.io/netzschwinger-nyc/ (am Rechner: zum Schwingen braucht es Maus und Tastatur)

## Steuerung

| Taste | Wirkung |
|---|---|
| Klick ins Bild | Maus fangen, umsehen |
| Linksklick | Faden schießen (der leuchtende Mast wird getroffen) |
| Rechtsklick, E oder Ctrl+Klick | Faden lösen, mit Schwung weiterfliegen |
| WASD | laufen; in der Luft ausweichen, am Faden mit A/D abbiegen |
| Leertaste | auf dem Dach springen, am Faden einholen |
| V | eigene Figur von hinten sehen |
| T | Zeitrennen an und aus; nach dem Ziel: noch einmal |
| B | den lernenden Bots zuschauen |
| M | Ton aus/an |
| F9 | die letzten 20 Sekunden Flug als Datei speichern |
| Esc | Pause |

## Was du tun kannst

- **Frei schwingen:** Ringe auf bekannten Dächern und zum Durchfliegen, etwa neben dem Chrysler Building oder unter der Brooklyn Bridge. Ein Pfeil am Bildrand zeigt zum nächsten Ziel.
- **Zeitrennen:** vier Strecken (Midtown kurz, Midtown, Downtown lang, Brücken). Deine Bestzeit bleibt gespeichert, und beim nächsten Versuch fliegt sie als durchscheinende Figur mit.
- **Sightseeing:** eine Tour ohne Uhr, vom Chrysler Building bis zur Brooklyn Bridge.
- **Eigene Figur:** Gesicht, Farben und Muster wählen oder Gesicht, Anzug und Hinterkopf selbst zeichnen. Zeichnungen lassen sich sammeln.
- **Ton:** Wind je nach Tempo, eine Glocke am Ziel und leise Musik.
- **Ein Geheimnis:** Wer eine Rennstrecke schafft, sollte sich in der Nähe des Starts umsehen. Dahinter liegt eine Comic-Welt (danach auch mit der Taste K).

## Die Stadt

Rund 45 000 echte Gebäude von der Südspitze bis Inwood, mit ihren Grundrissen und Höhen. Dächer, Straßen und Parks stammen aus Luftbildern, dazu kommen Hudson und East River, die Freiheitsstatue im Hafen und fünf Brücken von der Brooklyn Bridge bis zur George Washington Bridge. Wo zum Schwingen etwas fehlt, hängen erfundene Halte: Masten an den Häusern, Wassertürme, Baukräne und Heißluftballons.

## Wie es entstand

Ein Lernprojekt, an dem ich ausprobiere, wie man mit einem KI-Agenten (Claude Code) Schritt für Schritt etwas Größeres baut:

- **Directives** (`directives/`) beschreiben, was zu tun ist und wie: ein Task-Lauf, ein Kontroll-Lauf, wie Probleme eingeordnet werden.
- **Skripte** (`scripts/`) erledigen alles Deterministische: Daten holen und umrechnen, Gebäude prüfen, den Browser ohne Fenster testen.
- **Agenten-Läufe** arbeiten eine Taskliste ab, im Dauerbetrieb einer nach dem anderen. Ein Kontroll-Lauf prüft die Arbeit, bevor sie auf GitHub landet. Geschmacksfragen entscheidet der Agent nach festgelegten Grundsätzen; ich sehe sie gesammelt durch und melde über GitHub-Issues, was mir auffällt.
- Gefühlte Fehler („fühlt sich an wie auf dem Mond“) werden mit einem Bot gemessen, der tausende Schwünge durch die echte Stadt fliegt. Bessere Bots werden ein eigenes Projekt ([Übergabe](bots-uebergabe.md)).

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

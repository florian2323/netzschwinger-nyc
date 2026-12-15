# Netzschwinger NYC

![Blick vom Empire State Building über Midtown nach Norden](docs/ansicht/233-titel.png)

**Spring vom Empire State Building und schwing dich durch ganz Manhattan.** Faden ans nächste Hochhaus, Schwung holen, loslassen: Du rauschst durch Straßenschluchten, über Flüsse und unter der Brooklyn Bridge hindurch. Direkt im Browser, ohne Installation.

**Jetzt losschwingen:** https://florian2323.github.io/netzschwinger-nyc/ (am Rechner: zum Schwingen braucht es Maus und Tastatur)

**Wie das Spiel entstand:** https://florian2323.github.io/netzschwinger-nyc/projekt/ · **Dashboard:** https://florian2323.github.io/netzschwinger-nyc/dashboard/

## Steuerung

| Taste | Wirkung |
|---|---|
| Klick ins Bild | Maus fangen, umsehen |
| Linksklick | Faden schießen (der leuchtende Mast wird getroffen) |
| Rechtsklick, E oder Ctrl+Klick | Faden lösen, mit Schwung weiterfliegen |
| WASD | laufen; in der Luft und am Faden seitlich ausweichen |
| Leertaste | auf dem Dach springen, am Faden einholen |
| V | eigene Figur von hinten sehen |
| T | Zeitrennen an und aus; nach dem Ziel: noch einmal |
| B | den lernenden Bots zuschauen |
| M | Ton aus/an |
| F9 | die letzten 20 Sekunden Flug als Datei speichern |
| Esc | Pause |

## Was dich erwartet

- **Frei schwingen:** Hol dir die Ringe auf berühmten Dächern. Ein Pfeil am Bildrand führt dich zum nächsten.
- **Zeitrennen:** Jag deiner eigenen Bestzeit hinterher: Sie fliegt beim nächsten Versuch als durchscheinende Figur mit. Vier Strecken (Midtown kurz, Midtown, Downtown lang, Brücken).
- **Sightseeing:** Lass die Uhr weg und genieß die Aussicht, auf einer Tour vom Chrysler Building bis zur Brooklyn Bridge.
- **Deine Figur:** Zeichne Gesicht, Anzug und Hinterkopf selbst und flieg als deine eigene Erfindung durch die Stadt.
- **Ein Geheimnis:** Schaff eine Rennstrecke und sieh dich dann in der Nähe des Starts um. Dahinter wartet eine Comic-Welt (danach auch mit der Taste K).

## Die Stadt

Rund 45 000 echte Gebäude von der Südspitze bis Inwood, mit ihren Grundrissen und Höhen. Dächer, Straßen und Parks stammen aus Luftbildern, dazu kommen Hudson und East River, die Freiheitsstatue im Hafen und fünf Brücken von der Brooklyn Bridge bis zur George Washington Bridge.

Und diese Stadt ist zum Schwingen gebaut: Häng dich an Wassertürme, schwing von Baukran zu Baukran oder lass dich von Heißluftballons quer über den Central Park tragen.

## Ein Spiel, gebaut mit einem KI-Agenten

Netzschwinger ist ein Lernprojekt. Ich wollte herausfinden, wie weit ich komme, wenn ich einem KI-Agenten (Claude Code) ein ganzes Spiel anvertraue. Keine zwei Wochen später kann man durch ganz Manhattan schwingen.

Der Agent arbeitet eine Aufgabenliste ab, einen Schritt nach dem anderen und auch nachts, während ich schlafe. Wie er dabei vorgeht, steht in Anleitungen (`directives/`), und die Stadtdaten holen und prüfen feste Skripte (`scripts/`). Bevor etwas auf GitHub landet, kontrolliert ein eigener Lauf die Arbeit der anderen. Und als sich das Schwingen anfühlte „wie auf dem Mond“, flog ein Bot tausende Schwünge durch die Stadt, um das nachzumessen. Aus diesen Bots wird ein eigenes Projekt ([Übergabe](docs/bots-uebergabe.md)).

### Zusammenarbeit über GitHub-Issues

Am meisten Freiheit hat mir gebracht, dass ich mit dem Agenten über [GitHub-Issues](https://github.com/florian2323/netzschwinger-nyc/issues?q=is%3Aissue) rede und dafür keinen Chat offen haben muss. Fällt mir beim Spielen etwas auf, schreibe ich ein, zwei Sätze, und er macht daraus eine Aufgabe. Braucht er eine Entscheidung, legt er mir Vorschläge hin, und ich hake an, was mir gefällt, wenn ich Zeit habe. Als ich meldete, dass man am MacBook den Faden nicht loslassen kann, war die Lösung [23 Minuten später eingebaut](https://github.com/florian2323/netzschwinger-nyc/issues/27).

Was das alles gekostet hat und wie selbstständig der Agent war, zeigt das [Dashboard](https://florian2323.github.io/netzschwinger-nyc/dashboard/), die ganze Geschichte mit allen Pannen der [Abschlussbericht](docs/abschlussbericht.md).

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

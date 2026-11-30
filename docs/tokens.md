# Tokenverbrauch

Erzeugt von `npm run tokens` (scripts/tokens.mjs) am 2026-11-30. Nicht von Hand bearbeiten.

Eine Sitzung zählt, wenn sie mindestens einmal im Projektordner gearbeitet hat; Hilfsagenten zählen zu ihrer Sitzung.
Die vier Arten kosten sehr unterschiedlich viel, deshalb gibt es keine Gesamtsumme über alle Arten.
Zeiten in UTC.

| Tag | Zeit | Sitzung | Modell | Antworten | Eingabe | Cache schreiben | Cache lesen | Ausgabe |
|---|---|---|---|---:|---:|---:|---:|---:|
| 2026-11-30 | 09:10–09:54 | `7429b342` | claude-opus-5-5 | 49 | 118 | 112.268 | 4.839.311 | 58.107 |
| 2026-11-30 | 10:01–11:54 | `bf33bff9` | claude-opus-5-5 | 163 | 376 | 225.786 | 23.886.436 | 157.228 |
| **Summe** | | | | **212** | **494** | **338.054** | **28.725.747** | **215.335** |

## Lücken
- Chats auf claude.ai und Sitzungen auf anderen Rechnern sind nicht enthalten.
- Sitzungen, die nie im Projektordner gearbeitet haben, fehlen, auch wenn sie über das Projekt gesprochen haben.

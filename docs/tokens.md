# Tokenverbrauch

Erzeugt von `npm run metrics` (scripts/metrics.mjs) aus `public/dashboard/metrics.json`. Nicht von Hand bearbeiten. Grafisch: `public/dashboard/`.

Eine Sitzung zählt, wenn sie mindestens einmal im Projektordner gearbeitet hat; Hilfsagenten zählen zu ihrer Sitzung.
Die vier Arten kosten sehr unterschiedlich viel, deshalb gibt es keine Gesamtsumme über alle Arten.
Zeiten in UTC.

| Tag | Zeit | Sitzung | Modell | Antworten | Eingabe | Cache schreiben | Cache lesen | Ausgabe |
|---|---|---|---|---:|---:|---:|---:|---:|
| 2026-11-30 | 09:10–09:54 | `7429b342` | claude-opus-5-5 | 49 | 118 | 112.268 | 4.839.311 | 58.107 |
| 2026-11-30 | 10:01–11:54 | `bf33bff9` | claude-opus-5-5 | 163 | 376 | 225.786 | 23.886.436 | 157.228 |
| 2026-11-30 | 15:54–18:36 | `8f3e40c6` | claude-opus-5-5, claude-haiku-5-5 | 130 | 300 | 213.871 | 17.223.547 | 101.282 |
| **Summe** | | | | **342** | **794** | **551.925** | **45.949.294** | **316.617** |

## Lücken
- Chats auf claude.ai sind nicht enthalten.
- Sitzungen eines Rechners kommen erst dazu, wenn dort `npm run metrics` lief und das Ergebnis committet ist.

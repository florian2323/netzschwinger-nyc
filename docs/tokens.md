# Tokenverbrauch

Erzeugt von `npm run metrics` (scripts/metrics.mjs) aus `public/dashboard/metrics.json`. Nicht von Hand bearbeiten. Grafisch: `public/dashboard/`.

Eine Sitzung zählt, wenn sie mindestens einmal im Projektordner gearbeitet hat; Hilfsagenten zählen zu ihrer Sitzung.
Die vier Arten kosten sehr unterschiedlich viel, deshalb gibt es keine Gesamtsumme über alle Arten.
Zeiten in UTC.

| Tag | Zeit | Sitzung | Modell | Antworten | Eingabe | Cache schreiben | Cache lesen | Ausgabe |
|---|---|---|---|---:|---:|---:|---:|---:|
| 2026-11-30 | 09:10–09:54 | `7429b342` | claude-opus-5-5 | 49 | 118 | 112.268 | 4.839.311 | 58.107 |
| 2026-11-30 | 09:10–09:54 | `7429b342` | claude-opus-5-5 | 49 | 118 | 112.268 | 4.839.311 | 58.107 |
| 2026-11-30 | 10:01–11:54 | `bf33bff9` | claude-opus-5-5 | 163 | 376 | 225.786 | 23.886.436 | 157.228 |
| 2026-11-30 | 10:01–07:12 | `bf33bff9` | claude-opus-5-5 | 191 | 442 | 287.193 | 28.651.824 | 168.581 |
| 2026-11-30 | 15:54–19:35 | `8f3e40c6` | claude-opus-5-5, claude-haiku-5-5 | 150 | 348 | 301.176 | 22.762.234 | 126.293 |
| 2026-12-01 | 07:15–12:07 | `2bf1b3e9` | claude-opus-5-5, claude-haiku-5-5 | 257 | 598 | 376.388 | 57.605.946 | 248.275 |
| 2026-12-01 | 08:50–12:07 | `505618e8` | claude-opus-5-5 | 214 | 472 | 367.122 | 45.982.898 | 214.389 |
| 2026-12-02 | 07:10–09:58 | `56570ae4` | claude-opus-5-5 | 68 | 164 | 107.532 | 6.865.851 | 44.597 |
| **Summe** | | | | **1141** | **2.636** | **1.889.733** | **195.433.811** | **1.075.577** |

## Lücken
- Chats auf claude.ai sind nicht enthalten.
- Sitzungen eines Rechners kommen erst dazu, wenn dort `npm run metrics` lief und das Ergebnis committet ist.

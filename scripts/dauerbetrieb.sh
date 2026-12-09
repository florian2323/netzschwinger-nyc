#!/usr/bin/env bash
# Dauerbetrieb: startet einen Lauf nach dem anderen (directives/task-lauf.md, „Start“).
# Welche Art Lauf dran ist, entscheidet dieses Skript, soweit es feste Regeln sind; danach wählt es das Modell.
#
#   scripts/dauerbetrieb.sh          Läufe starten, bis die Datei STOP existiert
#   scripts/dauerbetrieb.sh --probe  nur anzeigen, welcher Lauf mit welchem Modell als Nächstes käme
#   touch STOP                       nach dem laufenden Lauf anhalten (Inhalt = Grund)
#
# Einstellbar per Umgebung: CLAUDE_BIN, MODELL_TASK, MODELL_STEUER, BUDGET_USD
set -u
cd "$(dirname "$0")/.."

CLAUDE="${CLAUDE_BIN:-claude}"
MODELL_TASK="${MODELL_TASK:-sonnet}"   # Probe seit 2026-12-04 (Florian: erst messen), Auswertung im Kontroll-Lauf
MODELL_STEUER="${MODELL_STEUER:-opus}" # Vorlage, Kontroll-Lauf, Taskliste pflegen
BUDGET="${BUDGET_USD:-5}"              # Dollar je Lauf, darüber bricht claude ab
LOG=docs/laeufe.tsv

# Art des nächsten Laufs nach den Regeln 1 bis 3 in directives/task-lauf.md (Regel 4: sonst Task-Lauf)
offene_tasks() { # offen, nicht blockiert (⛔), oberhalb von „Später“
  awk '/^## Später/{exit} /^- \[ \]/ && !/⛔/{n++} END{print n+0}' TASKS.md
}
# Unbearbeitete Rückmeldungen von Florian (directives/task-lauf.md, „Rückmeldungen von Florian“):
# offene feedback-Issues von florian2323 ohne Kommentar, mit einem letzten Kommentar ohne 🤖 (Läufe kommentieren mit 🤖)
# oder mit einem angehakten Kästchen (Florians Antwort auf eine Rückfrage, #7 und #9), nach dem noch kein „🤖 Übernommen“ kam
feedback_offen() {
  # Nur Kommentare von florian2323 zählen: das Projekt ist öffentlich, kommentieren kann jeder
  gh issue list --label feedback --state open --author florian2323 --json comments \
    --jq '[.[] | .comments |= map(select(.author.login == "florian2323")) | select((.comments | length) == 0 or (.comments[-1].body | startswith("🤖") | not) or (([.comments | to_entries[] | select(.value.body | test("- \\[x\\]")) | .key] | max // -1) > ([.comments | to_entries[] | select(.value.body | startswith("🤖 Übernommen")) | .key] | max // -1)))] | length' 2>/dev/null || echo 0
}
art_bestimmen() {
  local vorlage kontrolle seit letzte
  vorlage=$(grep -m1 '^Letzte Vorlage:' TASKS.md | awk '{print $3}')
  if [ "$(date +%H)" -ge 18 ] && [ "$vorlage" != "$(date +%F)" ]; then echo vorlage; return; fi
  kontrolle=$(grep -m1 '^Letzte Kontrolle:' TASKS.md | awk '{print $3}')
  seit=$(git rev-list --count "$kontrolle..HEAD")
  if [ "$seit" -ge 5 ]; then echo kontrolle; return; fi
  # Pflege nie zweimal hintereinander: gibt der Zielpunkt nichts mehr her, geht es mit den vorhandenen Tasks weiter
  letzte=$(tail -n 1 "$LOG" 2>/dev/null | cut -f3)
  if [ "$letzte" != pflege ] && { [ "$(feedback_offen)" -gt 0 ] || [ "$(offene_tasks)" -lt 5 ]; }; then echo pflege; return; fi
  # Pflege hatte ihre Chance und nichts ist offen: Ziel erreicht oder ohne Florian nichts mehr machbar
  if [ "$(offene_tasks)" -eq 0 ]; then echo ende; return; fi
  echo task
}

auftrag() {
  case "$1" in
    vorlage)   echo "Ein Lauf nach directives/task-lauf.md. Art: Vorlage für Florian. Genau das, dann aufhören." ;;
    kontrolle) echo "Ein Lauf nach directives/task-lauf.md. Art: Kontroll-Lauf. Genau das, dann aufhören." ;;
    pflege)    echo "Ein Lauf nach directives/task-lauf.md. Art: Taskliste pflegen (zuerst Florians Rückmeldungen). Genau das, dann aufhören." ;;
    task)      echo "Ein Lauf nach directives/task-lauf.md. Art: Task-Lauf (Regel 4 unter „Autonomie“), keine Taskliste-Pflege. Genau das, dann aufhören." ;;
  esac
}

modell() { [ "$1" = task ] && echo "$MODELL_TASK" || echo "$MODELL_STEUER"; }

if [ "${1:-}" = --probe ]; then
  a=$(art_bestimmen); echo "nächster Lauf: $a, Modell: $(modell "$a")"; exit 0
fi

[ -f "$LOG" ] || printf 'start\tende\tart\tmodell\tvorher\tnachher\tcommits\texit\tkosten_usd\tschritte\n' > "$LOG"
ohne=0    # Task-Läufe hintereinander ohne Commit
fehler=0  # Läufe hintereinander mit Abbruch (Netz, Budget, Grenze)
while [ ! -e STOP ]; do
  art=$(art_bestimmen)
  if [ "$art" = ende ]; then echo "Kein offener Task nach der Taskliste-Pflege: Ziel erreicht oder alles wartet auf Florian (TASKS.md)" > STOP; break; fi
  m=$(modell "$art")
  vorher=$(git rev-parse --short HEAD); start=$(date '+%F %T')
  echo "$start  $art mit $m"
  out=$("$CLAUDE" -p "$(auftrag "$art")" --model "$m" --permission-mode auto --max-budget-usd "$BUDGET" --output-format json < /dev/null)
  code=$?
  nachher=$(git rev-parse --short HEAD)
  read -r kosten schritte verweigert < <(printf '%s' "$out" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);console.log(j.total_cost_usd??"", j.num_turns??"", (j.permission_denials??[]).length)}catch{console.log("? ? 0")}})')
  # Ohne Mensch davor bleibt ein Lauf an einer Freigabe-Frage hängen und endet trotzdem mit 0: als Abbruch zählen
  if [ "$code" -eq 0 ] && [ "${verweigert:-0}" -gt 0 ]; then
    echo "  $verweigert Befehle nicht freigegeben:"
    printf '%s' "$out" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{for(const d of JSON.parse(s).permission_denials)console.log("   ",d.tool_name,JSON.stringify(d.tool_input).slice(0,120))})'
    code=77
  fi
  # Abo-Limit erschöpft: kein Fehler, nur warten, bis es wieder frei ist (sonst stünde nach 3 Versuchen alles still)
  limit=0
  [ "$code" -eq 0 ] && printf '%s' "$out" | grep -q '"is_error":true' && code=1
  if [ "$code" -ne 0 ] && printf '%s' "$out" | grep -qiE 'usage limit|hit your limit|limit reached|rate.?limit|resets? (at|in)?'; then
    limit=1; code=78
  fi
  [ "$code" -ne 0 ] && printf '  Abbruch: %s\n' "$(printf '%s' "$out" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{s=JSON.parse(s).result??s}catch{};console.log(String(s).slice(0,300))})')"
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$start" "$(date '+%F %T')" "$art" "$m" "$vorher" "$nachher" \
    "$(git rev-list --count "$vorher..$nachher")" "$code" "$kosten" "$schritte" >> "$LOG"
  # Dashboard nachziehen (früher Hook am Sitzungsende, der in -p-Läufen abgebrochen wurde); der nächste Lauf committet es mit
  node scripts/metrics.mjs > /dev/null 2>&1 || echo "  metrics.mjs fehlgeschlagen"

  if [ "$limit" -eq 1 ]; then
    echo "  Abo-Limit erreicht, nächster Versuch in 30 Minuten"
    sleep 1800; continue
  fi
  if [ "$code" -ne 0 ]; then
    fehler=$((fehler + 1))
    [ "$fehler" -ge 3 ] && echo "3 Läufe hintereinander abgebrochen (exit $code), siehe $LOG" > STOP
    sleep 300; continue
  fi
  fehler=0
  if [ "$art" = task ]; then
    if [ "$vorher" = "$nachher" ]; then ohne=$((ohne + 1)); else ohne=0; fi
    [ "$ohne" -ge 3 ] && echo "3 Task-Läufe hintereinander ohne Commit (directives/task-lauf.md, Aufhören)" > STOP
  fi
done
echo "Angehalten: $(cat STOP)"

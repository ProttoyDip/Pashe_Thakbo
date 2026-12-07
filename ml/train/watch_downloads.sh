#!/usr/bin/env bash
# Watch ~/Downloads for Kaggle result zips (default M2, M3, M4) and import each one.
#   bash ml/train/watch_downloads.sh >> build/logs/watch.log 2>&1
#   WATCH_MODELS="V2A V2B V2D" HOURS=14 bash ml/train/watch_downloads.sh >> build/logs/watch_v2.log 2>&1
# Accepts res_<M>.zip, res_<M> (1).zip, res_<M>_partial.zip (full zips win). Only files newer than the
# first start of this watcher count, so old downloads (e.g. results.zip) are ignored. Checks every 5 min,
# for HOURS (default 4). After a full M3 import it stops the CPU M3 backup (BanglishBERT) runs.
cd "$(dirname "$0")/../.." || exit 1
DL="${DL:-$HOME/Downloads}"
STATE=build/tmp/watch
mkdir -p "$STATE" build/logs
[ -f "$STATE/start" ] || touch "$STATE/start"
END=$(( $(date +%s) + ${HOURS:-4} * 3600 ))
WATCH_MODELS="${WATCH_MODELS:-M2 M3 M4}"

stable() {  # size unchanged over 20 s and non-zero: the download has finished
  local a b
  a=$(stat -c %s "$1"); sleep 20; b=$(stat -c %s "$1")
  [ "$a" = "$b" ] && [ "$a" -gt 0 ]
}

stop_cpu_m3() {
  for _ in 1 2 3 4; do  # the CPU chain may start its next seed; catch that too
    powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='python.exe'\" | Where-Object { \$_.CommandLine -match 'banglishbert' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force; 'stopped CPU M3 backup pid ' + \$_.ProcessId }"
    sleep 20
  done
}

echo "$(date +%H:%M) watching $DL for res_{${WATCH_MODELS// /,}} zips (every 5 min, ${HOURS:-4} h)"
while [ "$(date +%s)" -lt "$END" ]; do
  pending=0
  for M in $WATCH_MODELS; do
    [ -f "$STATE/$M.full" ] && continue
    pending=1
    for f in "$DL/res_$M.zip" "$DL/res_$M (1).zip" "$DL/res_$M (2).zip" "$DL/res_${M}_partial.zip" "$DL/res_${M}_partial (1).zip"; do
      [ -f "$f" ] || continue
      ref="$STATE/start"; [ -f "$STATE/$M.last" ] && ref="$STATE/$M.last"
      [ "$f" -nt "$ref" ] || continue
      stable "$f" || continue
      kind=full; case "$f" in *_partial*) kind=partial ;; esac
      echo "$(date +%H:%M) FOUND $M $kind '$(basename "$f")' $(( $(stat -c %s "$f") / 1000000 )) MB"
      touch -r "$f" "$STATE/$M.last"
      flag=""; [ "$kind" = partial ] && flag="--partial"
      if PYTHONUTF8=1 .venv/Scripts/python -m ml.train.import_kaggle --model "$M" --zip "$f" $flag > "build/logs/import_$M.log" 2>&1; then
        echo "$(date +%H:%M) IMPORTED $M $kind: $(grep -E 'val macro-F1' "build/logs/import_$M.log" | tr '\n' ';')"
        grep -q PROBLEMS "build/logs/import_$M.log" && echo "  problems: $(sed -n '/PROBLEMS/,$p' "build/logs/import_$M.log" | tail -n +2 | tr '\n' ' ' | cut -c1-500)"
        if [ "$kind" = full ]; then
          touch "$STATE/$M.full"
          [ "$M" = M3 ] && stop_cpu_m3
        fi
      else
        echo "$(date +%H:%M) IMPORT FAILED $M $kind: $(grep -vE 'Loading weights|tied weights' "build/logs/import_$M.log" | tail -n 3 | tr '\n' ' ' | cut -c1-400)"
      fi
      break
    done
  done
  [ "$pending" = 0 ] && { echo "$(date +%H:%M) ALL IMPORTED"; exit 0; }
  sleep 300
done
echo "$(date +%H:%M) WATCH ENDED after ${HOURS:-4} h"

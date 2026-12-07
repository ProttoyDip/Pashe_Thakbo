#!/usr/bin/env bash
# int8 val quality and §4 Docker p95 (2 threads) for imported v2 candidates (docs/ml/PREREG_v2.md §3-4).
#   bash ml/train/bench_v2.sh V2A            # int8 quality for V2A, then p95 of V2A and V2A-int8
#   bash ml/train/bench_v2.sh C --no-int8q   # p95 of C and C-int8 (C's int8 quality comes from `ensemble`)
# Every running container (lawconnect included) is stopped for the measurement and started again on exit.
cd "$(dirname "$0")/../.." || exit 1
E="$1"; PY=".venv/Scripts/python"; export PYTHONUTF8=1
[ -n "$E" ] || { echo "usage: bench_v2.sh <V2A|V2B|V2D|C> [--no-int8q]"; exit 2; }
docker info >/dev/null 2>&1 || { echo "docker is not running"; exit 1; }
if [ "$2" != "--no-int8q" ]; then
  $PY -m ml.train.v2_candidates int8 "$E" 2>&1 | grep -vE "Loading weights|tied weights" || exit 1
fi
running=$(docker ps -q)
restore() { [ -n "$running" ] && docker start $running >/dev/null && echo "restarted $(echo $running | wc -w) container(s)"; }
trap restore EXIT
[ -n "$running" ] && docker stop $running >/dev/null && echo "stopped $(echo $running | wc -w) container(s) for the measurement"
rc=0
for q in "" --int8; do
  $PY -m ml.train.v2_candidates latency "$E" $q 2>&1 | grep -vE "Loading weights|tied weights" | tail -3
  [ "${PIPESTATUS[0]}" = 0 ] || rc=1
done
exit $rc

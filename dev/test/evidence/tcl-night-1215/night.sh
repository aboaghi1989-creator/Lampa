#!/bin/bash
# Night A/B of Lampa N versions on one TV: night.sh SERIAL ROUNDS v1 v2 ...  (versions = files v.js in this folder)
# Each run: serve v.js as the Mac test copy, restart Lampa, then the same steps; Android's own frame counter and memory.
# Never: screenrecord, sleep key 223, pm clear. Stops if Lampa is not in front (someone else is using the TV).
P=/private/tmp/claude-501/s/924738712688/scratchpad/tclab; export ANDROID_SERIAL=$1; ROUNDS=$2; shift 2; VS=("$@")
OUT=$P/out/$(date +%m%d-%H%M); mkdir -p $OUT; CSV=$OUT/runs.csv
echo "run,version,took_test_copy,step,frames,janky_pct,p50,p90,p95,p99,lampa_mb,page_mb" > $CSV
front(){ adb shell dumpsys window | grep mCurrentFocus | grep -q 'top.rootu.lampa/top.rootu.lampa.MainActivity'; }
keys(){ adb shell "for k in $*; do input keyevent \$k; done"; }   # one shell on the TV: keys as fast as it takes them
gfx(){ adb shell dumpsys gfxinfo top.rootu.lampa | awk '/Total frames rendered/{f=$4} /^Janky frames:/{j=$4} /50th percentile/{a=$3} /90th percentile/{b=$3} /95th percentile/{c=$3} /99th percentile/{d=$3} END{gsub(/[()%]/,"",j); gsub(/ms/,"",a); gsub(/ms/,"",b); gsub(/ms/,"",c); gsub(/ms/,"",d); print f","j","a","b","c","d}'; }
mem(){ local a r; a=$(adb shell dumpsys meminfo top.rootu.lampa | grep -E "TOTAL PSS|TOTAL:" | head -1 | awk '{print $3}')
  r=$(adb shell dumpsys meminfo $(adb shell "ps -A | grep sandboxed_process | awk '{print \$2}'" | head -1) | grep -E "TOTAL PSS|TOTAL:" | head -1 | awk '{print $3}'); echo "$((a/1024)),$((r/1024))"; }
shot(){ adb exec-out screencap -p > $OUT/$1.png; }
order=(); for r in $(seq 1 $ROUNDS); do if [ $((r%2)) -eq 1 ]; then order+=("${VS[@]}"); else for ((i=${#VS[@]}-1;i>=0;i--)); do order+=("${VS[$i]}"); done; fi; done
n=0
for v in "${order[@]}"; do
  n=$((n+1)); front || { echo "$(date +%T) stop: Lampa not in front"; break; }
  cp $P/$v.js $P/srv/lampa-n.js; : > $P/srv.log
  adb shell am force-stop top.rootu.lampa; sleep 2; adb logcat -c
  adb shell monkey -p top.rootu.lampa -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
  # Lampa's own "Update available" screen comes up on start: close it with Back (no install)
  for i in 1 2 3 4 5 6 7 8; do sleep 2; adb shell dumpsys window | grep mCurrentFocus | grep -q UpdateActivity && { adb shell input keyevent 4; echo "$(date +%T) closed Lampa update screen"; sleep 1; }; done
  sleep 39; grep -q "served" $P/srv.log && took=yes || took=no
  front || { echo "$(date +%T) stop after start: Lampa not in front"; break; }
  shot r${n}_${v}_0home
  # 1) details page of the first Top 10 title, then Back
  adb shell dumpsys gfxinfo top.rootu.lampa reset >/dev/null; keys 20; sleep 2; keys 23; sleep 5; shot r${n}_${v}_1details; keys 4; sleep 4
  echo "$n,$v,$took,details,$(gfx),$(mem)" >> $CSV; shot r${n}_${v}_2back
  # 2) 12 x Down through the rows
  adb shell dumpsys gfxinfo top.rootu.lampa reset >/dev/null; keys 20 20 20 20 20 20 20 20 20 20 20 20; sleep 3
  echo "$n,$v,$took,down12,$(gfx),$(mem)" >> $CSV; shot r${n}_${v}_3down
  # 3) 15 x Right along that row
  adb shell dumpsys gfxinfo top.rootu.lampa reset >/dev/null; keys 22 22 22 22 22 22 22 22 22 22 22 22 22 22 22; sleep 3
  echo "$n,$v,$took,right15,$(gfx),$(mem)" >> $CSV; shot r${n}_${v}_4right
  # 4) 15 x Left back
  adb shell dumpsys gfxinfo top.rootu.lampa reset >/dev/null; keys 21 21 21 21 21 21 21 21 21 21 21 21 21 21 21; sleep 3
  echo "$n,$v,$took,left15,$(gfx),$(mem)" >> $CSV
  c=$(adb logcat -d | grep -ciE "FATAL EXCEPTION|ANR in top.rootu|Renderer process.*(crash|gone|kill)")
  echo "$(date +%T) run $n $v test copy $took, crash lines $c"
done
cp $P/333.js $P/srv/lampa-n.js
echo "$(date +%T) done: $CSV"

#!/bin/bash
# 3.8: sets the emulated phone's clock: bash test/clock.sh SECONDS (since 1970). Only root may set it (the google_apis images allow adb root),
# so root for a moment, and the shell's user again after, as the test has always run. Prints how it took; exits 1 if it didn't.
# phone.sh pins the clock with it at the start; the restart step gives the phone its own time back with it (a restart reads the clock chip).
set -u; T=$1
uid() { adb shell id -u 2> /dev/null | tr -d '\r'; }
as() { adb $1 > /dev/null 2>&1; for i in $(seq 60); do [ "$(uid)" = "$2" ] && return 0; sleep 1; done; return 1; }
off() { local e; e=$(adb shell date +%s 2> /dev/null | tr -d '\r'); [[ "$e" =~ ^[0-9]+$ ]] && echo $((e - T)) || echo x; }
near() { local d; d=$(off); [ "$d" != x ] && [ "$d" -ge -5 ] && [ "$d" -le 90 ]; }
as root 0 || { echo "adb root: no ($(adb root 2>&1 | head -1))"; as unroot 2000; exit 1; }
adb shell settings put global auto_time 0; adb shell settings put global auto_time_zone 0
how=''
for way in "date @$T" "cmd alarm set-time ${T}000" "date -u $(date -u -d @$T +%m%d%H%M%Y.%S)"; do
  adb shell "$way" > /dev/null 2>&1; sleep 1; if near; then how=$way; break; fi
done
d=$(off); as unroot 2000 || echo "(adb unroot: the shell's user didn't come back)"
[ -n "$how" ] || { echo "the clock didn't take ($d s off)"; exit 1; }
echo "set with: ${how%% [@0-9-]*} (${d} s after)"

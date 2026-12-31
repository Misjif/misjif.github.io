#!/bin/bash
# Runs on the emulated phone, with no internet: first the test build against a stand-in for the sites, then the signed APK as it is.
set -u
OUT=out/phone; mkdir -p $OUT
adb shell wm size 1344x2992; adb shell wm density 480   # the screen of a Pixel Pro XL
adb shell settings put system screen_off_timeout 1800000; adb shell svc power stayon true
adb shell input keyevent KEYCODE_WAKEUP; adb shell wm dismiss-keyguard
adb shell cmd overlay enable-exclusive com.android.internal.systemui.navbar.gestural || true
adb shell svc wifi disable || true; adb shell svc data disable || true; adb shell cmd connectivity airplane-mode enable || true   # no internet: nothing real is fetched
sleep 3
{ echo "Android $(adb shell getprop ro.build.version.release)"; adb shell wm size; adb shell wm density; adb shell settings get global airplane_mode_on
  adb shell dumpsys webviewupdate | grep -iE "current webview|package"; } > $OUT/phone.txt 2>&1
# 3.8: A PINNED CLOCK. The phone runs at 9:30 in the morning, Lexington time, on the coming Thursday (today, if it's Thursday), and the stand-in
# sites and the test go by the same clock (FE_CLOCK_OFF: how far it is from this computer's, in ms), so every run sees the same hour and
# weekday: no quiet hours, no midnight, always a Thursday. The steps keep their own guards, for partial runs on the stand-in phone. If the
# clock can't be set, it's as before: a run that would start in the 45 minutes before midnight waits until it's past
WANT=$(TZ=America/New_York date -d 'thursday 09:30' +%s); say() { echo "$*" | tee -a $OUT/phone.txt; }
if HOW=$(bash test/clock.sh "$WANT" 2>&1) && E=$(adb shell date +%s | tr -d '\r') && [[ "$E" =~ ^[0-9]+$ ]]; then
  export FE_CLOCK_OFF=$(( (E - $(date +%s)) * 1000 ))
  say "the clock: pinned to $(TZ=America/New_York date -d @$E '+%A %B %-d %Y, %-I:%M %p') in Lexington ($HOW)"
else
  say "the clock: not pinned ($HOW); the phone's own time, $(TZ=America/New_York date '+%A %-I:%M %p') in Lexington"
  L=$(( 10#$(TZ=America/New_York date +%H) * 60 + 10#$(TZ=America/New_York date +%M) ))
  if [ $L -ge $(( 1440 - 45 )) ]; then say "  midnight in $(( 1440 - L )) minutes: waiting until it's past"; sleep $(( (1440 - L + 1) * 60 )); fi
fi
node test/mock.mjs > $OUT/mock.txt 2>&1 &
MOCK=$!
sleep 1; adb reverse tcp:9334 tcp:9334
[ -f out/waze.apk ] || bash test/standin.sh out/waze.apk   # 2.13.1: a stand-in for Waze (the workflow's build makes it)
[ -f out/sharer.apk ] || bash test/sharer.sh out/sharer.apk > $OUT/sharer.txt 2>&1 || cat $OUT/sharer.txt   # 3.16: one for Photos and Gmail, that shares made-up tickets
# A signed APK's commit that says "[tested <commit>]" runs the phone test only if its code differs from that commit's, whose test passed
# (the signed APK itself is still installed and checked below). Notes (*.md) don't count. Anything else, or any doubt, runs the whole test.
MSG=$(git log -1 --pretty=%B)
# 3.16: [live] also reads the real sites with the app's own code (test/live.mjs), beside the test: live.txt says what each answered
if [[ "$MSG" == *"[live]"* ]]; then timeout 420 node test/live.mjs > $OUT/live.txt 2>&1 & fi
# 3.7: [repro] plays his phone's update instead of the test: the real 3.2, the moving wallpaper, then the real 3.6 over it (test/repro.mjs)
if [[ "$MSG" == *"[repro]"* ]]; then curl -sSL -o out/v32.apk https://github.com/Misjif/misjif.github.io/releases/download/family-events-v3.2/family-events.apk; curl -sSL -o out/v36.apk https://github.com/Misjif/misjif.github.io/releases/download/family-events-v3.6/family-events.apk; ls -l out/v3*.apk | tee $OUT/repro-files.txt; OUT=$OUT node test/repro.mjs 2>&1 | tee $OUT/test.txt; kill $MOCK 2>/dev/null; wait $MOCK 2>/dev/null; exit 0; fi
# 3.0: [look] takes pictures of the widget, the notifications and a few pages instead of the test; [only: words|words] runs just those steps
if [[ "$MSG" == *"[look]"* ]]; then OUT=$OUT node test/look.mjs 2>&1 | tee $OUT/test.txt; kill $MOCK 2>/dev/null; wait $MOCK 2>/dev/null; exit 0; fi
export ONLY=$(printf '%s' "$MSG" | sed -n 's/.*\[only: \([^]]*\)\].*/\1/p' | head -1)
SAME=$(git log -1 --pretty=%B | sed -n 's/.*\[tested \([0-9a-f]\{7,40\}\)\].*/\1/p')
# 3.8: [retest <commit>] runs again only the steps that failed in that commit's run, if the app's code is the same as there (the test and the
# notes may differ). Each run's results stay on the results branch (runs/<commit>.txt, the last 15). With them run the first start and the
# steps they lean on (test/retest.mjs), and the rest count as they passed there: test.txt says which, and ends "N passed, 0 failed" when all
# pass, so a release can post from it. Anything unclear (no such run, a failure outside the steps, nothing failed, other code) runs the whole test
RE=$(printf '%s' "$MSG" | sed -n 's/.*\[retest \([0-9a-f]\{7,40\}\)\].*/\1/p' | head -1); RETEST=''; OF=''
if [ -n "$RE" ]; then
  why="its results aren't on the results branch"
  if git fetch -q --depth=1 origin family-events-android-3-out 2> /dev/null; then
    OF=$(git ls-tree --full-tree --name-only FETCH_HEAD runs/ | sed -n "s#^runs/\($RE[0-9a-f]*\)\.txt\$#\1#p")
    if [ "$(printf '%s' "$OF" | grep -c .)" = 1 ] && git show "FETCH_HEAD:runs/$OF.txt" > out/earlier.txt 2> /dev/null; then
      why="the app's code isn't the same as there"
      if git fetch -q --depth=1 origin "$OF" 2> /dev/null && git diff --quiet "$OF" HEAD -- . ':(exclude)test' ':(exclude)*.md'; then
        why="its results don't say clearly which steps failed"; RETEST=$(node test/retest.mjs only out/earlier.txt) || RETEST=''
      fi
    fi
  fi
  if [ -n "$RETEST" ]; then echo "[retest $RE]: $OF's failed steps again, with the first start and the steps they lean on: $RETEST"; else echo "[retest $RE]: $why, so the whole test runs"; fi
fi
# 3.8: the restart (test/pr.mjs: a real restart, and everything the app had set back by itself) runs only when what it guards changed since the
# last release: Restart.java, Nudge.java, Countdown.java, Leave.java and the manifest's receivers. If not, it says so and is skipped
J=app/src/main/java/app/blackmoor/familyevents
LAST=$(git ls-remote --tags origin 'refs/tags/family-events-v3*' 2> /dev/null | sed -n 's#.*refs/tags/\(family-events-v[0-9.]*\)$#\1#p' | sort -V | tail -1)
recv() { git show "$1:./app/src/main/AndroidManifest.xml" 2> /dev/null | node -e 'let s = ""; process.stdin.on("data", d => s += d).on("end", () => { const r = s.match(/<receiver\b[^>]*?\/>|<receiver\b[^>]*>[\s\S]*?<\/receiver>/g); if (!r) process.exit(1); console.log(r.join("\n")); })'; }
if [ -z "$ONLY" ] && [ -z "$RETEST" ] && [ -n "$LAST" ] && git fetch -q --depth=1 origin "refs/tags/$LAST:refs/tags/$LAST" 2> /dev/null \
   && git diff --quiet "$LAST" HEAD -- $J/Restart.java $J/Nudge.java $J/Countdown.java $J/Leave.java && A=$(recv "$LAST") && B=$(recv HEAD) && [ "$A" = "$B" ]; then
  export RESTART_SAME="the restart: Restart.java, Nudge.java, Countdown.java, Leave.java and the manifest’s receivers are as released in $LAST"
fi
if [ -n "$RETEST" ]; then
  ONLY="$RETEST" OUT=$OUT node test/phone.mjs 2>&1 | tee $OUT/partial.txt
  node test/retest.mjs merge out/earlier.txt $OUT/partial.txt "$OF" > $OUT/test.txt 2>&1; tail -4 $OUT/test.txt
elif [ -f dist/family-events.apk ] && [ -n "$SAME" ] && git fetch -q --depth=1 origin "$SAME" 2>/dev/null && git diff --quiet "$SAME" HEAD -- . ':(exclude)dist' ':(exclude)test/phone.sh' ':(exclude)*.md'; then
  echo "Same code as $SAME, whose phone test passed with 0 failed: not run again." | tee $OUT/test.txt
else
  OUT=$OUT node test/phone.mjs 2>&1 | tee $OUT/test.txt
fi
if [ -f dist/family-events.apk ]; then OUT=$OUT node test/release.mjs 2>&1 | tee $OUT/release.txt; fi
kill $MOCK 2>/dev/null; wait $MOCK 2>/dev/null   # the stand-in stops, or the step would wait for it
exit 0

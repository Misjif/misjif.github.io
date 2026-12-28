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
node test/mock.mjs > $OUT/mock.txt 2>&1 &
MOCK=$!
sleep 1; adb reverse tcp:9334 tcp:9334
[ -f out/waze.apk ] || bash test/standin.sh out/waze.apk   # 2.13.1: a stand-in for Waze (the workflow's build makes it)
# A signed APK's commit that says "[tested <commit>]" runs the phone test only if its code differs from that commit's, whose test passed
# (the signed APK itself is still installed and checked below). Notes (*.md) don't count. Anything else, or any doubt, runs the whole test.
MSG=$(git log -1 --pretty=%B)
# 3.7: [repro] plays his phone's update instead of the test: the real 3.2, the moving wallpaper, then the real 3.6 over it (test/repro.mjs)
if [[ "$MSG" == *"[repro]"* ]]; then curl -sSL -o out/v32.apk https://github.com/Misjif/misjif.github.io/releases/download/family-events-v3.2/family-events.apk; curl -sSL -o out/v36.apk https://github.com/Misjif/misjif.github.io/releases/download/family-events-v3.6/family-events.apk; ls -l out/v3*.apk | tee $OUT/repro-files.txt; OUT=$OUT node test/repro.mjs 2>&1 | tee $OUT/test.txt; kill $MOCK 2>/dev/null; wait $MOCK 2>/dev/null; exit 0; fi
# 3.0: [look] takes pictures of the widget, the notifications and a few pages instead of the test; [only: words|words] runs just those steps
if [[ "$MSG" == *"[look]"* ]]; then OUT=$OUT node test/look.mjs 2>&1 | tee $OUT/test.txt; kill $MOCK 2>/dev/null; wait $MOCK 2>/dev/null; exit 0; fi
export ONLY=$(printf '%s' "$MSG" | sed -n 's/.*\[only: \([^]]*\)\].*/\1/p' | head -1)
SAME=$(git log -1 --pretty=%B | sed -n 's/.*\[tested \([0-9a-f]\{7,40\}\)\].*/\1/p')
if [ -f dist/family-events.apk ] && [ -n "$SAME" ] && git fetch -q --depth=1 origin "$SAME" 2>/dev/null && git diff --quiet "$SAME" HEAD -- . ':(exclude)dist' ':(exclude)test/phone.sh' ':(exclude)*.md'; then
  echo "Same code as $SAME, whose phone test passed with 0 failed: not run again." | tee $OUT/test.txt
else
  OUT=$OUT node test/phone.mjs 2>&1 | tee $OUT/test.txt
fi
if [ -f dist/family-events.apk ]; then OUT=$OUT node test/release.mjs 2>&1 | tee $OUT/release.txt; fi
kill $MOCK 2>/dev/null; wait $MOCK 2>/dev/null   # the stand-in stops, or the step would wait for it
exit 0

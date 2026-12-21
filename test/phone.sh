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
OUT=$OUT node test/phone.mjs 2>&1 | tee $OUT/test.txt
if [ -f dist/family-events.apk ]; then OUT=$OUT node test/release.mjs 2>&1 | tee $OUT/release.txt; fi
kill $MOCK 2>/dev/null; wait $MOCK 2>/dev/null   # the stand-in stops, or the step would wait for it
exit 0

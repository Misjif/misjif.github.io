#!/bin/bash
# Runs on the emulated phone: first the test build with a look into the page, then the signed APK as it is.
set -u
OUT=out/phone; mkdir -p $OUT
adb shell wm size 1344x2992; adb shell wm density 480   # the screen of a Pixel Pro XL
adb shell settings put system screen_off_timeout 1800000; adb shell svc power stayon true
adb shell input keyevent KEYCODE_WAKEUP; adb shell wm dismiss-keyguard
adb shell settings put secure show_ime_with_hard_keyboard 1
adb shell cmd overlay enable-exclusive com.android.internal.systemui.navbar.gestural || true
sleep 3
{ echo "Android $(adb shell getprop ro.build.version.release)"; adb shell wm size; adb shell wm density
  adb shell dumpsys webviewupdate | grep -iE "current webview|package"; echo "browser: $(adb shell pm resolve-activity --brief -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d https://www.cdc.gov/ | tail -1)"
  adb shell pm list packages | grep -iE "chrome|gms$|verif" ; } > $OUT/phone.txt 2>&1
OUT=$OUT node test/phone.mjs 2>&1 | tee $OUT/test.txt
if [ -f dist/little-milestones.apk ]; then OUT=$OUT node test/release.mjs 2>&1 | tee $OUT/release.txt; fi
exit 0

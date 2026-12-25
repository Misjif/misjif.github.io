#!/bin/bash
# A stand-in for Waze on the test phone, which has none: an app with no code of its own, under Waze's name for Android, that takes Waze's
# addresses. With it the phone test sees which app a Directions button opens, and with what. It goes on the test phone and nowhere else.
#   standin.sh OUT.apk
set -euo pipefail
OUT=$(realpath -m "$1"); mkdir -p "$(dirname "$OUT")"; W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
T=${T:-$(ls -d "$ANDROID_HOME"/build-tools/3[5-9]* | sort -V | tail -1)}; J="$ANDROID_HOME/platforms/android-36/android.jar"; [ -f "$J" ] || J=$(ls "$ANDROID_HOME"/platforms/android-3[5-9]*/android.jar | sort -V | tail -1)   # the app's own SDK, as the build has it
cat > "$W/AndroidManifest.xml" <<'X'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.waze" android:versionCode="1" android:versionName="1">
    <uses-sdk android:minSdkVersion="30" android:targetSdkVersion="35" />
    <application android:hasCode="false" android:label="Test directions" android:theme="@android:style/Theme.DeviceDefault.Light.NoActionBar">
        <activity android:name="android.app.Activity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="https" android:host="waze.com" />
            </intent-filter>
        </activity>
    </application>
</manifest>
X
"$T/aapt2" link -o "$W/a.apk" -I "$J" --manifest "$W/AndroidManifest.xml"
"$T/zipalign" -f -P 16 4 "$W/a.apk" "$W/b.apk"
keytool -genkeypair -keystore "$W/k.jks" -storepass android -keypass android -alias test -keyalg RSA -keysize 2048 -validity 100 -dname CN=Test 2> /dev/null   # a key made for this run and thrown away
"$T/apksigner" sign --ks "$W/k.jks" --ks-pass pass:android --ks-key-alias test --key-pass pass:android --out "$OUT" "$W/b.apk"
rm -f "$OUT.idsig"; "$T/apksigner" verify --min-sdk-version 30 "$OUT" && echo "signed"
"$T/aapt2" dump badging "$OUT" | grep -E "^(package|launchable-activity|(minS|s|targetS)dkVersion)"

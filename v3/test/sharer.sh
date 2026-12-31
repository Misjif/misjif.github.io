#!/bin/bash
# 3.16: a stand-in for Photos and Gmail on the test phone: an app that shares made-up tickets the way they do (a content:// address of its own,
# lent for the moment), one or several at once. adb can't: what it shares belongs to nobody, and Android wouldn't lend it (the old test's
# "the test phone wouldn't hand the picture over", on every run). It goes on the test phone and nowhere else.
#   sharer.sh OUT.apk, then: am start -n app.test.sharer/.S --es files one.png,two.png --es type image/png
set -euo pipefail
OUT=$(realpath -m "$1"); HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "$(dirname "$OUT")"; W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
T=${T:-$(ls -d "$ANDROID_HOME"/build-tools/3[5-9]* | sort -V | tail -1)}; J="$ANDROID_HOME/platforms/android-36/android.jar"; [ -f "$J" ] || J=$(ls "$ANDROID_HOME"/platforms/android-3[5-9]*/android.jar | sort -V | tail -1)
node "$HERE/pictures.mjs" "$W/assets"; mkdir -p "$W/src" "$W/cls" "$W/dex"
cat > "$W/AndroidManifest.xml" <<'X'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="app.test.sharer" android:versionCode="1" android:versionName="1">
    <uses-sdk android:minSdkVersion="30" android:targetSdkVersion="35" />
    <application android:label="Test photos">
        <activity android:name=".S" android:exported="true" android:theme="@android:style/Theme.NoDisplay" />
        <provider android:name=".P" android:authorities="app.test.sharer.files" android:exported="false" android:grantUriPermissions="true" />
    </application>
</manifest>
X
cat > "$W/src/S.java" <<'X'
package app.test.sharer;
import android.content.Intent; import android.net.Uri; import java.util.ArrayList;
public class S extends android.app.Activity {
    @Override protected void onCreate(android.os.Bundle b) {
        super.onCreate(b); Intent in = getIntent(); ArrayList<Uri> L = new ArrayList<>(); for (String f : in.getStringExtra("files").split(",")) L.add(Uri.parse("content://app.test.sharer.files/" + f));
        Intent i = new Intent(L.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND).setType(in.getStringExtra("type")).setPackage("app.blackmoor.familyevents").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        if (L.size() > 1) i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, L); else i.putExtra(Intent.EXTRA_STREAM, L.get(0));
        if (in.hasExtra("testBase")) i.putExtra("testBase", in.getStringExtra("testBase"));
        startActivity(i); finish();
    }
}
X
cat > "$W/src/P.java" <<'X'
package app.test.sharer;
import android.content.*; import android.database.*; import android.net.Uri; import android.os.ParcelFileDescriptor; import java.io.*;
public class P extends ContentProvider {
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return u.getLastPathSegment().endsWith(".pdf") ? "application/pdf" : "image/png"; }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        String n = u.getLastPathSegment(); File f = new File(getContext().getCacheDir(), n);
        try (InputStream in = getContext().getAssets().open(n); OutputStream out = new FileOutputStream(f)) { byte[] b = new byte[8192]; for (int k; (k = in.read(b)) > 0; ) out.write(b, 0, k); } catch (IOException e) { throw new FileNotFoundException(n); }
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) { MatrixCursor c = new MatrixCursor(new String[]{"_display_name"}); c.addRow(new Object[]{u.getLastPathSegment()}); return c; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
X
javac -nowarn --release 11 -classpath "$J" -d "$W/cls" "$W"/src/*.java
"$T/d8" --min-api 30 --lib "$J" --output "$W/dex" $(find "$W/cls" -name '*.class')
"$T/aapt2" link -o "$W/a.apk" -I "$J" --manifest "$W/AndroidManifest.xml" -A "$W/assets"
(cd "$W/dex" && zip -q "$W/a.apk" classes.dex)
"$T/zipalign" -f -P 16 4 "$W/a.apk" "$W/b.apk"
keytool -genkeypair -keystore "$W/k.jks" -storepass android -keypass android -alias test -keyalg RSA -keysize 2048 -validity 100 -dname CN=Test 2> /dev/null   # a key made for this run and thrown away
"$T/apksigner" sign --ks "$W/k.jks" --ks-pass pass:android --ks-key-alias test --key-pass pass:android --out "$OUT" "$W/b.apk"
rm -f "$OUT.idsig"; "$T/apksigner" verify --min-sdk-version 30 "$OUT" && echo "signed"

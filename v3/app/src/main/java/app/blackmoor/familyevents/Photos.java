package app.blackmoor.familyevents;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.net.Uri;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.security.SecureRandom;
import java.util.regex.Pattern;

/** 2.5: OUR YEAR's photos. One he picks from his phone's photos is copied in, at most 1600 px on its long side, as a JPEG, into
 *  the folder Android never backs up (they're of his family), and shown to the page at /photo/<id>.jpg. The original stays in his
 *  Photos app. Nothing here goes anywhere. */
final class Photos {
    private static final Pattern ID = Pattern.compile("[0-9a-f]{16}");
    private static final int LONG = 1600;

    private Photos() { }

    static File dir(Context c) { File d = new File(c.getNoBackupFilesDir(), "photos"); if (!d.isDirectory()) d.mkdirs(); return d; }

    static File file(Context c, String id) { return id != null && ID.matcher(id).matches() ? new File(dir(c), id + ".jpg") : null; }

    /** Copy a picked photo in; its new id, or null. ImageDecoder turns it upright (EXIF) as it decodes. */
    static String keep(Context c, Uri uri) {
        try {
            Bitmap b = ImageDecoder.decodeBitmap(ImageDecoder.createSource(c.getContentResolver(), uri), (d, info, src) -> {
                int w = info.getSize().getWidth(), h = info.getSize().getHeight(), m = Math.max(w, h);
                if (m > LONG) d.setTargetSize(Math.max(1, w * LONG / m), Math.max(1, h * LONG / m));
                d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            });
            byte[] r = new byte[8]; new SecureRandom().nextBytes(r);
            StringBuilder id = new StringBuilder(); for (byte x : r) id.append(String.format("%02x", x));
            File f = new File(dir(c), id + ".jpg"), part = new File(dir(c), id + ".part");
            try (FileOutputStream out = new FileOutputStream(part)) { b.compress(Bitmap.CompressFormat.JPEG, 85, out); }
            b.recycle();
            return part.renameTo(f) ? id.toString() : null;
        } catch (IOException | RuntimeException e) {
            return null;
        }
    }

    static boolean drop(Context c, String id) { File f = file(c, id); return f != null && (!f.exists() || f.delete()); }
}

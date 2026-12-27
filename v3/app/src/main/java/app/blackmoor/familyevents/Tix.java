package app.blackmoor.familyevents;

import android.content.ContentResolver;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.ImageDecoder;
import android.graphics.pdf.PdfRenderer;
import android.net.Uri;
import android.os.ParcelFileDescriptor;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.security.SecureRandom;
import java.util.regex.Pattern;

/**
 * 2.12: A SAVED TICKET'S PICTURES: a screenshot or photo of a ticket, or each page of a PDF ticket, kept sealed (Sealed) in a folder
 * Android never backs up, and shown only inside the app (Sites: /tix/&lt;id&gt;-&lt;page&gt;). A screenshot or a PNG keeps every
 * pixel (a QR code scans better that way); a camera photo becomes a sharp JPEG; a PDF's pages are drawn as pictures, up to six.
 */
final class Tix {
    private static final Pattern ID = Pattern.compile("[0-9a-f]{16}");
    private static final int MOST = 15 << 20, PAGES = 6, PAGE_W = 1500;

    private Tix() { }

    static File dir(Context c) { File d = new File(c.getNoBackupFilesDir(), "tix"); if (!d.isDirectory()) d.mkdirs(); return d; }

    static File file(Context c, String id, int page) { return id != null && ID.matcher(id).matches() && page >= 0 && page < PAGES ? new File(dir(c), id + "-" + page + ".sealed") : null; }

    private static String newId() { byte[] b = new byte[8]; new SecureRandom().nextBytes(b); StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); }

    /** Keep a picked or shared file: {id, kind: "pic" or "pdf", pages, name} as JSON, or null. */
    static String keep(Context c, Uri uri, String type) {
        if (uri == null) return null;
        ContentResolver cr = c.getContentResolver();
        String mime = type != null ? type : cr.getType(uri);
        String id = newId();
        try {
            if ("application/pdf".equals(mime)) {
                File tmp = new File(c.getCacheDir(), "tix-" + id + ".pdf");
                try {   // 3.3: the copy in the cache goes in every case (too big, a read that failed, nothing to read), not only after drawing
                    try (InputStream in = cr.openInputStream(uri); FileOutputStream out = new FileOutputStream(tmp)) {
                        if (in == null) return null;
                        byte[] b = new byte[16384]; long n = 0;
                        for (int r; (r = in.read(b)) > 0; ) { out.write(b, 0, r); n += r; if (n > MOST) throw new IOException("too big"); }
                    }
                    int pages = 0;
                    try (ParcelFileDescriptor fd = ParcelFileDescriptor.open(tmp, ParcelFileDescriptor.MODE_READ_ONLY); PdfRenderer pdf = new PdfRenderer(fd)) {
                        for (int p = 0; p < pdf.getPageCount() && p < PAGES; p++) {
                            try (PdfRenderer.Page pg = pdf.openPage(p)) {
                                int w = PAGE_W, h = Math.max(1, Math.round((float) pg.getHeight() * w / Math.max(1, pg.getWidth())));
                                if (h > 4 * w) h = 4 * w;
                                Bitmap bm = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
                                bm.eraseColor(Color.WHITE);   // a PDF page is drawn on white, as on paper
                                pg.render(bm, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
                                ByteArrayOutputStream out = new ByteArrayOutputStream();
                                bm.compress(Bitmap.CompressFormat.PNG, 100, out);
                                bm.recycle();
                                if (!Sealed.seal(c, file(c, id, p), out.toByteArray())) throw new IOException("not sealed");
                                pages++;
                            }
                        }
                    }
                    return pages == 0 ? null : new JSONObject().put("id", id).put("kind", "pdf").put("pages", pages).put("name", nameOf(c, uri)).toString();
                } finally { tmp.delete(); }
            }
            byte[] raw;
            try (InputStream in = cr.openInputStream(uri)) { if (in == null) return null; raw = Sealed.bytes(in, MOST); }
            byte[] keep = kept(raw) ? raw : jpeg(c, uri);   // PNG, JPEG, WebP and GIF as they are; anything else (HEIC) as a JPEG
            if (keep == null || !Sealed.seal(c, file(c, id, 0), keep)) return null;
            return new JSONObject().put("id", id).put("kind", "pic").put("pages", 1).put("name", nameOf(c, uri)).toString();
        } catch (IOException | JSONException | RuntimeException | OutOfMemoryError e) {   // 3.3: a page or photo too big to draw: not kept, rather than the app closing
            drop(c, id);
            return null;
        }
    }

    private static boolean kept(byte[] b) {
        if (b.length < 12) return false;
        if ((b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return true;
        if ((b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8) return true;
        if (b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return true;
        return b[0] == 'G' && b[1] == 'I' && b[2] == 'F';
    }

    private static byte[] jpeg(Context c, Uri uri) throws IOException {
        Bitmap bm = ImageDecoder.decodeBitmap(ImageDecoder.createSource(c.getContentResolver(), uri), (d, info, src) -> {
            int w = info.getSize().getWidth(), h = info.getSize().getHeight(), big = Math.max(w, h);
            if (big > 3000) d.setTargetSize(Math.round(w * 3000f / big), Math.round(h * 3000f / big));
            d.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
        });
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        bm.compress(Bitmap.CompressFormat.JPEG, 94, out);
        bm.recycle();
        return out.toByteArray();
    }

    private static String nameOf(Context c, Uri uri) {
        try (android.database.Cursor k = c.getContentResolver().query(uri, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (k != null && k.moveToFirst() && !k.isNull(0)) { String n = k.getString(0); return n.length() > 80 ? n.substring(0, 80) : n; }
        } catch (RuntimeException ignored) { }
        return "";
    }

    /** A page's picture, opened (for the page that shows it), or null. */
    static byte[] page(Context c, String id, int page) { File f = file(c, id, page); return f == null ? null : Sealed.open(c, f); }

    static String typeOf(byte[] b) {
        if (b.length > 3 && (b[0] & 0xFF) == 0x89 && b[1] == 'P') return "image/png";
        if (b.length > 2 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8) return "image/jpeg";
        if (b.length > 11 && b[0] == 'R' && b[8] == 'W') return "image/webp";
        if (b.length > 2 && b[0] == 'G' && b[1] == 'I') return "image/gif";
        return "application/octet-stream";
    }

    /** Takes a ticket's pictures back out. */
    static boolean drop(Context c, String id) {
        boolean ok = true;
        for (int p = 0; p < PAGES; p++) { File f = file(c, id, p); if (f != null && f.exists()) ok &= f.delete(); }
        return ok;
    }
}

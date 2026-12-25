package app.blackmoor.familyevents;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/** 2.1: the calendar file of a Share or an Invite, handed to the app it's shared with. Read only, one folder in the app's cache,
 *  and only to an app the share grants it to (the provider isn't exported). Files older than a day are cleared on the next share. */
public final class Files extends ContentProvider {
    static final String AUTH = "app.blackmoor.familyevents.files";

    static File dir(Context c) { File d = new File(c.getCacheDir(), "share"); if (!d.isDirectory() && !d.mkdirs()) return c.getCacheDir(); return d; }

    /** Writes the file and gives its address. The name keeps letters, digits, spaces, dots, dashes and apostrophes (2.13.2), and ends in .ics */
    static Uri write(Context c, String name, String body) throws IOException {
        File d = dir(c);
        File[] old = d.listFiles();
        if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 86_400_000L && !f.delete()) f.deleteOnExit();
        String safe = name == null ? "" : name.replaceAll("[^\\p{L}\\p{N} ._\u2019-]", "").trim();
        if (safe.isEmpty() || safe.startsWith(".")) safe = "Event.ics";
        if (!safe.endsWith(".ics")) safe += ".ics";
        File f = new File(d, safe);
        try (FileOutputStream o = new FileOutputStream(f)) { o.write(body.getBytes(StandardCharsets.UTF_8)); }
        return new Uri.Builder().scheme("content").authority(AUTH).appendPath(safe).build();
    }

    private File fileOf(Uri u) {
        Context c = getContext(); String n = u.getLastPathSegment();
        if (c == null || n == null || n.contains("/") || n.startsWith(".")) return null;
        File f = new File(dir(c), n);
        return f.isFile() ? f : null;
    }

    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "text/calendar"; }

    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        File f = fileOf(u);
        if (f == null || !"r".equals(mode)) throw new FileNotFoundException("not shared");
        return ParcelFileDescriptor.open(f, ParcelFileDescriptor.MODE_READ_ONLY);
    }

    /** What apps ask a shared file: its name and size */
    @Override public Cursor query(Uri u, String[] cols, String sel, String[] args, String sort) {
        File f = fileOf(u); if (f == null) return null;
        String[] c = cols != null ? cols : new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor m = new MatrixCursor(c, 1); Object[] row = new Object[c.length];
        for (int i = 0; i < c.length; i++) row[i] = OpenableColumns.DISPLAY_NAME.equals(c[i]) ? f.getName() : OpenableColumns.SIZE.equals(c[i]) ? (Object) f.length() : null;
        m.addRow(row);
        return m;
    }

    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}

package app.little.milestones;

import android.content.Context;
import android.util.AtomicFile;
import android.util.Log;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/** Keeps the app's values in one file. Each save is whole or not at all, also when the phone goes off in the middle of it. */
final class Store {
    private static Store one;
    private final AtomicFile file;
    private final ExecutorService line = Executors.newSingleThreadExecutor();   // one after the other, never on the screen's thread

    private Store(Context c) { file = new AtomicFile(new File(c.getFilesDir(), "state.json")); }

    static synchronized Store of(Context c) { return one != null ? one : (one = new Store(c.getApplicationContext())); }

    String read() {
        try { return line.submit(this::readNow).get(4, TimeUnit.SECONDS); }
        catch (Exception e) { Log.e("Store", "read", e); return ""; }
    }

    private String readNow() {
        try { return new String(file.readFully(), StandardCharsets.UTF_8); }
        catch (FileNotFoundException e) { return ""; }
        catch (IOException e) { Log.e("Store", "read", e); return ""; }
    }

    void write(String text) {
        line.execute(() -> {
            FileOutputStream out = null;
            try { out = file.startWrite(); out.write(text.getBytes(StandardCharsets.UTF_8)); file.finishWrite(out); }
            catch (IOException e) { Log.e("Store", "write", e); if (out != null) file.failWrite(out); }
        });
    }

    /** Waits until all saves are on the disk, half a second at most. */
    void flush() {
        try { line.submit(() -> { }).get(500, TimeUnit.MILLISECONDS); }
        catch (Exception e) { Log.w("Store", "flush", e); }
    }
}

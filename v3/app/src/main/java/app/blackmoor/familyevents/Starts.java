package app.blackmoor.familyevents;

import android.app.ActivityManager;
import android.app.ApplicationExitInfo;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.webkit.WebView;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * 3.8: HOW THE APP STARTED, AS THE PHONE SAW IT, for Settings, About, How it started (beside the page's own record, boot.js). His report
 * after the update to 3.6: it didn't open, or took very long, from the icon and the widget alike. So each screen writes down when it was
 * made and from where (the icon, the widget…), when its page said ready, or that it hadn't after 20 s (MainActivity's watchdog), the
 * trouble message and Start again, each time its page's renderer went (crashed, or Android took it back, and the phone's memory then),
 * and when the app closed itself for that; the app's own crashes (a short stack, kept before Android shows its own report); the widget's
 * refresh losing its renderer; and Android's own word on why the app last ended (not responding, a crash, low memory). The last 5 of
 * each, in preferences of their own. Times, Android's words and the code's names only: nothing of his.
 */
final class Starts {
    private static final String P = "starts";
    private static final int KEEP = 5;
    private static volatile boolean watching;
    /** ApplicationExitInfo's reasons, by number (REASON_UNKNOWN 0 … REASON_PACKAGE_UPDATED 16) */
    private static final String[] WHY = {"unknown", "it ended itself", "a signal", "low memory", "a crash", "a crash in native code", "not responding",
            "it couldn't start", "a permission changed", "it used too much", "stopped by hand (force stop, or swiped away)", "stopped by hand", "something it needs ended",
            "another reason", "frozen", "the app's state changed", "an update"};

    private Starts() { }

    private static SharedPreferences prefs(Context c) { return c.getApplicationContext().getSharedPreferences(P, Context.MODE_PRIVATE); }
    private static JSONArray list(SharedPreferences p, String k) { try { return new JSONArray(p.getString(k, "[]")); } catch (JSONException e) { return new JSONArray(); } }
    private static void keep(SharedPreferences p, String k, JSONArray a, boolean now) {
        JSONArray out = new JSONArray();
        for (int i = Math.max(0, a.length() - KEEP); i < a.length(); i++) out.put(a.opt(i));
        SharedPreferences.Editor e = p.edit().putString(k, out.toString());
        if (now) e.commit(); else e.apply();   // at once (commit) only for a crash: Android ends the app right after it
    }
    private static JSONObject screenOf(JSONArray a, long at) {
        for (int i = a.length() - 1; i >= 0; i--) { JSONObject o = a.optJSONObject(i); if (o != null && o.optLong("at") == at) return o; }
        return null;
    }

    /** A screen made (at: the phone's clock), and from where: icon, widget, notification, countdown, shortcut, share, link, calendar,
     *  again (Start again), back (Android made it again), other */
    static synchronized void screen(Context c, long at, String from) {
        SharedPreferences p = prefs(c); JSONArray a = list(p, "screens");
        try { a.put(new JSONObject().put("at", at).put("from", from)); } catch (JSONException ignored) { }
        keep(p, "screens", a, false);
    }

    /** One more thing about the screen made at {at}: ready, late, unresp or box (ms after it was made), closed (1) */
    static synchronized void mark(Context c, long at, String key, long value) {
        SharedPreferences p = prefs(c); JSONArray a = list(p, "screens"); JSONObject o = screenOf(a, at);
        if (o == null) return;
        try { o.put(key, value); } catch (JSONException ignored) { }
        keep(p, "screens", a, false);
    }

    /** The phone's memory now, in MB: free, of all, and whether Android counts it as low */
    static JSONObject memory(Context c) {
        JSONObject o = new JSONObject();
        try {
            ActivityManager am = c.getSystemService(ActivityManager.class);
            ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(m);
            o.put("free", m.availMem >> 20).put("total", m.totalMem >> 20).put("low", m.lowMemory);
        } catch (RuntimeException | JSONException ignored) { }
        return o;
    }

    /** A page's renderer went: crashed, or Android took it back (its priority then), with the phone's memory. at: the screen's, and after:
     *  how long after it was made; at 0: the widget's refresh */
    static synchronized void gone(Context c, long at, long after, boolean crash, int prio) {
        SharedPreferences p = prefs(c); JSONObject g = memory(c);
        try { g.put("crash", crash).put("prio", prio); if (at > 0) g.put("after", after); else g.put("at", System.currentTimeMillis()); } catch (JSONException ignored) { }
        if (at <= 0) { JSONArray a = list(p, "bg"); a.put(g); keep(p, "bg", a, false); return; }
        JSONArray a = list(p, "screens"); JSONObject o = screenOf(a, at);
        if (o == null) return;
        JSONArray L = o.optJSONArray("gone");
        if (L == null) L = new JSONArray();
        if (L.length() < KEEP) L.put(g);
        try { o.put("gone", L); } catch (JSONException ignored) { }
        keep(p, "screens", a, false);
    }

    /** The app's own crashes: a short stack is kept at once (Android is about to end the app), then Android's own handling, as before */
    static void watch(Context c) {
        synchronized (Starts.class) { if (watching) return; watching = true; }
        final Context a = c.getApplicationContext();
        final Thread.UncaughtExceptionHandler was = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            try { crash(a, t, e); } catch (Throwable ignored) { }
            if (was != null) was.uncaughtException(t, e);
            else { android.os.Process.killProcess(android.os.Process.myPid()); System.exit(10); }
        });
    }
    private static String line(Throwable e) {
        String m = e.getMessage();
        return e.getClass().getName() + (m == null ? "" : ": " + (m.length() > 160 ? m.substring(0, 160) + "…" : m));
    }
    private static void crash(Context c, Thread t, Throwable e) throws JSONException {
        StringBuilder s = new StringBuilder(line(e));
        StackTraceElement[] st = e.getStackTrace();
        for (int i = 0; i < Math.min(8, st.length); i++) s.append("\n at ").append(st[i].getClassName().replace("app.blackmoor.familyevents.", "")).append('.').append(st[i].getMethodName()).append('(').append(st[i].getFileName()).append(':').append(st[i].getLineNumber()).append(')');
        Throwable root = e;
        for (int i = 0; i < 8 && root.getCause() != null && root.getCause() != root; i++) root = root.getCause();
        if (root != e) s.append("\nCaused by: ").append(line(root));
        JSONObject o = new JSONObject().put("at", System.currentTimeMillis()).put("thread", t.getName()).put("stack", s.toString());
        synchronized (Starts.class) { SharedPreferences p = prefs(c); JSONArray a = list(p, "crashes"); a.put(o); keep(p, "crashes", a, true); }
    }

    /** All of it, for the page (A.startInfo): the phone's Android and WebView, the screens, the widget's refresh, the crashes, Android's
     *  reasons the app last ended (since the last Clear), and the memory now */
    static String info(Context c) {
        JSONObject o = new JSONObject();
        try {
            SharedPreferences p = prefs(c);
            o.put("android", Build.VERSION.RELEASE).put("sdk", Build.VERSION.SDK_INT).put("app", c.getString(R.string.version));
            PackageInfo w = WebView.getCurrentWebViewPackage();
            if (w != null) o.put("webview", w.versionName);
            synchronized (Starts.class) { o.put("screens", list(p, "screens")).put("bg", list(p, "bg")).put("crashes", list(p, "crashes")); }
            o.put("exits", exits(c, p.getLong("cleared", 0))).put("mem", memory(c));
        } catch (JSONException | RuntimeException ignored) { }
        return o.toString();
    }
    private static JSONArray exits(Context c, long since) {
        JSONArray a = new JSONArray();
        try {
            for (ApplicationExitInfo x : c.getSystemService(ActivityManager.class).getHistoricalProcessExitReasons(null, 0, KEEP)) {
                if (x.getTimestamp() <= since) continue;
                int r = x.getReason(); String d = x.getDescription();
                a.put(new JSONObject().put("at", x.getTimestamp()).put("why", r >= 0 && r < WHY.length ? WHY[r] : "reason " + r)
                        .put("say", d == null ? "" : d.length() > 160 ? d.substring(0, 160) + "…" : d).put("front", x.getImportance() <= ActivityManager.RunningAppProcessInfo.IMPORTANCE_VISIBLE));
            }
        } catch (RuntimeException | JSONException ignored) { }
        return a;
    }

    /** Clear these (How it started): its own records go; Android's reasons from before now aren't shown again */
    static synchronized void clear(Context c) { prefs(c).edit().clear().putLong("cleared", System.currentTimeMillis()).apply(); }
}

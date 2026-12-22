package app.blackmoor.familyevents;

import android.Manifest;
import android.content.ContentUris;
import android.content.Context;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * What the app reaches beyond its own page, for the screen and for the widget's refresh in the background alike:
 * the four sites (nothing else), the phone's calendar (read only, never sent anywhere), and the app's own files.
 */
final class Sites {
    static final String HOST = "appassets.androidplatform.net", PAGE = "https://" + HOST + "/index.html";
    static final Set<String> SITES = Set.of("lexfun4kids.com", "lexpublib.libnet.info", "api.open-meteo.com", "en.wikipedia.org");
    static final ExecutorService NET = Executors.newFixedThreadPool(4);
    private static final int MOST = 3 << 20;   // 3 MB a reply at most
    /** Test builds only: a stand-in for the sites on the test machine (http://127.0.0.1:port), from the test's start. */
    static volatile String testBase;

    private Sites() { }

    static final class Reply {
        final int status;   // 0: no reply came
        final String body;
        Reply(int status, String body) { this.status = status; this.body = body; }
    }

    static String agent(Context c) { return WebSettings.getDefaultUserAgent(c) + " LexFamilyEvents/" + c.getString(R.string.version); }

    /** A JavaScript call that hands the page a reply: its number, the status and the text. */
    static String answer(int id, int status, String body) { return "window.FEnative&&FEnative.net(" + id + "," + status + "," + JSONObject.quote(body == null ? "" : body) + ")"; }

    private static String read(InputStream in) throws IOException {
        try (InputStream s = in; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[16384];
            for (int n; (n = s.read(b)) > 0; ) { out.write(b, 0, n); if (out.size() > MOST) throw new IOException("too long"); }
            return out.toString(StandardCharsets.UTF_8.name());
        }
    }

    /** A site's reply: https, one of the app's sites only, also after a redirect. */
    static Reply fetch(String address, String agent) {
        HttpURLConnection c = null;
        try {
            URL u = new URL(address);
            if (!"https".equals(u.getProtocol()) || !SITES.contains(u.getHost())) throw new IOException("not one of the app's sites");
            String base = testBase;
            URL to = base == null ? u : new URL(base + "/" + u.getHost() + u.getFile());
            c = (HttpURLConnection) to.openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(25000);
            c.setRequestProperty("User-Agent", agent);
            c.setRequestProperty("Accept-Language", "en-US,en;q=0.9");
            int code = c.getResponseCode();
            URL end = c.getURL();
            if (base == null && (!"https".equals(end.getProtocol()) || !SITES.contains(end.getHost()))) throw new IOException("sent to another site");
            InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
            return new Reply(code, in == null ? "" : read(in));
        } catch (Exception e) {
            return new Reply(0, e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage()));
        } finally {
            if (c != null) c.disconnect();
        }
    }

    static boolean calendarOk(Context c) { return c.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED; }

    /** His calendar from one moment to another, as the page reads it; the widget keeps a fingerprint, to see later whether it changed. */
    static String calendar(Context ctx, long from, long to) throws JSONException {
        String s = read(ctx, from, to);
        ctx.getSharedPreferences("widget", Context.MODE_PRIVATE).edit().putLong("calFrom", from).putLong("calTo", to).putInt("calHash", s.hashCode()).apply();
        return s;
    }

    /** Has his calendar changed since the page last read it, or is it a new day? Then the widget's news is out of date. */
    static boolean calendarChanged(Context ctx, long today0) {
        if (!calendarOk(ctx)) return false;
        android.content.SharedPreferences p = ctx.getSharedPreferences("widget", Context.MODE_PRIVATE);
        long from = p.getLong("calFrom", 0), to = p.getLong("calTo", 0);
        if (from == 0) return false;
        if (from != today0) return true;
        try { return read(ctx, from, to).hashCode() != p.getInt("calHash", 0); } catch (Exception e) { return false; }
    }

    /** His calendar from one moment to another: busy times and their names. */
    private static String read(Context ctx, long from, long to) throws JSONException {
        Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon();
        ContentUris.appendId(b, from);
        ContentUris.appendId(b, to);
        String[] cols = {CalendarContract.Instances.BEGIN, CalendarContract.Instances.END, CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.TITLE,
                CalendarContract.Instances.AVAILABILITY, CalendarContract.Instances.SELF_ATTENDEE_STATUS, CalendarContract.Instances.STATUS, CalendarContract.Instances.EVENT_ID};
        java.util.Set<String> ours = CalWrite.ours(ctx);   // 1.16: the app's own plans aren't other things in his day
        JSONArray out = new JSONArray();
        try (Cursor c = ctx.getContentResolver().query(b.build(), cols, CalendarContract.Instances.VISIBLE + "=1", null, CalendarContract.Instances.BEGIN + " ASC")) {
            while (c != null && c.moveToNext() && out.length() < 3000) {
                if (c.getInt(5) == CalendarContract.Attendees.ATTENDEE_STATUS_DECLINED || c.getInt(6) == CalendarContract.Events.STATUS_CANCELED || ours.contains(String.valueOf(c.getLong(7)))) continue;
                JSONObject o = new JSONObject();
                o.put("begin", c.getLong(0));
                o.put("end", c.isNull(1) ? 0 : c.getLong(1));
                o.put("allDay", c.getInt(2) == 1);
                o.put("title", c.isNull(3) ? "" : c.getString(3));
                o.put("avail", c.getInt(4));
                out.put(o);
            }
        }
        return out.toString();
    }

    /** The app's own files, out of the APK. Anything else on the app's own address is not there. */
    static WebResourceResponse asset(Context c, WebResourceRequest r) {
        if (!HOST.equals(r.getUrl().getHost())) return null;
        String p = r.getUrl().getPath();
        if (p != null && !p.contains("..")) {
            String f = p.equals("/") ? "index.html" : p.substring(1);
            try { return new WebResourceResponse(type(f), "UTF-8", c.getAssets().open(f)); }
            catch (IOException ignored) { }
        }
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not here", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private static String type(String f) {
        if (f.endsWith(".html")) return "text/html";
        if (f.endsWith(".css")) return "text/css";
        if (f.endsWith(".js")) return "text/javascript";
        if (f.endsWith(".svg")) return "image/svg+xml";
        if (f.endsWith(".woff2")) return "font/woff2";   // 2.0: the display font
        if (f.endsWith(".webp")) return "image/webp";   // 2.0: the painted sky
        if (f.endsWith(".png")) return "image/png";
        if (f.endsWith(".jpg")) return "image/jpeg";
        return "text/plain";
    }
}

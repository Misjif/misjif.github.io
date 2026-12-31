package app.blackmoor.familyevents;

import android.Manifest;
import android.content.ContentUris;
import android.content.Context;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.location.Address;
import android.location.Geocoder;
import android.os.Build;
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
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * What the app reaches beyond its own page, for the screen and for the widget's refresh in the background alike:
 * the four sites, a page he shares to the app, his own event sources (2.6), the phone's calendar (read only, never sent anywhere),
 * and the app's own files.
 */
final class Sites {
    static final String HOST = "appassets.androidplatform.net", PAGE = "https://" + HOST + "/index.html";
    static final Set<String> SITES = Set.of("lexfun4kids.com", "lexpublib.libnet.info", "api.open-meteo.com", "en.wikipedia.org", "overpass-api.de");   // 2.12: parking near a plan, from OpenStreetMap
    /** 3.16: his calendar has a lane of its own: behind eight slow sites it could wait half a minute */
    static final ExecutorService CAL = Executors.newSingleThreadExecutor();
    static final ExecutorService NET = Executors.newFixedThreadPool(8);   // 2.7: eight, so his own slow sites can't hold up the built-in ones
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

    private static String read(InputStream in) throws IOException { return read(in, MOST); }
    private static String read(InputStream in, int most) throws IOException {
        try (InputStream s = in; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[16384];
            for (int n; (n = s.read(b)) > 0; ) { out.write(b, 0, n); if (out.size() > most) throw new IOException("too long"); }
            return out.toString(StandardCharsets.UTF_8.name());
        }
    }

    /** A site's reply: https, one of the app's sites only, also after a redirect. Each redirect is looked at before it's followed (four at
     *  most), so a site off the list is never even asked. Test builds send the sites to the stand-in, like fetchLinkInfo() */
    static Reply fetch(String address, String agent) {
        HttpURLConnection c = null;
        try {
            URL u = new URL(address);
            if (!onList(u)) throw new IOException("not one of the app's sites");
            String base = testBase;
            for (int hop = 0; ; hop++) {
                URL to = base == null ? u : new URL(base + "/" + u.getHost() + u.getFile());
                c = (HttpURLConnection) to.openConnection();
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(15000);
                c.setReadTimeout(25000);
                c.setRequestProperty("User-Agent", agentFor(u, agent));
                c.setRequestProperty("Accept-Language", "en-US,en;q=0.9");
                int code = c.getResponseCode();
                String loc = code >= 300 && code < 400 ? c.getHeaderField("Location") : null;
                if (loc != null) {
                    c.disconnect(); c = null;
                    if (hop >= 4) throw new IOException("too many redirects");
                    String next = new URL(to, loc).toString();
                    if (base != null && next.startsWith(base + "/")) next = "https://" + next.substring(base.length() + 1);   // the stand-in's address, as the site's own
                    u = new URL(next);
                    if (!onList(u)) throw new IOException("sent to another site");
                    continue;
                }
                InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                return new Reply(code, in == null ? "" : read(in));
            }
        } catch (Exception e) {
            return new Reply(0, e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage()));
        } finally {
            if (c != null) c.disconnect();
        }
    }
    private static boolean onList(URL u) { return "https".equals(u.getProtocol()) && SITES.contains(u.getHost()); }

    /** 3.6: the map server (OpenStreetMap's Overpass) is run by volunteers and asks apps to name themselves, so it gets the app's own name,
     *  as the map tiles do, not the browser's. The version comes from the agent: it ends with "LexFamilyEvents/" and the version */
    static String agentFor(URL u, String agent) {
        if (!"overpass-api.de".equals(u.getHost())) return agent;
        int i = agent == null ? -1 : agent.lastIndexOf("LexFamilyEvents/");
        return (i >= 0 ? agent.substring(i).trim() : "LexFamilyEvents") + " (Android app; +https://github.com/Misjif/misjif.github.io)";
    }

    /** 2.3: a page he shared to the app ("Add from a link"): any https site, as he chose it, read once. Redirects stay on https.
     *  2.13 (23 Dec 20:08: "all it did was nothing at all ... Just seemed to auto fail"): the answer says what happened, so the
     *  page can say it in words: where it ended, after how many redirects, and why it stopped: a sign-in page (Facebook and Instagram
     *  show most posts and events only to people signed in), a Google Maps route (its stops are in its own address, so that page isn't
     *  fetched at all), the site's refusal, too many redirects, too big, or no answer. Test builds send the test's own sites to the
     *  stand-in, like fetch() does */
    static JSONObject fetchLinkInfo(String address, String agent) {
        JSONObject o = new JSONObject();
        HttpURLConnection c = null;
        int hops = 0;
        String at = address == null ? "" : address;
        try {
            URL u = new URL(address);
            if (!"https".equals(u.getProtocol()) || u.getHost().isEmpty()) throw new IOException("not a web page");
            String base = testBase;
            URL to = base != null && SITES.contains(u.getHost()) ? new URL(base + "/" + u.getHost() + u.getFile()) : u;
            for (; ; hops++) {
                c = (HttpURLConnection) to.openConnection();
                c.setInstanceFollowRedirects(false); c.setConnectTimeout(15000); c.setReadTimeout(25000);
                c.setRequestProperty("User-Agent", agent); c.setRequestProperty("Accept", "text/html,application/xhtml+xml"); c.setRequestProperty("Accept-Language", "en-US,en;q=0.9");
                int code = c.getResponseCode();
                if (code >= 300 && code < 400) {
                    String loc = c.getHeaderField("Location"); c.disconnect(); c = null;
                    if (loc == null) throw new IOException("no address");
                    URL next = new URL(to, loc);
                    at = base != null && next.toString().startsWith(base + "/") ? "https://" + next.toString().substring(base.length() + 1) : next.toString();   // as he'd see it, not the stand-in's
                    if (ROUTE.matcher(at).find()) return o.put("s", 200).put("u", at).put("why", "route").put("n", hops + 1);
                    if (LOGIN.matcher(at).find()) return o.put("s", code).put("u", at).put("why", "login").put("n", hops + 1);
                    if (hops >= 7) return o.put("s", code).put("u", at).put("why", "loop").put("n", hops + 1);
                    if (!"https".equals(next.getProtocol()) && (base == null || !next.toString().startsWith(base))) throw new IOException("sent off https");
                    to = next;
                    continue;
                }
                InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                String body = in == null ? "" : read(in);
                o.put("s", code).put("u", at).put("n", hops);
                if (code >= 200 && code < 300) o.put("b", body);
                else o.put("why", "http").put("e", body.length() > 160 ? body.substring(0, 160) : body);
                return o;
            }
        } catch (Exception e) {
            String m = e.getMessage() == null ? "" : e.getMessage();
            try { o.put("s", 0).put("u", at).put("n", hops).put("why", "too long".equals(m) ? "big" : "net").put("e", e.getClass().getSimpleName() + (m.isEmpty() ? "" : ": " + (m.length() > 160 ? m.substring(0, 160) : m))); } catch (JSONException ignored) { }
            return o;
        } finally {
            if (c != null) c.disconnect();
        }
    }
    /** 2.13: a Google Maps route (its stops are in its address); a sign-in page (Google's accounts, or a /login, /checkpoint ... path) */
    private static final java.util.regex.Pattern ROUTE = java.util.regex.Pattern.compile("^https://(?:www\\.|maps\\.)?google\\.[a-z.]{2,8}/maps/dir/", java.util.regex.Pattern.CASE_INSENSITIVE),
            LOGIN = java.util.regex.Pattern.compile("^https?://(?:accounts\\.google\\.[a-z.]{2,8}/|[^/?#]+/(?:[^?#]*/)?(?:login|log_in|signin|sign_in|checkpoint)(?:[/.?#]|$))", java.util.regex.Pattern.CASE_INSENSITIVE);

    /** 2.6: one of his own event sources (a calendar feed, an events page, an event system's feed): any https site he added, read on
     *  each refresh, here and in the background. Redirects stay on https. A big calendar feed loses its past one-off events first
     *  (Feeds.trim). Test builds send the test's own sites, and made-up ".test" sites, to the stand-in */
    static Reply fetchSource(String address, String agent) {
        HttpURLConnection c = null;
        try {
            URL u = new URL(address);
            if (!"https".equals(u.getProtocol()) || u.getHost().isEmpty()) throw new IOException("not a web page");
            String base = testBase;
            URL to = base != null && (SITES.contains(u.getHost()) || u.getHost().endsWith(".test")) ? new URL(base + "/" + u.getHost() + u.getFile()) : u;
            for (int hop = 0; ; hop++) {
                c = (HttpURLConnection) to.openConnection();
                c.setInstanceFollowRedirects(false); c.setConnectTimeout(15000); c.setReadTimeout(25000);
                c.setRequestProperty("User-Agent", agent); c.setRequestProperty("Accept", "text/calendar, application/json;q=0.9, text/html;q=0.8, */*;q=0.5"); c.setRequestProperty("Accept-Language", "en-US,en;q=0.9");
                int code = c.getResponseCode();
                if (code >= 300 && code < 400 && hop < 5) {
                    String loc = c.getHeaderField("Location"); c.disconnect(); c = null;
                    if (loc == null) throw new IOException("no address");
                    to = new URL(to, loc);
                    if (!"https".equals(to.getProtocol()) && (base == null || !to.toString().startsWith(base))) throw new IOException("sent off https");
                    continue;
                }
                InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                if (in == null) return new Reply(code, "");
                String body = Feeds.trim(read(in, 12 << 20), Feeds.cutoff());
                if (body.length() > MOST) throw new IOException("too long");
                return new Reply(code, body);
            }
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
                CalendarContract.Instances.AVAILABILITY, CalendarContract.Instances.SELF_ATTENDEE_STATUS, CalendarContract.Instances.STATUS, CalendarContract.Instances.EVENT_ID,
                CalendarContract.Instances.CUSTOM_APP_PACKAGE, CalendarContract.Instances.DESCRIPTION};
        java.util.Set<String> ours = CalWrite.ours(ctx);   // 1.16: the app's own plans aren't other things in his day
        String me = ctx.getPackageName();
        JSONArray out = new JSONArray();
        try (Cursor c = ctx.getContentResolver().query(b.build(), cols, CalendarContract.Instances.VISIBLE + "=1", null, CalendarContract.Instances.BEGIN + " ASC")) {
            while (c != null && c.moveToNext() && out.length() < 3000) {
                if (c.getInt(5) == CalendarContract.Attendees.ATTENDEE_STATUS_DECLINED || c.getInt(6) == CalendarContract.Events.STATUS_CANCELED || ours.contains(String.valueOf(c.getLong(7)))) continue;
                // also the app's own entries it no longer has the ids of (a new install, Clear everything): its name on them, or its line first
                if (me.equals(c.getString(8)) || (!c.isNull(9) && CalWrite.marked(c.getString(9)))) continue;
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
        if (p != null && p.startsWith("/tiles/")) return tile(c, p);   // 2.3: the map's pictures
        if (p != null && p.startsWith("/photo/") && p.endsWith(".jpg")) {   // 2.5: Our year's photos, from the folder never backed up
            File f = Photos.file(c, p.substring(7, p.length() - 4));
            if (f == null || !f.isFile()) return gone();
            try { return new WebResourceResponse("image/jpeg", null, 200, "OK", Collections.singletonMap("Cache-Control", "max-age=31536000"), new FileInputStream(f)); } catch (IOException e) { return gone(); }
        }
        if (p != null && p.startsWith("/tix/")) {   // 2.12: a saved ticket's picture, opened from its sealed file; never kept by the page's cache
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("/tix/([0-9a-f]{16})-(\\d{1,2})").matcher(p);
            byte[] b = m.matches() ? Tix.page(c, m.group(1), Integer.parseInt(m.group(2))) : null;
            return b == null ? gone() : new WebResourceResponse(Tix.typeOf(b), null, 200, "OK", Collections.singletonMap("Cache-Control", "no-store"), new ByteArrayInputStream(b));
        }
        if (p != null && p.startsWith("/appicon/") && p.endsWith(".png")) {   // 2.4: an app's icon, for Settings' list of what the widget opens
            byte[] b = Taps.icon(c, p.substring(9, p.length() - 4));
            return b == null ? gone() : new WebResourceResponse("image/png", null, 200, "OK", Collections.singletonMap("Cache-Control", "max-age=86400"), new ByteArrayInputStream(b));
        }
        if (p != null && !p.contains("..")) {
            String f = p.equals("/") ? "index.html" : p.substring(1);
            try { return new WebResourceResponse(type(f), "UTF-8", c.getAssets().open(f)); }
            catch (IOException ignored) { }
        }
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not here", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    // 2.3: THE MAP's pictures are OpenStreetMap's tiles, under its rules (operations.osmfoundation.org/policies/tiles): the phone
    // fetches them as this app, by its own name and with no Referer, 2 at a time, and only those the map shows (no prefetch, nothing
    // for offline use). Each is kept at least a week, longer if the server says so. Test builds take them from the stand-in
    private static final Pattern TILE = Pattern.compile("/tiles/(\\d{1,2})/(\\d{1,6})/(\\d{1,6})\\.png");
    private static final Semaphore TILES = new Semaphore(2);
    private static final long WEEK = 7L * 24 * 3600 * 1000;

    static WebResourceResponse tile(Context c, String p) {
        Matcher m = TILE.matcher(p);
        if (!m.matches()) return gone();
        int z = Integer.parseInt(m.group(1)); long x = Long.parseLong(m.group(2)), y = Long.parseLong(m.group(3));
        if (z < 3 || z > 17 || x >= (1L << z) || y >= (1L << z)) return gone();
        File f = new File(c.getCacheDir(), "tiles/" + z + "/" + x + "/" + y + ".png");
        long now = System.currentTimeMillis();
        if (!f.isFile() || f.lastModified() + WEEK < now) {   // its date says when it was fetched (or later, if the server allows longer)
            long[] keep = { WEEK };
            byte[] b = fetchTile(c, z, x, y, keep);
            if (b != null) {
                File dir = f.getParentFile(), part = new File(dir, y + ".part");
                if (dir != null && (dir.isDirectory() || dir.mkdirs())) {
                    try (FileOutputStream out = new FileOutputStream(part)) { out.write(b); }
                    catch (IOException e) { part.delete(); }
                    if (part.isFile() && part.renameTo(f)) f.setLastModified(now + keep[0] - WEEK);
                }
                if (!f.isFile()) return new WebResourceResponse("image/png", null, 200, "OK", Collections.singletonMap("Cache-Control", "max-age=86400"), new ByteArrayInputStream(b));
            }
        }
        if (!f.isFile()) return gone();   // nothing yet, and no answer: the map leaves that square empty
        try { return new WebResourceResponse("image/png", null, 200, "OK", Collections.singletonMap("Cache-Control", "max-age=86400"), new FileInputStream(f)); }
        catch (IOException e) { return gone(); }
    }

    private static byte[] fetchTile(Context c, int z, long x, long y, long[] keep) {
        String base = testBase;
        String address = (base == null ? "https://tile.openstreetmap.org" : base + "/tile.openstreetmap.org") + "/" + z + "/" + x + "/" + y + ".png";
        try { TILES.acquire(); } catch (InterruptedException e) { Thread.currentThread().interrupt(); return null; }
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(address).openConnection();
            h.setConnectTimeout(10000); h.setReadTimeout(15000);
            h.setRequestProperty("User-Agent", "LexFamilyEvents/" + c.getString(R.string.version) + " (Android app; +https://github.com/Misjif/misjif.github.io)");
            if (h.getResponseCode() != 200) return null;
            Matcher age = Pattern.compile("max-age=(\\d+)").matcher(String.valueOf(h.getHeaderField("Cache-Control")));
            if (age.find()) keep[0] = Math.max(WEEK, Math.min(Long.parseLong(age.group(1)) * 1000, 90L * 24 * 3600 * 1000));
            try (InputStream in = h.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] b = new byte[16384];
                for (int n; (n = in.read(b)) > 0; ) { out.write(b, 0, n); if (out.size() > (1 << 20)) return null; }
                return out.size() > 0 ? out.toByteArray() : null;
            }
        } catch (Exception e) {
            return null;
        } finally {
            if (h != null) h.disconnect();
            TILES.release();
        }
    }

    /** Old pictures out: past 60 days, and the oldest first once they pass 40 MB (Android may also clear the cache itself). */
    static void pruneTiles(Context c) {
        File root = new File(c.getCacheDir(), "tiles");
        List<File> all = new ArrayList<>(); walk(root, all);
        long cut = System.currentTimeMillis() - 60L * 24 * 3600 * 1000, size = 0;
        all.sort((a, b) -> Long.compare(a.lastModified(), b.lastModified()));
        List<File> kept = new ArrayList<>();
        for (File f : all) { if (f.lastModified() < cut || f.getName().endsWith(".part")) f.delete(); else { kept.add(f); size += f.length(); } }
        if (size > 40L << 20) for (File f : kept) { size -= f.length(); f.delete(); if (size <= 30L << 20) break; }
    }

    private static void walk(File d, List<File> out) {
        File[] in = d.listFiles(); if (in == null) return;
        for (File f : in) { if (f.isDirectory()) walk(f, out); else out.add(f); }
    }

    private static WebResourceResponse gone() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not here", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    /** 2.3: an address as a point for the map, by the phone's own Geocoder (the one Maps uses). Only a street or a named place counts:
     *  a bare "Lexington, KY" would put a pin downtown. "[lat,lon]"; "" when it isn't found; null when nobody answered (asked again later).
     *  Test builds ask the stand-in. Only the address goes: never where he is */
    static String geocode(Context c, String q) {
        String base = testBase;
        if (base != null) {
            HttpURLConnection h = null;
            try {
                h = (HttpURLConnection) new URL(base + "/geo?q=" + Uri.encode(q)).openConnection();
                h.setConnectTimeout(5000); h.setReadTimeout(8000);
                int code = h.getResponseCode();
                if (code == 404) return "";
                return code == 200 ? read(h.getInputStream()) : null;
            } catch (IOException e) { return null; } finally { if (h != null) h.disconnect(); }
        }
        if (!Geocoder.isPresent()) return null;
        Geocoder g = new Geocoder(c, Locale.US);
        List<Address> got;
        try { got = find(g, q); } catch (IOException | IllegalArgumentException e) { return null; }
        if (got == null) return null;
        for (Address a : got) {
            String n = a.getFeatureName();
            boolean place = a.getThoroughfare() != null || n != null && !n.equals(a.getLocality()) && !n.equals(a.getSubAdminArea()) && !n.equals(a.getAdminArea()) && !n.equals(a.getPostalCode()) && !n.equals(a.getCountryName());
            if (place && a.hasLatitude() && a.hasLongitude()) return String.format(Locale.US, "[%.5f,%.5f]", a.getLatitude(), a.getLongitude());
        }
        return "";
    }

    /** Kentucky and around it (Cincinnati, Louisville) first; the address's own city and state still decide */
    private static List<Address> find(Geocoder g, String q) throws IOException {
        if (Build.VERSION.SDK_INT >= 33) {
            CountDownLatch done = new CountDownLatch(1);
            List<Address> out = new ArrayList<>(); boolean[] failed = { false };
            g.getFromLocationName(q, 3, 36.4, -89.6, 39.3, -81.9, new Geocoder.GeocodeListener() {
                @Override public void onGeocode(List<Address> list) { out.addAll(list); done.countDown(); }
                @Override public void onError(String why) { failed[0] = true; done.countDown(); }
            });
            try { if (!done.await(12, TimeUnit.SECONDS)) return null; } catch (InterruptedException e) { Thread.currentThread().interrupt(); return null; }
            return failed[0] ? null : out;
        }
        return findOld(g, q);
    }

    @SuppressWarnings("deprecation")
    private static List<Address> findOld(Geocoder g, String q) throws IOException { return g.getFromLocationName(q, 3, 36.4, -89.6, 39.3, -81.9); }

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

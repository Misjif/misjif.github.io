package app.blackmoor.familyevents;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.location.Address;
import android.location.Geocoder;
import android.location.Location;
import android.location.LocationManager;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Consumer;

/**
 * 1.17: "How was it?" only after he leaves. The app hands over today's and tomorrow's outings with their places. From 15 minutes
 * before each one's start until 3 hours after its end, about every 10 minutes, the phone's location is checked against the place
 * (Android's own geocoder turns the address into a point). Seen there, then away after the start: a notification asks how it was, and the app
 * asks on Today too. Needs location "all the time"; without it nothing is checked, and nothing is asked. The location stays on the phone.
 * 3.3: the checks come on time (exact alarms, when Android lets the app), and work with Approximate location too (see check).
 */
public class Leave extends BroadcastReceiver {
    static final String CHECK = "app.blackmoor.familyevents.LEAVE_CHECK";
    private static final String TAG = "Leave";
    private static final long MIN = 60_000L, STEP = 10 * MIN, EARLY = 15 * MIN, AFTER = 3 * 3_600_000L;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("leave", Context.MODE_PRIVATE); }

    private static boolean has(Context c, String p) { return c.checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
    static boolean where(Context c) { return has(c, Manifest.permission.ACCESS_FINE_LOCATION) || has(c, Manifest.permission.ACCESS_COARSE_LOCATION); }
    static boolean allowed(Context c) { return where(c) && has(c, Manifest.permission.ACCESS_BACKGROUND_LOCATION); }

    /** The app's outings: [{id, t (title), a (address), r (meters), s and e (start and end, ms)}], and lat/lng where known. Replaces
     *  the ones before, keeping each place's point; places without one are looked up (on the phone's geocoder), then checks are set. */
    static void set(Context c, String json) {
        JSONArray in;
        try { in = new JSONArray(json); } catch (JSONException e) { return; }
        JSONArray was = list(c);
        for (int i = 0; i < in.length(); i++) {
            JSONObject o = in.optJSONObject(i); if (o == null || o.has("lat")) continue;
            for (int j = 0; j < was.length(); j++) { JSONObject w = was.optJSONObject(j); if (w != null && w.optString("id").equals(o.optString("id")) && w.has("lat")) { try { o.put("lat", w.optDouble("lat")).put("lng", w.optDouble("lng")); } catch (JSONException ignored) { } } }
            String g = prefs(c).getString("geo:" + o.optString("a"), null);
            if (!o.has("lat") && g != null) { String[] p = g.split(","); try { o.put("lat", Double.parseDouble(p[0])).put("lng", Double.parseDouble(p[1])); } catch (RuntimeException | JSONException ignored) { } }
        }
        prefs(c).edit().putString("list", in.toString()).apply();
        schedule(c);
        Context app = c.getApplicationContext();
        Sites.NET.execute(() -> places(app));
    }

    /** "There" and "left" for the test build's look, and the list. */
    static String state(Context c) {
        JSONObject o = new JSONObject();
        try { o.put("list", list(c)); for (String k : prefs(c).getAll().keySet()) if (k.startsWith("there:") || k.startsWith("done:")) o.put(k, true); } catch (JSONException ignored) { }
        return o.toString();
    }

    private static JSONArray list(Context c) { try { return new JSONArray(prefs(c).getString("list", "[]")); } catch (JSONException e) { return new JSONArray(); } }

    /** Each outing's address, as a point on the map (once; kept by address). */
    private static void places(Context c) {
        if (!Geocoder.isPresent()) return;
        JSONArray L = list(c); boolean found = false;
        for (int i = 0; i < L.length(); i++) {
            JSONObject o = L.optJSONObject(i); if (o == null || o.has("lat") || o.optString("a").isEmpty()) continue;
            try {
                @SuppressWarnings("deprecation") List<Address> r = new Geocoder(c, Locale.US).getFromLocationName(o.optString("a"), 1);   // on its own thread
                if (r != null && !r.isEmpty()) {
                    double lat = r.get(0).getLatitude(), lng = r.get(0).getLongitude();
                    o.put("lat", lat).put("lng", lng); found = true;
                    prefs(c).edit().putString("geo:" + o.optString("a"), lat + "," + lng).apply();
                }
            } catch (Exception e) { Log.w(TAG, "no point for " + o.optString("a") + ": " + e); }
        }
        if (found) { prefs(c).edit().putString("list", L.toString()).apply(); schedule(c); }
    }

    /** The next check: 15 minutes before an outing starts, then every 10 minutes until 3 hours after it ends (or he has left). */
    static void schedule(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class); if (am == null) return;
        PendingIntent pi = PendingIntent.getBroadcast(c, 21, new Intent(c, Leave.class).setAction(CHECK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        long now = System.currentTimeMillis(), at = 0;
        JSONArray L = list(c);
        for (int i = 0; i < L.length(); i++) {
            JSONObject o = L.optJSONObject(i); if (o == null || !o.has("lat") || prefs(c).getBoolean("done:" + o.optString("id"), false)) continue;
            long s = o.optLong("s"), e = o.optLong("e"), t = now < s - EARLY ? s - EARLY : now < e + AFTER ? now + STEP : 0;
            if (t > 0 && (at == 0 || t < at)) at = t;
        }
        if (at > 0 && allowed(c)) Nudge.exact(am, at, pi); else am.cancel(pi);   // 3.3: exact when Android lets the app (inexact, one could come an hour late)
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (!CHECK.equals(i.getAction()) || !allowed(c)) return;
        PendingResult pr = goAsync();
        locate(c, l -> { try { if (l != null) check(c, l); schedule(c); } finally { pr.finish(); } });
    }

    /** Where the phone is now (fused, else GPS, else the network; 8 seconds at most), else its last place within 15 minutes. 3.6: also for
     *  "I'm here now" (his own parking spot, MainActivity.here), only with location allowed; the place goes to the page and nowhere else */
    static void locate(Context c, Consumer<Location> done) {
        LocationManager lm = c.getSystemService(LocationManager.class);
        AtomicBoolean once = new AtomicBoolean();
        Consumer<Location> fin = l -> { if (once.compareAndSet(false, true)) done.accept(l != null ? l : last(lm)); };
        if (lm == null) { fin.accept(null); return; }
        String prov = null;
        for (String p : new String[]{"fused", LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) { try { if (lm.isProviderEnabled(p)) { prov = p; break; } } catch (RuntimeException ignored) { } }
        if (prov == null) { fin.accept(null); return; }
        CancellationSignal cs = new CancellationSignal();
        new Handler(Looper.getMainLooper()).postDelayed(() -> { cs.cancel(); fin.accept(null); }, 8000);
        try { lm.getCurrentLocation(prov, cs, c.getMainExecutor(), fin); } catch (SecurityException | IllegalArgumentException e) { fin.accept(null); }
    }

    private static Location last(LocationManager lm) {
        Location best = null;
        if (lm == null) return null;
        for (String p : new String[]{"fused", LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER}) {
            try { Location l = lm.getLastKnownLocation(p); if (l != null && (best == null || l.getTime() > best.getTime())) best = l; } catch (SecurityException | IllegalArgumentException ignored) { }   // its callers check allowed() first
        }
        return best != null && System.currentTimeMillis() - best.getTime() < 15 * MIN ? best : null;
    }

    /** One look at where he is, for each outing on now: there (after it's about to start), or, having been there, away after it started.
     *  3.3: a rough fix (over 500 m, as Approximate location always is: about 2 km) counts too, by its own margin: there when the place is
     *  within it, away only when farther than it plus 500 m. Before, nothing was ever asked with Approximate location, while the checks ran on. */
    static void check(Context c, Location l) {
        long now = System.currentTimeMillis();
        float rough = l.hasAccuracy() && l.getAccuracy() > 500 ? l.getAccuracy() : 0;
        JSONArray L = list(c);
        for (int i = 0; i < L.length(); i++) {
            JSONObject o = L.optJSONObject(i); if (o == null || !o.has("lat")) continue;
            String id = o.optString("id"); long s = o.optLong("s"), e = o.optLong("e");
            if (prefs(c).getBoolean("done:" + id, false) || now < s - EARLY || now > e + AFTER) continue;
            float[] d = new float[1];
            Location.distanceBetween(l.getLatitude(), l.getLongitude(), o.optDouble("lat"), o.optDouble("lng"), d);
            int r = o.optInt("r", 200);
            if (d[0] <= r + rough) { if (now <= e + MIN * 60) prefs(c).edit().putBoolean("there:" + id, true).apply(); }
            else if (d[0] > (rough > 0 ? Math.max(r + 100, rough + 500) : r + 100) && now >= s && prefs(c).getBoolean("there:" + id, false)) left(c, o);
        }
    }

    /** He has left: once, a notification, and the app's own list to ask on Today. */
    private static void left(Context c, JSONObject o) {
        String id = o.optString("id");
        try {
            JSONArray q = new JSONArray(prefs(c).getString("left", "[]"));
            q.put(new JSONObject().put("p", id).put("at", System.currentTimeMillis()));
            prefs(c).edit().putString("left", q.toString()).putBoolean("done:" + id, true).apply();
            Nudge.show(c, new JSONObject().put("k", "left" + id).put("title", "How was " + o.optString("t") + "?").put("text", "Four quick answers, so it knows what to suggest.").put("page", "rate").put("rate", id));
        } catch (JSONException e) { Log.w(TAG, "left: " + e); }
    }

    /** The outings he has left, for the app to ask about (then cleared). */
    static String takeLeft(Context c) {
        String q = prefs(c).getString("left", "[]");
        prefs(c).edit().remove("left").apply();
        return q;
    }
}

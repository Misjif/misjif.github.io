package app.blackmoor.repairhq;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.format.DateFormat;
import android.util.ArrayMap;
import android.util.Log;
import android.util.SizeF;
import android.widget.RemoteViews;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Fix of the Day, the app's own Home screen widget: one easy fix and one easy upkeep job a day from this house's own
 * list, the weather's heads-up for the house, and how many easy fixes are left. A tick on the widget counts in the app
 * (the page takes it in the next time the app opens), and a fix done in the app shows on the widget. A tap on a job
 * opens it in the app itself.
 */
public class FixWidget extends AppWidgetProvider {
    static final String WEB = "https://misjif.github.io/repair-hq/";
    private static final String TAG = "FixWidget", ACT = "app.blackmoor.repairhq.WIDGET", DAY = "app.blackmoor.repairhq.WIDGET_DAY";
    /** Lexington, KY: the city, not the house. Kept in °C, mm, cm and km/h; shown in the phone's units. */
    private static final String WX = "https://api.open-meteo.com/v1/forecast?latitude=38.04&longitude=-84.5&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum,wind_gusts_10m_max&timezone=America%2FNew_York&forecast_days=3";
    private static final long MINUTE = 60_000L, HOUR = WidgetState.HOUR;
    private static final ExecutorService WORK = Executors.newSingleThreadExecutor();   // one thing at a time: taps, updates, the app's news
    private static final Object LOCK = new Object();
    private static volatile WidgetBook book;
    private static final AtomicLong ASKED = new AtomicLong(), DRAWN = new AtomicLong();   // drawings asked for, and asked for before the last one began

    @Override
    public void onReceive(Context context, Intent i) {
        String a = i.getAction();
        if (a == null) return;
        switch (a) {
            case AppWidgetManager.ACTION_APPWIDGET_UPDATE:
            case AppWidgetManager.ACTION_APPWIDGET_OPTIONS_CHANGED:
            case ACT:
            case DAY:
            case Intent.ACTION_TIME_CHANGED:
            case Intent.ACTION_TIMEZONE_CHANGED:
            case Intent.ACTION_LOCALE_CHANGED: {
                Context c = context.getApplicationContext();
                if (!ACT.equals(a)) ASKED.incrementAndGet();   // counted now, so that a burst of these shares one drawing
                PendingResult r = goAsync();
                WORK.execute(() -> {
                    try { handle(c, i); }
                    catch (RuntimeException e) { Log.w(TAG, "widget", e); }
                    finally { r.finish(); }
                });
                return;
            }
            default:
                super.onReceive(context, i);
        }
    }

    @Override
    public void onDisabled(Context c) { alarm(c, null, false); }

    private static void handle(Context c, Intent i) {
        String a = i.getAction();
        if (ACT.equals(a)) {
            Uri u = i.getData();
            String what = u == null ? "" : u.getSchemeSpecificPart(), verb = what, id = null;
            int s = what.indexOf('/');
            if (s >= 0) { verb = what.substring(0, s); id = what.substring(s + 1); if (id.isEmpty()) id = null; }
            if ("refresh".equals(verb)) { fetchWeather(c, true); renderAll(c); return; }
            perform(c, verb, id);
            renderAll(c);
            return;
        }
        if (DRAWN.get() < ASKED.get()) renderAll(c);
        if ((AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(a) || DAY.equals(a)) && fetchWeather(c, false)) renderAll(c);
    }

    /** A tap on the widget: tick or untick a job, another one, °F/°C. */
    private static void perform(Context c, String verb, String id) {
        WidgetBook b = book(c);
        if (b == null) return;
        ZoneId z = ZoneId.systemDefault();
        long day = LocalDate.now(z).toEpochDay();
        String now = Instant.ofEpochMilli(System.currentTimeMillis()).toString();
        synchronized (LOCK) {
            WidgetState.Store st = store(c);
            WidgetState w = WidgetState.load(st);
            boolean changed;
            switch (verb) {
                case "tick-fix": changed = w.tickFix(b, id, day, now); break;
                case "next-fix": changed = w.nextFix(b, id, day, z); break;
                case "tick-up": changed = w.tickUp(b, id, day, now, z); break;
                case "next-up": changed = w.nextUp(b, id, day, z); break;
                case "unit": w.switchUnit(phoneFahrenheit()); changed = true; break;
                default: changed = false;
            }
            if (changed) w.save(st);
        }
    }

    // ---------- drawing ----------

    /** Draws every copy of the widget soon; asks that come in while one waits are drawn by the same drawing. */
    static void renderSoon(Context c) {
        ASKED.incrementAndGet();
        WORK.execute(() -> {
            try { if (DRAWN.get() < ASKED.get()) renderAll(c); } catch (RuntimeException e) { Log.w(TAG, "widget", e); }
        });
    }

    /** Draws every placed copy of the widget, each at its own sizes, and sets the next look at midnight. */
    static void renderAll(Context c) {
        DRAWN.set(ASKED.get());
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, FixWidget.class));
        WidgetState w;
        synchronized (LOCK) { w = WidgetState.load(store(c)); }
        if (ids.length > 0) {
            WidgetBook b = book(c);
            if (b != null) for (int id : ids) {
                try { m.updateAppWidget(id, views(c, m.getAppWidgetOptions(id), b, w)); }
                catch (RuntimeException e) { Log.w(TAG, "widget " + id, e); }
            }
        }
        alarm(c, w, ids.length > 0);
    }

    /** One drawing for each size the launcher may show the widget at: Android 12 and newer say them all; before, upright and on its side. */
    @SuppressWarnings("deprecation")
    static RemoteViews views(Context c, Bundle o, WidgetBook b, WidgetState w) {
        if (Build.VERSION.SDK_INT >= 31) {
            ArrayList<SizeF> sizes = o == null ? null : o.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
            if (sizes != null && !sizes.isEmpty()) {
                Map<SizeF, RemoteViews> m = new ArrayMap<>();
                for (SizeF s : sizes) if (m.size() < 8 && !m.containsKey(s)) m.put(s, draw(c, b, w, s.getWidth(), s.getHeight()));
                return m.size() == 1 ? m.values().iterator().next() : new RemoteViews(m);
            }
        }
        int minW = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), maxW = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH),
                minH = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT), maxH = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        if (minW <= 0 || maxH <= 0) return draw(c, b, w, 374, 310);   // as it comes: 4 × 3
        return new RemoteViews(draw(c, b, w, maxW, minH), draw(c, b, w, minW, maxH));   // on its side, upright
    }

    static RemoteViews draw(Context c, WidgetBook b, WidgetState w, float width, float height) {
        ZoneId z = ZoneId.systemDefault();
        long now = System.currentTimeMillis(), day = Instant.ofEpochMilli(now).atZone(z).toLocalDate().toEpochDay();
        boolean phoneF = phoneFahrenheit();
        WidgetState.Today t = w.today(b, day, z);
        Locale loc = c.getResources().getConfiguration().getLocales().get(0);
        WidgetState.Sky sky = w.sky(day, now, z, loc, DateFormat.is24HourFormat(c), phoneF, usUnits());
        return new WidgetDraw(c, b, w, t, sky, w.fahrenheit(phoneF), width, height).draw();
    }

    static PendingIntent act(Context c, String verb, String id) {
        Intent i = new Intent(ACT, Uri.parse("repairhq-widget:" + verb + "/" + (id == null ? "" : id))).setClass(c, FixWidget.class);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** At the next midnight a new pick; and once the weather is 6 hours old, its age shows. Not exact: within 10 minutes is fine, and asleep it waits for the phone to wake. */
    private static void alarm(Context c, WidgetState w, boolean on) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am == null) return;
        PendingIntent pi = PendingIntent.getBroadcast(c, 0, new Intent(DAY).setClass(c, FixWidget.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        if (!on) { am.cancel(pi); return; }
        ZoneId z = ZoneId.systemDefault();
        long now = System.currentTimeMillis(), next = LocalDate.now(z).plusDays(1).atStartOfDay(z).toInstant().toEpochMilli() + 1000;
        long old = w == null || w.wx == null ? 0 : w.wx.optLong("at", 0) + 6 * HOUR + 1000;
        if (old > now && old < next) next = old;
        am.setWindow(AlarmManager.RTC, next, 10 * MINUTE, pi);
    }

    // ---------- what the widget knows ----------

    static WidgetBook book(Context c) {
        WidgetBook b = book;
        if (b != null) return b;
        try (InputStream in = c.getResources().openRawResource(R.raw.fix_catalog)) {
            byte[] all = read(in, 1 << 20);
            if (all == null) return null;
            b = new WidgetBook(new String(all, StandardCharsets.UTF_8));
            book = b;
            return b;
        } catch (IOException | JSONException | RuntimeException e) { Log.w(TAG, "catalog", e); return null; }
    }

    static WidgetState.Store store(Context c) {
        SharedPreferences p = c.getSharedPreferences("widget", Context.MODE_PRIVATE);
        SharedPreferences.Editor e = p.edit();
        return new WidgetState.Store() {
            @Override public String get(String key) { return p.getString(key, null); }
            @Override public void put(String key, String value) { if (value == null) e.remove(key); else e.putString(key, value); }
            @Override public void flush() { e.commit(); }
        };
    }

    /** The phone's own temperature unit: Android 14's regional setting if set, else by the country. */
    static boolean phoneFahrenheit() {
        Locale l = Locale.getDefault(Locale.Category.FORMAT);
        String mu = l.getUnicodeLocaleType("mu");
        if (mu != null) return mu.startsWith("fahrenhe");
        switch (l.getCountry()) {
            case "US": case "BS": case "BZ": case "KY": case "PW": case "LR": case "FM": case "MH": return true;
            default: return false;
        }
    }

    static boolean usUnits() {
        switch (Locale.getDefault(Locale.Category.FORMAT).getCountry()) {
            case "US": case "LR": case "MM": return true;
            default: return false;
        }
    }

    // ---------- the app's side (MainActivity's bridge for the page) ----------

    /** The page's progress after each change: done repairs and upkeep, and the last widget tick it took in. */
    static void fromApp(Context c, String json) {
        if (json == null || json.length() > 300_000) return;
        boolean changed;
        try {
            JSONObject o = new JSONObject(json);
            synchronized (LOCK) {
                WidgetState.Store st = store(c);
                WidgetState w = WidgetState.load(st);
                changed = w.fromApp(o);
                if (changed) w.save(st);
            }
        } catch (JSONException e) { return; }
        if (changed) renderSoon(c);
    }

    /** The ticks made on the widget, for the page to take in. */
    static String forApp(Context c) {
        synchronized (LOCK) { return WidgetState.load(store(c)).forApp(); }
    }

    // ---------- the weather ----------

    /** Asks Open-Meteo, if the weather is over 2 hours old (or a tap asks) and the last try was over 20 minutes ago. */
    private static boolean fetchWeather(Context c, boolean tapped) {
        long now = System.currentTimeMillis();
        synchronized (LOCK) {
            WidgetState.Store st = store(c);
            WidgetState w = WidgetState.load(st);
            long age = w.wx == null ? Long.MAX_VALUE : now - w.wx.optLong("at", 0);
            if (!tapped && (age < 2 * HOUR || now - w.wxTry < 20 * MINUTE)) return false;
            if (tapped && now - w.wxTry < 15_000) return false;   // twice in a row
            w.wxTry = now;
            w.save(st);
        }
        String body = get(WX);
        if (body == null) { try { Thread.sleep(2500); } catch (InterruptedException ignored) { } body = get(WX); }   // a phone just awake may need a moment for the network
        if (body == null) {
            synchronized (LOCK) {   // try again in 5 minutes rather than 20
                WidgetState.Store st = store(c);
                WidgetState w = WidgetState.load(st);
                w.wxTry = now - 15 * MINUTE;
                w.save(st);
            }
            return false;
        }
        JSONObject wx;
        try { wx = WidgetState.readWeather(body, now); } catch (JSONException e) { Log.w(TAG, "weather: " + e.getMessage()); return false; }
        synchronized (LOCK) {
            WidgetState.Store st = store(c);
            WidgetState w = WidgetState.load(st);
            w.wx = wx;
            w.save(st);
        }
        return true;
    }

    private static String get(String address) {
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(address).openConnection();
            h.setConnectTimeout(6000);
            h.setReadTimeout(6000);
            h.setRequestProperty("User-Agent", "BlackmoorRepairHQ (Android)");
            int code = h.getResponseCode();
            if (code != 200) { Log.w(TAG, "weather: HTTP " + code); return null; }
            try (InputStream in = h.getInputStream()) {
                byte[] all = read(in, 256 * 1024);
                return all == null ? null : new String(all, StandardCharsets.UTF_8);
            }
        } catch (IOException | RuntimeException e) {
            Log.w(TAG, "weather: " + e);
            return null;
        } finally {
            if (h != null) h.disconnect();
        }
    }

    private static byte[] read(InputStream in, int most) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        for (int n; (n = in.read(buf)) > 0; ) {
            o.write(buf, 0, n);
            if (o.size() > most) return null;
        }
        return o.toByteArray();
    }
}

package app.blackmoor.familyevents;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.app.SearchManager;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.AlarmClock;
import android.text.format.DateFormat;
import android.util.ArrayMap;
import android.util.Log;
import android.util.SizeF;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Family Events, the app's own Home screen widget: the day and its weather, the week's days, what is open for him, the weather's
 * risk at outdoor events, what clashes with his calendar, and what is coming up, as the app works it out. A tap on an event
 * opens it in the app; a day in the row shows that day; the app (or its refresh in the background) brings the news.
 */
public class EventsWidget extends AppWidgetProvider {
    static final String OPEN = "app.blackmoor.familyevents.OPEN";
    static final String TICK = "app.blackmoor.familyevents.TICK";   // 1.13: a redraw on an outing's day
    private static final String TAG = "EventsWidget", DAY = "app.blackmoor.familyevents.W_DAY", REFRESH = "app.blackmoor.familyevents.W_REFRESH", WEEK = "app.blackmoor.familyevents.W_WEEK", FILTER = "app.blackmoor.familyevents.W_FILTER", PICK = "app.blackmoor.familyevents.W_PICK", PREFS = "widget";
    private static final String MAIL = "app.blackmoor.familyevents.W_MAIL", SWAP = "app.blackmoor.familyevents.W_SWAP";   // 2.12: the emails' cover; two taps for another idea
    private static String filt = "all";   // the filter of the widget being drawn (FKEY); "all" is the day view
    // FILTERS: each lists what matches in the next 3 weeks, by date
    private static final String[] FKEY = {"all", "free", "tots", "saved", "away", "weekend", "k0", "k1", "k2", "k3", "k4", "k5"};
    private static final String[] FLAB = {"All", "Free", "Ages 0–3", "Saved", "Day trips", "Weekend", "Storytime", "Shows", "Holiday", "Make & learn", "Get moving", "Family fun"};
    private static final int[] PICKS = {R.id.p0, R.id.p1, R.id.p2, R.id.p3, R.id.p4, R.id.p5, R.id.p6, R.id.p7, R.id.p8, R.id.p9, R.id.p10, R.id.p11};
    private static final String[] ACT = {"", "low", "medium", "high"};
    static int fIndex(String f) { for (int k = 0; k < FKEY.length; k++) if (FKEY[k].equals(f)) return k; return 0; }
    static boolean fits(JSONObject e, String f) {
        if ("saved".equals(f)) return starOn(e);
        boolean away = e.optInt("tw") == 1;
        if ("away".equals(f)) return away;
        if (away) return false;   // day trips have their own filter
        if ("free".equals(f)) return e.optInt("f") == 1;
        if ("tots".equals(f)) return e.optInt("y") == 1;
        if ("weekend".equals(f)) return e.optInt("wk") == 1;
        return f.length() == 2 && f.charAt(0) == 'k' && e.optInt("k", -1) == f.charAt(1) - '0';
    }
    // STARS set on the widget show at once; the app takes them into Saved when it next opens (prefs "stars": id -> 1 or 0)
    private static JSONObject stars = new JSONObject();
    private static boolean starsHere = false;   // only on wide widgets with a scrolling list
    static boolean starOn(JSONObject e) { String id = e.optString("id"); return stars.has(id) ? stars.optInt(id) == 1 : e.optInt("sv") == 1; }
    static JSONObject starsOf(Context c) { try { return new JSONObject(prefs(c).getString("stars", "{}")); } catch (JSONException x) { return new JSONObject(); } }
    static void star(Context c, String id, boolean was) {
        JSONObject s = starsOf(c);
        try { s.put(id, was ? 0 : 1); } catch (JSONException ignored) { }
        prefs(c).edit().putString("stars", s.toString()).apply();
        updateAll(c);
    }
    static String takeStars(Context c) { String s = prefs(c).getString("stars", "{}"); prefs(c).edit().remove("stars").apply(); return s; }
    private static final ZoneId ZONE = ZoneId.of("America/New_York");
    private static final long HOUR = 3_600_000L, MIN = 60_000L;
    private static final int COMPACT = 0, TALL = 1, STRIP = 2, CARDS = 3, FULL = 4, TALLW = 5;   // 1.11: COMPACT the time and weather; STRIP and TALL the picks in a line each; CARDS and TALLW in two; FULL the day's events too
    private static final String[] SLOTS = {"book", "kid", "fam"};
    private static final int[] BADGE = {R.drawable.w_badge0, R.drawable.w_badge1, R.drawable.w_badge2, R.drawable.w_badge3, R.drawable.w_badge4, R.drawable.w_badge5};
    private static final int[] KICON = {R.drawable.wi_book, R.drawable.wi_ticket, R.drawable.wi_gift, R.drawable.wi_palette, R.drawable.wi_bolt, R.drawable.wi_users};
    private static final int[] LIGHT = {0xFF9CD1FF, 0xFFDDBFFF, 0xFFFFA599, 0xFF8CE0C3, 0xFFC6E584, 0xFFE6ECF8};
    private static final String[] KIND = {"Storytime", "Show", "Holiday event", "Make and learn", "Get moving", "Family fun"};
    private static final int GOLD = 0xFFFFC75A, SKY = 0xFF8ED8FF, ROSE = 0xFFFFA393, SOFT = 0xFFC6D5EE, ON_GOLD = 0xFF1A2142;
    private static final int IFFY = 0xFFFFE15A, RED = 0xFFFF7A7A, MINT = 0xFF8CE0C3;   // her work day: yellow inside the family window, red outside it
    private static final DateTimeFormatter SHORTDATE = DateTimeFormatter.ofPattern("EEE d", Locale.US);   // 2.11: "Wed 23", beside an outing on a narrow widget
    private static final DateTimeFormatter TITLE = DateTimeFormatter.ofPattern("EEE, MMM d", Locale.US), WD = DateTimeFormatter.ofPattern("EEE", Locale.US), SHORT = DateTimeFormatter.ofPattern("EEE d", Locale.US), LONG = DateTimeFormatter.ofPattern("EEEE, MMMM d", Locale.US);

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** The app's news: what the widget shows, as the app worked it out (temperatures in °C, the unit to show them in). */
    static void fromApp(Context c, String json) {
        prefs(c).edit().putString("model", json).putLong("got", System.currentTimeMillis()).remove("busy").apply();
        updateAll(c);
    }

    /** The weather now, from the small job between refreshes: into what the widget shows, then drawn again. */
    static void setNow(Context c, double t, String g, boolean light) {
        JSONObject m = model(c); if (m == null) return;
        try { m.put("now", new JSONObject().put("t", t).put("g", g).put("light", light).put("at", System.currentTimeMillis())); } catch (JSONException e) { return; }
        prefs(c).edit().putString("model", m.toString()).apply();
        updateAll(c);
    }

    /** The temperature now is older than 40 minutes (or there is none): time for the small weather job. */
    static boolean nowOld(Context c) {
        JSONObject m = model(c), now = m == null ? null : m.optJSONObject("now");
        return m != null && (now == null || System.currentTimeMillis() - now.optLong("at", 0) > 40 * 60_000L);
    }

    /** A refresh ended (or could not start): the refresh button lights again. */
    static void idle(Context c) {
        if (!prefs(c).contains("busy")) return;
        prefs(c).edit().remove("busy").apply();
        updateAll(c);
    }

    static void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, EventsWidget.class))) update(c, m, id);
        SmallWidgets.updateAll(c);   // 2.4: Next up redraws with it (and at the outing's ticks)
        tick(c);
    }

    /** 1.13: on an outing's day the widget is drawn again as the minutes pass, so "Leave in 25 min" stays true: when the minute
     *  changes in the last hour before leaving, every 5 minutes before that, then at the start and at the end. Not a wake-up alarm:
     *  it comes while the phone is in use, which is when the widget can be seen. */
    static void tick(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am == null) return;
        PendingIntent pi = PendingIntent.getBroadcast(c, 7, new Intent(c, EventsWidget.class).setAction(TICK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        JSONObject m = model(c), out = m == null ? null : m.optJSONObject("out");
        long now = System.currentTimeMillis(), at = 0;
        if (out != null && now < out.optLong("end")) {
            long leave = out.optLong("leave"), start = out.optLong("start");
            if (leave > now) { long left = leave - now, k = (left + MIN - 1) / MIN, step = left > HOUR ? 5 : 1; at = leave - Math.max(0, k - step) * MIN; }
            else if (start > now) at = start;
            else at = out.optLong("end");
        }
        if (at > now) am.set(AlarmManager.RTC, at, pi); else am.cancel(pi);
    }

    private static String inWords(long ms) { long m = (ms + MIN - 1) / MIN; return m >= 60 ? (m / 60) + " h" + (m % 60 > 0 ? " " + (m % 60) + " min" : "") : m + " min"; }

    /** 1.16: the date opens Nori (his family calendar app); without it, the Google Calendar app; without that, this app. */
    static PendingIntent nori(Context c) {
        PendingIntent mine = Taps.picked(c, "date", 9); if (mine != null) return mine;   // 2.4: his pick in Settings
        if ("app".equals(Taps.get(c, "date"))) return openApp(c, "date", null, -1, null);
        PackageManager pm = c.getPackageManager();
        Intent i = pm.getLaunchIntentForPackage("ai.domusnext.nori");
        if (i == null) i = pm.getLaunchIntentForPackage("com.google.android.calendar");
        if (i == null) return openApp(c, "date", null, -1, null);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 9, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** Opens the app on one of its pages (an outing, from the widget's outing line). */
    static PendingIntent openPage(Context c, String page) {
        Intent i = new Intent(c, MainActivity.class).setAction(OPEN).setData(Uri.parse("fe-open://page/" + Uri.encode(page))).putExtra("page", page).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** Events or weather older than 3 hours, from another day, or none yet: time for the refresh in the background. */
    static boolean stale(Context c) {
        JSONObject m = model(c);
        if (m == null) return true;
        long data = m.optLong("data", 0), now = System.currentTimeMillis();
        return now - data > 3 * HOUR || java.time.Instant.ofEpochMilli(data).atZone(ZONE).toLocalDate().toEpochDay() != LocalDate.now(ZONE).toEpochDay();
    }

    /** Every half hour (and when placed): the day's events that are over go. Old news, a new day or a change in his calendar
     *  bring a refresh in the background, which reads the calendar and the forecast again. */
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) update(c, m, id);
        tick(c);
        RefreshJob.keep(c);
        GmailSync.keep(c);   // 2.13: the widget's email straight from Gmail, if he signed in (kept across restarts too)
        if (stale(c) || Sites.calendarChanged(c, LocalDate.now(ZONE).atStartOfDay(ZONE).toInstant().toEpochMilli())) RefreshJob.now(c, false);
        if (nowOld(c)) RefreshJob.weatherNow(c);   // 1.11.1: the temperature now stays within the hour
    }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { update(c, m, id); }
    @Override public void onEnabled(Context c) { RefreshJob.keep(c); GmailSync.keep(c); }
    @Override public void onDisabled(Context c) { RefreshJob.stop(c); }
    @Override public void onDeleted(Context c, int[] ids) { SharedPreferences.Editor e = prefs(c).edit(); for (int id : ids) e.remove("sel." + id); e.apply(); }

    @Override
    public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        String a = i.getAction();
        if (TICK.equals(a)) { updateAll(c); return; }
        int id = i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (DAY.equals(a) && id != AppWidgetManager.INVALID_APPWIDGET_ID) { prefs(c).edit().putLong("sel." + id, i.getLongExtra("d", 0)).putString("filt." + id, "all").putBoolean("pick." + id, false).apply(); update(c, AppWidgetManager.getInstance(c), id); }   // a day: its full list
        else if (MAIL.equals(a)) {   // 2.12: the emails' cover: opened (a tap on it, or the corner button) or closed again (the corner)
            if (!i.hasExtra("open")) return;   // a tap on the cover that only keeps it closed (the corner opens it)
            boolean open = i.getBooleanExtra("open", false);
            MailListener.prefs(c).edit().putLong("openAt", open ? System.currentTimeMillis() : 0).apply();
            if (open) coverLater(c);
            updateAll(c);
        }
        else if (SWAP.equals(a)) {   // 2.12: two taps within a second at a pick's right: another idea; one tap only says "Again"
            String slot = i.getStringExtra("slot"), key = i.getStringExtra("key");
            if (slot == null || !slot.matches("book|kid|fam") || key == null || !key.matches("[\\w|: .'’&-]{1,200}")) return;
            SharedPreferences p = prefs(c);
            long now = SystemClock.elapsedRealtime(), last = p.getLong("tap." + slot, 0);
            android.util.Log.i("FEWidget", "tap " + slot + ": " + (now - last) + " ms since the last, " + swapBusy + " ms of it redrawing");
            // the second tap within a second of the first, less the time the widget spent redrawing in between (Android hands the
            // app its broadcasts one at a time, so a redraw holds the second tap back; the phone test found that)
            if (now - last - swapBusy <= 1000 && key.equals(p.getString("tapk." + slot, ""))) {
                String was = p.getString("wk." + slot, "");
                p.edit().remove("tap." + slot).remove("tapk." + slot).putString("wk." + slot, was.isEmpty() ? key : was + "\n" + key).apply();
                updateAll(c);
            } else {
                p.edit().putLong("tap." + slot, now).putString("tapk." + slot, key).apply();
                swapBusy = 0;
                Context app = c.getApplicationContext();
                android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
                h.postDelayed(() -> redrawTimed(app), 150);   // "Again", unless the second tap came first
                h.postDelayed(() -> { if (SystemClock.elapsedRealtime() - prefs(app).getLong("tap." + slot, 0) >= 1000) redrawTimed(app); }, 1150);   // and gone after its second
            }
        }
        else if (WEEK.equals(a)) {
            String slot = i.getStringExtra("slot"), key = i.getStringExtra("key");
            if (slot != null && slot.matches("book|kid|fam") && key != null && key.matches("[\\w|: .'’&-]{1,200}")) { String was = prefs(c).getString("wk." + slot, ""); prefs(c).edit().putString("wk." + slot, was.isEmpty() ? key : was + "\n" + key).apply(); }
            updateAll(c);
        }
        else if (PICK.equals(a) && id != AppWidgetManager.INVALID_APPWIDGET_ID) {   // the filter chip opens (or closes) the list of filters
            prefs(c).edit().putBoolean("pick." + id, !prefs(c).getBoolean("pick." + id, false)).apply();
            update(c, AppWidgetManager.getInstance(c), id);
        }
        else if (FILTER.equals(a) && id != AppWidgetManager.INVALID_APPWIDGET_ID) {   // a filter from that list
            long n = i.getLongExtra("d", 0);
            prefs(c).edit().putString("filt." + id, n >= 0 && n < FKEY.length ? FKEY[(int) n] : "all").putBoolean("pick." + id, false).apply();
            update(c, AppWidgetManager.getInstance(c), id);
        }
        else if (REFRESH.equals(a)) { prefs(c).edit().putLong("busy", System.currentTimeMillis()).apply(); RefreshJob.now(c, true); updateAll(c); }
    }

    static JSONObject model(Context c) {
        String s = prefs(c).getString("model", null);
        if (s == null) return null;
        try { return new JSONObject(s); } catch (JSONException e) { return null; }
    }

    static void update(Context c, AppWidgetManager m, int id) {
        try {
            JSONObject model = model(c);
            long today = LocalDate.now(ZONE).toEpochDay(), sel = today;   // 1.11: always today (the row of days is gone; the app has every day)
            if (model == null) { m.updateAppWidget(id, first(c)); return; }
            if (Build.VERSION.SDK_INT >= 31) {
                Map<SizeF, RemoteViews> map = new ArrayMap<>();
                map.put(new SizeF(100, 40), draw(c, model, id, sel, today, COMPACT, false));   // 2.5: from 40 high, so a 4 × 1 shorter than 80 (most phones) gets the wide one
                map.put(new SizeF(250, 40), draw(c, model, id, sel, today, COMPACT, true));
                map.put(new SizeF(100, 280), draw(c, model, id, sel, today, TALL, false));
                map.put(new SizeF(100, 400), draw(c, model, id, sel, today, TALLW, false));
                map.put(new SizeF(250, 180), draw(c, model, id, sel, today, STRIP, true));   // 4 × 2: the picks in one line each
                map.put(new SizeF(250, 300), draw(c, model, id, sel, today, CARDS, true));   // 4 × 3, as it comes: the time, the weather, the three picks
                map.put(new SizeF(250, 560), draw(c, model, id, sel, today, FULL, true));
                m.updateAppWidget(id, new RemoteViews(map));
            } else {
                Bundle o = m.getAppWidgetOptions(id);
                int w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250), h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 180);
                m.updateAppWidget(id, draw(c, model, id, sel, today, w >= 250 && h >= 560 ? FULL : w >= 250 && h >= 300 ? CARDS : w >= 250 && h >= 180 ? STRIP : h >= 400 ? TALLW : h >= 280 ? TALL : COMPACT, w >= 250));
            }
        } catch (Exception e) {
            Log.w(TAG, "drawing: " + e);
        }
    }

    private static RemoteViews first(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_loading);
        v.setOnClickPendingIntent(android.R.id.background, openApp(c, "first", null, -1, null));
        return v;
    }

    // 2.5: THE PAINTED SKY behind the widget: the app's own paintings (assets/sky), picked like the moving wallpaper's: the hour against
    // today's sunrise and sunset, and the weather now. Decoded small (half size, 16-bit) and kept while the picture is the same.
    private static String skyKey = null;
    private static Bitmap skyBmp = null;
    static String skyFile(JSONObject m) {
        int min = java.time.LocalTime.now(ZONE).getHour() * 60 + java.time.LocalTime.now(ZONE).getMinute(), rise = 455, set = 1035;
        String g = "partly";
        JSONArray days = m.optJSONArray("days"); long d0 = LocalDate.now(ZONE).toEpochDay();
        for (int i = 0; days != null && i < days.length(); i++) {
            JSONObject d = days.optJSONObject(i), x = d == null ? null : d.optJSONObject("x");
            if (d != null && d.optLong("d") == d0 && x != null) { if (x.optInt("rise") > 0) rise = x.optInt("rise"); if (x.optInt("set") > 0) set = x.optInt("set"); g = x.optString("g", g); }
        }
        JSONObject n = m.optJSONObject("now");
        if (n != null && Math.abs(System.currentTimeMillis() - n.optLong("at")) < 3 * HOUR && !n.optString("g").isEmpty()) g = n.optString("g");
        String phase = min < rise - 40 || min > set + 40 ? "night" : min < rise + 50 ? "dawn" : min > set - 70 ? "dusk" : "day";
        boolean night = "night".equals(phase), wet = "rain".equals(g) || "drizzle".equals(g) || "storm".equals(g);
        return "snow".equals(g) ? (night ? "snow-night" : "snow-day") : wet || "cloud".equals(g) || "fog".equals(g) ? (night ? "rain-night" : "rain-day") : phase + ("clear".equals(g) ? "-clear" : "-cloudy");
    }
    private static synchronized Bitmap sky(Context c, JSONObject m) {
        String f = skyFile(m);
        if (f.equals(skyKey) && skyBmp != null) return skyBmp;
        BitmapFactory.Options o = new BitmapFactory.Options(); o.inSampleSize = 2; o.inPreferredConfig = Bitmap.Config.RGB_565;
        try (java.io.InputStream in = c.getAssets().open("sky/" + f + ".webp")) { skyBmp = BitmapFactory.decodeStream(in, null, o); skyKey = f; }
        catch (java.io.IOException | RuntimeException e) { skyBmp = null; skyKey = null; }
        return skyBmp;
    }

    private static String deg(double t, boolean f) { return Math.round(f ? t * 1.8 + 32 : t) + "°"; }

    private static String hm(Context c, int n) {
        n = ((n % 1440) + 1440) % 1440;
        if (DateFormat.is24HourFormat(c)) return String.format(Locale.US, "%02d:%02d", n / 60, n % 60);
        return (n / 60 % 12 == 0 ? 12 : n / 60 % 12) + (n % 60 == 0 ? "" : String.format(Locale.US, ":%02d", n % 60)) + (n < 720 ? " AM" : " PM");
    }

    private static int sky(String g, boolean night) {
        switch (g) {
            case "clear": return night ? R.drawable.ws_clear_n : R.drawable.ws_clear;
            case "partly": return night ? R.drawable.ws_partly_n : R.drawable.ws_partly;
            case "fog": return R.drawable.ws_fog;
            case "drizzle": return R.drawable.ws_drizzle;
            case "rain": return R.drawable.ws_rain;
            case "snow": return R.drawable.ws_snow;
            case "storm": return R.drawable.ws_storm;
            default: return R.drawable.ws_cloud;
        }
    }


    private static JSONObject dayAt(JSONArray days, long d) {
        for (int k = 0; days != null && k < days.length(); k++) { JSONObject o = days.optJSONObject(k); if (o != null && o.optLong("d") == d) return o; }
        return null;
    }

    /** The day's events that are not over yet (all-day ones stay). */
    private static List<JSONObject> live(JSONObject day, String key, boolean today, int clock) {
        List<JSONObject> out = new ArrayList<>();
        JSONArray a = day == null ? null : day.optJSONArray(key);
        for (int k = 0; a != null && k < a.length(); k++) {
            JSONObject e = a.optJSONObject(k);
            if (e == null) continue;
            int s = e.optInt("a", -1), end = e.optInt("e", -1);
            if (today && s >= 0 && (end > s ? end : s + 60) <= clock) continue;
            out.add(e);
        }
        return out;
    }

    /** A broadcast to this widget: show a day, or refresh. Each its own PendingIntent. */
    private static PendingIntent mine(Context c, String action, int id, long d) {
        Intent i = new Intent(c, EventsWidget.class).setAction(action).setData(Uri.parse("fe-widget://" + id + "/" + action + "/" + d)).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).putExtra("d", d);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** The app, at a day (and a section opened there), or at one event. */
    static PendingIntent openApp(Context c, String key, String open, long day, String fold) {
        Intent i = new Intent(c, MainActivity.class).setAction(OPEN).setData(Uri.parse("fe-open://" + Uri.encode(key))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (open != null) i.putExtra("open", open);
        if (day >= 0) i.putExtra("day", day);
        if (fold != null) i.putExtra("fold", fold);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** The week's picks he turned down on the widget, for the app to take too: {"k": week, "book": [...], "kid": [...], "fam": [...]}. */
    static String weekSkips(Context c) {
        SharedPreferences p = prefs(c);
        try { JSONObject o = new JSONObject().put("k", p.getLong("wk.k", -1)); for (String s : SLOTS) { JSONArray a = new JSONArray(); for (String x : p.getString("wk." + s, "").split("\n")) if (!x.isEmpty()) a.put(x); o.put(s, a); } return o.toString(); }
        catch (JSONException e) { return "{}"; }
    }

    /** Another idea for one of the week's picks: this one is turned down. */

    private static final int[] MROW = { R.id.mr1, R.id.mr2, R.id.mr3 }, MFROM = { R.id.mf1, R.id.mf2, R.id.mf3 }, MSUBJ = { R.id.ms1, R.id.ms2, R.id.ms3 },
            MCROW = { R.id.mc1, R.id.mc2, R.id.mc3 }, MCFROM = { R.id.mcf1, R.id.mcf2, R.id.mcf3 }, MCSUBJ = { R.id.mcs1, R.id.mcs2, R.id.mcs3 };

    /** 2.12: THE EMAILS beside the picks: the newest one to three (his pick), under a cover that opens his way (a tap on it, the corner
     *  button, or a swipe up in a list) and comes back by itself. Short widgets give each email one line; taller ones two.
     *  2.12.2: the cover is there whether or not any email has come (Brian, 23 Dec: "its function needs to be solely tied to itself,
     *  not to any emails"): 2.12.1 drew it only over emails, so with none the swipe had nothing to slide to, a tap had no cover to open
     *  and the corner had no eye. It's clear now, the widget's own background with the envelope and how it opens on it ("the same as
     *  the background it covers so it blends in"); what's under it, the emails or "No new email yet", sits on the glass box. */
    private static void drawMail(Context c, RemoteViews v, int id, int size, boolean show, boolean bar) {
        v.setViewVisibility(R.id.mail, show ? View.VISIBLE : View.GONE);
        if (!show) return;
        SharedPreferences mp = MailListener.prefs(c);
        String how = mp.getString("how", "tap");
        int n = Math.max(1, Math.min(3, mp.getInt("n", 3))), auto = mp.getInt("auto", 1);
        long at = mp.getLong("openAt", 0), now = System.currentTimeMillis();
        // 2.13: emails come from Gmail itself once he signs in (GmailSync), or from the alerts with Android's OK; Google wanting him to
        // sign in again shows as that, in place of the emails (they'd be getting old)
        boolean gneed = GmailSync.needsSignIn(c), access = !gneed && (GmailSync.signedIn(c) || MailListener.allowed(c));
        boolean open = at > 0 && (auto <= 0 || now - at < auto * 60_000L), one = size == STRIP || size == TALL, corner = "corner".equals(how);
        JSONArray items = access ? MailListener.state(c).optJSONArray("items") : null;
        int count = items == null ? 0 : Math.min(n, items.length());
        if ("swipe".equals(how) && access && Build.VERSION.SDK_INT >= 31 && size != FULL) {   // a list of two pages, the cover first (Android 12 on, below the tallest size; else a tap)
            float hp = swipeHeight(c, id, size, bar);
            v.setViewVisibility(R.id.mrows, View.GONE); v.setViewVisibility(R.id.mcover, View.GONE); v.setViewVisibility(R.id.meye, View.GONE);
            v.setViewVisibility(R.id.mlist, View.VISIBLE);
            v.setViewLayoutHeight(R.id.mlist, hp, TypedValue.COMPLEX_UNIT_DIP);
            String pkg = c.getPackageName();
            RemoteViews.RemoteCollectionItems.Builder b = new RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(2);
            RemoteViews cov = new RemoteViews(pkg, R.layout.w_mailcov);
            cov.setViewLayoutHeight(R.id.mcrow, hp, TypedValue.COMPLEX_UNIT_DIP);
            cov.setTextViewText(R.id.mcrowt, "Swipe up to show");
            cov.setContentDescription(R.id.mcrow, "Emails, covered. Swipe up to show them.");
            b.addItem(1L, cov);
            RemoteViews card = new RemoteViews(pkg, R.layout.w_mailcard);   // the second page: the emails, or that none has come yet
            card.setViewLayoutHeight(R.id.mcard, hp, TypedValue.COMPLEX_UNIT_DIP);
            for (int k = 0; k < 3; k++) {
                JSONObject o = k < count ? items.optJSONObject(k) : null;
                card.setViewVisibility(MCROW[k], o == null && k > 0 ? View.GONE : View.VISIBLE);
                card.setInt(MCFROM[k], "setMaxLines", o == null ? 2 : 1);   // the host can reuse a page's views: set every time
                if (o == null) continue;
                String from = o.optString("f"), subj = o.optString("s");
                card.setTextViewText(MCFROM[k], one || hp < 84 ? from + " · " + subj : from);
                card.setTextViewText(MCSUBJ[k], subj);
                card.setViewVisibility(MCSUBJ[k], one || hp < 84 ? View.GONE : View.VISIBLE);
                card.setOnClickFillInIntent(MCROW[k], new Intent().setData(Uri.parse("fe-mail://" + k + "/" + Uri.encode(o.optString("k")))).putExtra("k", o.optString("k")));
                card.setContentDescription(MCROW[k], "Email from " + from + ": " + subj + ". Opens it.");
            }
            if (count == 0) {   // none yet: says so (on up to two lines, the box can be narrow), and a tap opens the email app
                card.setTextViewText(MCFROM[0], "No new email yet");
                card.setViewVisibility(MCSUBJ[0], View.GONE);
                card.setOnClickFillInIntent(MCROW[0], new Intent().setData(Uri.parse("fe-mail://app")));
                card.setContentDescription(MCROW[0], "No new email yet. Opens your email app.");
            }
            b.addItem(2L, card);
            v.setRemoteAdapter(R.id.mlist, b.build());
            v.setPendingIntentTemplate(R.id.mlist, PendingIntent.getActivity(c, 3, new Intent(c, MailOpen.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_MUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            // the widget can't tell when he swiped, so with "covers again" set it slides back to the cover at every redraw, and redraws
            // after his minutes while the phone is in use (an alarm that never wakes it)
            if (auto > 0) { v.setScrollPosition(R.id.mlist, 0); recoverLater(c, auto); }
            return;
        }
        v.setViewVisibility(R.id.mlist, View.GONE);
        for (int k = 0; k < 3; k++) {
            v.setViewVisibility(MROW[k], k < Math.max(1, count) ? View.VISIBLE : View.GONE);
            JSONObject o = k < count ? items.optJSONObject(k) : null;
            if (o == null) continue;
            String from = o.optString("f"), subj = o.optString("s");
            v.setTextViewText(MFROM[k], one ? from + " · " + subj : from);
            v.setTextViewText(MSUBJ[k], subj);
            v.setViewVisibility(MSUBJ[k], one ? View.GONE : View.VISIBLE);
            v.setOnClickPendingIntent(MROW[k], mailOpen(c, o.optString("k"), k));
            v.setContentDescription(MROW[k], "Email from " + from + ": " + subj + ". Opens it.");
        }
        v.setInt(R.id.mf1, "setMaxLines", count == 0 ? 2 : 1); v.setInt(R.id.ms1, "setMaxLines", count == 0 ? 2 : 1);   // 2.12.2: on a 4 × 2 the box's words have about 70 dp
        if (count == 0) {   // none yet (a tap opens the email app), or Android's switch for it isn't on (a tap opens the app's Settings for it)
            v.setTextViewText(R.id.mf1, access ? "No new email yet" : gneed ? "Sign in to Gmail again" : "Email is off");
            v.setTextViewText(R.id.ms1, access ? "" : gneed ? "Tap to sign in" : "Tap to turn it on");
            v.setViewVisibility(R.id.ms1, access ? View.GONE : View.VISIBLE);
            v.setOnClickPendingIntent(R.id.mr1, access ? mailApp(c) : openPage(c, "mail"));
            v.setContentDescription(R.id.mr1, access ? "No new email yet. Opens your email app." : gneed ? "Google asks you to sign in to Gmail again. Opens the app's email settings." : "Email is off. Opens the app to turn it on.");
        }
        boolean covered = !open && access;   // with Android's switch off there's nothing to hide, and the note to turn it on shows
        v.setViewVisibility(R.id.mcover, covered ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.mrows, covered ? View.INVISIBLE : View.VISIBLE);   // under the cover, not there at all: TalkBack can't read them either (the phone test found them in the screen's tree)
        if (covered) {
            v.setTextViewText(R.id.mcovt, corner ? "" : "Tap to show");
            v.setViewVisibility(R.id.mcovt, corner ? View.GONE : View.VISIBLE);
            v.setOnClickPendingIntent(R.id.mcover, mailCover(c, corner ? null : Boolean.TRUE));   // the cover takes the tap, so nothing under it opens
            v.setContentDescription(R.id.mcover, corner ? "Emails, covered. The corner button shows them." : "Emails, covered. Tap to show them.");
        }
        boolean eye = access && (open || corner);   // the corner button: always there in corner mode; with a tap, there to cover them again early
        v.setViewVisibility(R.id.meye, eye ? View.VISIBLE : View.GONE);
        if (eye) {
            v.setImageViewResource(R.id.meye, open ? R.drawable.wi_eyeoff : R.drawable.wi_eye);
            v.setOnClickPendingIntent(R.id.meye, mailCover(c, !open));
            v.setContentDescription(R.id.meye, open ? "Cover the emails" : "Show the emails");
        }
    }

    /** 2.12: how long the widget spent redrawing since a pick's first tap (taken off the time to its second) */
    private static volatile long swapBusy;
    private static void redrawTimed(Context c) { long t = SystemClock.elapsedRealtime(); updateAll(c); swapBusy += SystemClock.elapsedRealtime() - t; }

    /** 2.12: a tap at a pick's right (two within a second swap it) */
    private static PendingIntent swapTap(Context c, int id, String slot, String key) {
        Intent i = new Intent(c, EventsWidget.class).setAction(SWAP).setData(Uri.parse("fe-widget://" + id + "/swap/" + slot)).putExtra("slot", slot).putExtra("key", key);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** 2.12: open (or close) the emails' cover; with neither, a tap that only keeps it closed */
    private static PendingIntent mailCover(Context c, Boolean open) {
        Intent i = new Intent(c, EventsWidget.class).setAction(MAIL).setData(Uri.parse("fe-widget://mail/" + (open == null ? "stay" : open ? "open" : "close")));
        if (open != null) i.putExtra("open", (boolean) open);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** 2.12: one email on the widget: opens that email (MailOpen) */
    private static PendingIntent mailOpen(Context c, String key, int k) {
        Intent i = new Intent(c, MailOpen.class).setData(Uri.parse("fe-mail://" + k + "/" + Uri.encode(key))).putExtra("k", key).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** 2.12.2: the email app itself (MailOpen with no email to open), from "No new email yet" */
    private static PendingIntent mailApp(Context c) {
        Intent i = new Intent(c, MailOpen.class).setData(Uri.parse("fe-mail://app")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** 2.12.1: how tall the swipe list's pages are, so each is exactly one page of the list: the box beside the second and third picks,
     *  worked out from the widget's height (its exact size on Android 12 on) as the layout stacks it (12 + 8 dp of padding, the time
     *  and title, 68 dp at his text size, 6 dp, the striped bar if it shows, then the picks: the box is two thirds of them, less its
     *  3 + 3 dp), less 4 dp to sit inside the box whatever rounds. Measured on the test phone at 4 × 2 and 4 × 3. */
    private static float swipeHeight(Context c, int id, int size, boolean bar) {
        Bundle op = AppWidgetManager.getInstance(c).getAppWidgetOptions(id);
        float h = op == null ? 0 : op.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        if (op != null && Build.VERSION.SDK_INT >= 31) {   // the one of its sizes (upright, on its side) that this layout is for
            java.util.ArrayList<SizeF> L = op.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES, SizeF.class);
            if (L != null) for (SizeF z : L) { int k = z.getWidth() >= 250 && z.getHeight() >= 560 ? FULL : z.getWidth() >= 250 && z.getHeight() >= 300 ? CARDS : z.getWidth() >= 250 && z.getHeight() >= 180 ? STRIP : -1; if (k == size) { h = z.getHeight(); break; } }
        }
        float lo = size == CARDS ? 300 : 180, hi = size == CARDS ? 560 : 300;
        h = h <= 0 ? lo : Math.max(lo, Math.min(hi, h));
        float fs = c.getResources().getConfiguration().fontScale, picks = h - 26 - 68.3f * fs - (bar ? 32 : 0);
        return Math.max(40, (float) Math.floor(picks * 2 / 3 - 6 - 4));
    }

    /** 2.12.1: the swipe list goes back to its cover at the next redraw: one, his minutes from now, while the phone is in use */
    static void recoverLater(Context c, int auto) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am == null) return;
        PendingIntent pi = PendingIntent.getBroadcast(c, 9, new Intent(c, EventsWidget.class).setAction(TICK).setData(Uri.parse("fe-widget://mailswipe")), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        am.setWindow(AlarmManager.RTC, System.currentTimeMillis() + auto * 60_000L, 30_000, pi);
    }

    /** 2.12: the cover comes back by itself, about when his setting says (1, 5 or 15 minutes after it was opened) */
    static void coverLater(Context c) {
        int auto = MailListener.prefs(c).getInt("auto", 1);
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (auto <= 0 || am == null) return;
        PendingIntent pi = PendingIntent.getBroadcast(c, 8, new Intent(c, EventsWidget.class).setAction(TICK).setData(Uri.parse("fe-widget://mailcover")), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        am.setWindow(AlarmManager.RTC, System.currentTimeMillis() + auto * 60_000L, 20_000, pi);
    }

    /** The app, at a place from Ideas, on a day. */
    private static PendingIntent openPlace(Context c, String key, String idea, long day) {
        Intent i = new Intent(c, MainActivity.class).setAction(OPEN).setData(Uri.parse("fe-open://" + Uri.encode(key))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra("idea", idea).putExtra("day", day);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** The phone's own alarms (its Clock app), from a tap on the time. */
    /** The phone's own forecast: Pixel Weather where it's there, else a search for the weather (the Google app shows the forecast), else the app. */
    private static PendingIntent weather(Context c) {
        PendingIntent mine = Taps.picked(c, "wx", 7); if (mine != null) return mine;   // 2.4: his pick in Settings
        if ("app".equals(Taps.get(c, "wx"))) return openApp(c, "wx", null, LocalDate.now(ZONE).toEpochDay(), null);
        PackageManager pm = c.getPackageManager();
        Intent i = pm.getLaunchIntentForPackage("com.google.android.apps.weather");
        if (i == null) { Intent s = new Intent(Intent.ACTION_WEB_SEARCH).putExtra(SearchManager.QUERY, "weather"); if (s.resolveActivity(pm) != null) i = s; }
        if (i == null) return openApp(c, "wx", null, LocalDate.now(ZONE).toEpochDay(), null);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 7, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static PendingIntent alarms(Context c) {
        PendingIntent mine = Taps.picked(c, "clock", 2); if (mine != null) return mine;   // 2.4: his pick in Settings
        if ("app".equals(Taps.get(c, "clock"))) return openApp(c, "clock", null, -1, null);
        return PendingIntent.getActivity(c, 2, new Intent(AlarmClock.ACTION_SHOW_ALARMS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** What a tap in the list does: the event, or the day with a section opened. */
    private static final class Tap {
        final String open, fold; final long day;
        Tap(String open, long day, String fold) { this.open = open; this.day = day; this.fold = fold; }
        Intent fill() { Intent i = new Intent().setData(Uri.parse("fe-open://" + Uri.encode(open != null ? "e/" + open : "d/" + day + "/" + fold))); if (open != null) i.putExtra("open", open); else { i.putExtra("day", day); i.putExtra("fold", fold); } return i; }
    }

    private static RemoteViews head(Context c, String text, int icon, int tint, boolean go) {
        RemoteViews h = new RemoteViews(c.getPackageName(), R.layout.w_head_row);
        h.setImageViewResource(R.id.hicon, icon);
        h.setInt(R.id.hicon, "setColorFilter", tint);
        h.setTextViewText(R.id.htext, text);
        if (tint == IFFY) h.setTextColor(R.id.htext, IFFY);   // her work day's line is yellow; the rest keep the ink (red words don't read well on the widget's blue)
        else if (Build.VERSION.SDK_INT >= 31) h.setColorStateList(R.id.htext, "setTextColor", R.color.w_ink);
        h.setViewVisibility(R.id.hgo, go ? View.VISIBLE : View.GONE);   // every part set each time: the list reuses its rows
        h.setInt(R.id.hgo, "setColorFilter", SOFT);
        return h;
    }

    private static RemoteViews row(Context c, JSONObject e, boolean leaf, int tone) {
        RemoteViews r = new RemoteViews(c.getPackageName(), R.layout.w_row);
        boolean risk = tone == ROSE, iffy = tone == IFFY;
        int k = Math.max(0, Math.min(5, e.optInt("k", 5)));
        String m = e.optString("m"), s = e.optString("s"), t = e.optString("t"), meta;
        r.setInt(R.id.badge, "setBackgroundResource", BADGE[k]);
        r.setViewVisibility(R.id.icon, leaf ? View.GONE : View.VISIBLE);   // every part set each time: the list reuses its rows
        r.setViewVisibility(R.id.leaf, leaf ? View.VISIBLE : View.GONE);
        if (leaf) {
            String[] p = m.split(" · ", 2), when = p[0].split(" ");
            r.setTextViewText(R.id.lwd, when[0]);
            r.setTextViewText(R.id.ldn, when.length > 1 ? when[1] : "");
            meta = p.length > 1 ? p[1] : m;
        } else {
            r.setImageViewResource(R.id.icon, KICON[k]);
            r.setInt(R.id.icon, "setColorFilter", LIGHT[k]);
            meta = s.isEmpty() || iffy ? m : risk ? m.split(" · ", 2)[0] + " · " + s : s;
        }
        r.setTextViewText(R.id.t, t);
        r.setTextViewText(R.id.m, meta);
        r.setTextColor(R.id.m, risk ? ROSE : SOFT);
        String tail = iffy ? "Iffy" : e.optInt("n") == 1 ? "New" : e.optInt("f") == 1 && !risk && s.isEmpty() ? "Free" : "";
        r.setViewVisibility(R.id.tail, tail.isEmpty() ? View.GONE : View.VISIBLE);
        r.setTextViewText(R.id.tail, tail);
        r.setTextColor(R.id.tail, iffy ? IFFY : GOLD);
        // how active: a walking figure, sky (low), gold (medium) or rose (high)
        int ac = Math.max(0, Math.min(3, e.optInt("ac")));
        r.setViewVisibility(R.id.ract, ac > 0 ? View.VISIBLE : View.GONE);
        if (ac > 0) r.setInt(R.id.ract, "setColorFilter", ac == 1 ? SKY : ac == 2 ? GOLD : ROSE);
        // its star: saved here, and in the app's Saved once it opens
        String id = e.optString("id");
        boolean starred = starOn(e), canStar = starsHere && !id.isEmpty();
        r.setViewVisibility(R.id.star, canStar ? View.VISIBLE : View.GONE);
        if (canStar) {
            r.setImageViewResource(R.id.star, starred ? R.drawable.wi_star_on : R.drawable.wi_star);
            r.setInt(R.id.star, "setColorFilter", starred ? GOLD : SOFT);
            r.setContentDescription(R.id.star, (starred ? "Saved: " : "Save ") + t);
            r.setOnClickFillInIntent(R.id.star, new Intent().setData(Uri.parse("fe-open://s/" + Uri.encode(id) + "/" + (starred ? 1 : 0))).putExtra("star", id).putExtra("on", starred));
        }
        r.setContentDescription(R.id.row, t + ", " + meta + (tail.isEmpty() ? "" : ", " + tail.toLowerCase(Locale.US)) + ", " + KIND[k] + (ac > 0 ? ", " + ACT[ac] + " activity" : "") + (starred ? ", saved" : ""));
        return r;
    }

    private static RemoteViews draw(Context c, JSONObject model, int id, long sel, long today, int size, boolean wide) {
        String pkg = c.getPackageName();
        boolean full = size == FULL;   // from about 4 × 5: the day's events too, with their filter and stars
        RemoteViews v = new RemoteViews(pkg, full ? R.layout.w_root : R.layout.w_calm);
        Bitmap sky = model.optBoolean("sky", true) ? sky(c, model) : null;   // 2.5: the painted sky behind it, for the hour and the weather
        if (sky != null) {
            v.setImageViewBitmap(R.id.wsky, sky); v.setInt(R.id.wsky, "setImageAlpha", 225);   // see-through: a little of the wallpaper shows
            v.setViewVisibility(R.id.wsky, View.VISIBLE); v.setViewVisibility(R.id.wscrim, View.VISIBLE);
            v.setInt(android.R.id.background, "setBackgroundResource", R.drawable.w_bg_sky);
        }
        JSONArray days = model.optJSONArray("days");
        JSONObject day = dayAt(days, sel), x = day == null ? null : day.optJSONObject("x"), now = model.optJSONObject("now");
        boolean f = !"C".equals(model.optString("unit", "F")), isToday = sel == today;
        int clock = LocalTime.now(ZONE).toSecondOfDay() / 60;
        long age = System.currentTimeMillis() - model.optLong("data", 0);

        // THE HEAD (1.11, calm): the time and the temperature now, large; the day and the weather in one quiet line under them.
        // A tap on the time opens the phone's alarms, on the weather the phone's own forecast (Pixel Weather), elsewhere the app.
        String hol = day == null ? "" : day.optString("hol"), school = day == null ? "" : day.optString("school");
        String line = LocalDate.ofEpochDay(sel).format(TITLE) + (!hol.isEmpty() ? " · " + hol : wide && !school.isEmpty() ? " · " + school : "");
        if (age > 24 * HOUR) line += " · events from " + (age > 48 * HOUR ? (age / (24 * HOUR)) + " days ago" : "yesterday");
        v.setTextViewText(R.id.title, line);
        // 1.13: an outing today: "Leave in 25 min · Storytime", then "Time to leave", then "On now"; a tap opens it.
        // 2.11: beside the date, not in its place (Brian, 23 Dec 07:15: "I still want to see date and time and for it to open my preferred
        // calendar app"): the date keeps its tap (Nori, or his pick), the outing has its own. Narrow, the short date and just when
        JSONObject trip = isToday ? model.optJSONObject("out") : null;
        long ms = System.currentTimeMillis();
        boolean going = trip != null && ms < trip.optLong("end");
        String to = Taps.label(c, "date");
        if (going) {
            long leave = trip.optLong("leave"), start = trip.optLong("start");
            String when = leave == 0 && start == 0 ? "Today" : leave > ms + 30_000 ? "Leave in " + inWords(leave - ms) : start > ms ? "Time to leave" : "On now";
            String dateWords = LocalDate.ofEpochDay(sel).format(wide ? TITLE : SHORTDATE);
            v.setTextViewText(R.id.title2, dateWords);
            v.setOnClickPendingIntent(R.id.title2, nori(c));
            v.setContentDescription(R.id.title2, LocalDate.ofEpochDay(sel).format(TITLE) + ". Opens " + (to != null ? to : "your family calendar") + ".");
            v.setTextViewText(R.id.trip, wide ? when + " · " + trip.optString("t") : when);
            v.setOnClickPendingIntent(R.id.trip, openPage(c, "outing"));
            v.setContentDescription(R.id.trip, when + ", " + trip.optString("t") + ". Opens the outing.");
        } else { v.setOnClickPendingIntent(R.id.title, nori(c)); v.setContentDescription(R.id.title, line + ". Opens " + (to != null ? to : "your family calendar") + "."); }   // 1.16: the date opens Nori; 2.4: or his pick
        v.setViewVisibility(R.id.title, going ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.title2, going ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.trip, going ? View.VISIBLE : View.GONE);
        v.setOnClickPendingIntent(R.id.clock, alarms(c));
        // 2.0: the Time setting (the model's "clk"): like the phone, or always 12-hour or always 24-hour
        String clk = model.optString("clk", "auto");
        v.setCharSequence(R.id.clock, "setFormat12Hour", "24".equals(clk) ? "HH:mm" : "h:mm");
        v.setCharSequence(R.id.clock, "setFormat24Hour", "12".equals(clk) ? "h:mm" : "24".equals(clk) ? "HH:mm" : "H:mm");
        String temp, said;
        if (x != null) {
            boolean hasNow = isToday && now != null && now.has("t") && System.currentTimeMillis() - now.optLong("at", 0) < 3 * HOUR;   // an old reading isn't "now"
            v.setImageViewResource(R.id.sky, hasNow ? sky(now.optString("g", x.optString("g", "cloud")), !now.optBoolean("light", true)) : sky(x.optString("g", "cloud"), false));
            v.setViewVisibility(R.id.sky, View.VISIBLE);
            temp = deg(hasNow ? now.optDouble("t") : x.optDouble("hi"), f);
            boolean bigText = c.getResources().getConfiguration().fontScale >= 1.15f;   // 2.7.1: with big text the weather keeps its high and low, and the day's line keeps its words ("Winter break" was cut to "Wi…")
            v.setTextViewText(R.id.cond, (bigText || going ? "" : x.optString("short") + " · ") + deg(x.optDouble("hi"), f) + " / " + deg(x.optDouble("lo"), f));   // 2.11: with an outing beside the date, just the high and low
            said = (hasNow ? "Now " : "High ") + temp + ", " + x.optString("long") + ", high " + deg(x.optDouble("hi"), f) + ", low " + deg(x.optDouble("lo"), f) + ". ";
        } else {
            v.setViewVisibility(R.id.sky, View.GONE);
            temp = "–";
            v.setTextViewText(R.id.cond, going ? "" : "No forecast yet");
            said = "No forecast yet. ";
        }
        v.setTextViewText(R.id.temp, temp);
        if (!wide) {   // 1.18: two cells wide, the time and the temperature both fit whole (the temperature was cut off)
            int px = Math.round(4 * c.getResources().getDisplayMetrics().density);
            v.setTextViewTextSize(R.id.clock, TypedValue.COMPLEX_UNIT_SP, 26); v.setTextViewTextSize(R.id.temp, TypedValue.COMPLEX_UNIT_SP, 22);
            v.setViewPadding(R.id.wx, px, 0, px, 0);
            if (Build.VERSION.SDK_INT >= 31) { v.setViewLayoutWidth(R.id.sky, 22, TypedValue.COMPLEX_UNIT_DIP); v.setViewLayoutHeight(R.id.sky, 22, TypedValue.COMPLEX_UNIT_DIP); v.setViewLayoutMargin(R.id.temp, RemoteViews.MARGIN_START, 4, TypedValue.COMPLEX_UNIT_DIP); }
            else v.setViewVisibility(R.id.sky, View.GONE);   // Android 11 can't size it: the temperature keeps its room
        }
        v.setViewVisibility(R.id.hrow2, size == COMPACT && wide ? View.GONE : View.VISIBLE);   // a 4 × 1: just the time and the weather now
        v.setViewVisibility(R.id.cond, wide ? View.VISIBLE : View.GONE);   // narrow: the day alone under the time
        v.setOnClickPendingIntent(R.id.wx, weather(c));   // 1.11.1: the phone's own forecast (Pixel Weather)
        v.setContentDescription(R.id.wx, said + c.getString(R.string.widget_weather));
        v.setOnClickPendingIntent(R.id.head, openApp(c, "head/" + sel, null, sel, null));

        // THIS WEEK: three picks, each a mark, its name and one colored line (what kind and when; Book ahead's in its urgency color),
        // and a quiet refresh that turns that one down. Short widgets show one line each; the smallest, none
        JSONObject wk = model.optJSONObject("week");
        boolean picks = size != COMPACT, one = size == STRIP || size == TALL;
        v.removeAllViews(R.id.picks1); v.removeAllViews(R.id.picks);   // 2.12: the first pick across the width, the others beside the emails
        v.setViewVisibility(R.id.pcol, picks && wk != null ? View.VISIBLE : View.GONE);
        // 2.12: the newest emails, beside the second and third picks, when they're on (Settings, The widget's email). With them off,
        // every pick goes in the first column, as before
        boolean mail = picks && wk != null && wide && MailListener.on(c);
        int added = 0;
        v.setViewVisibility(R.id.pempty, picks && wk == null ? View.VISIBLE : View.GONE);
        if (picks && wk != null) {
            SharedPreferences p = prefs(c);
            if (p.getLong("wk.k", -1) != wk.optLong("k")) { SharedPreferences.Editor e = p.edit().putLong("wk.k", wk.optLong("k")); for (String sl : SLOTS) e.remove("wk." + sl); e.apply(); }   // a new week starts over
            JSONArray slots = wk.optJSONArray("slots");
            for (int k = 0; slots != null && k < slots.length(); k++) {
                JSONObject sl = slots.optJSONObject(k); if (sl == null) continue;
                String slot = sl.optString("s"), label = sl.optString("l"), no = "\n" + p.getString("wk." + slot, "") + "\n";
                JSONArray cands = sl.optJSONArray("c"); JSONObject o = null; int left = 0;
                for (int j = 0; cands != null && j < cands.length(); j++) { JSONObject cand = cands.optJSONObject(j); if (cand != null && !no.contains("\n" + cand.optString("k") + "\n")) { if (o == null) o = cand; left++; } }
                RemoteViews r = new RemoteViews(pkg, one ? R.layout.w_pick1 : R.layout.w_pick);
                int tint = "book".equals(slot) ? GOLD : "kid".equals(slot) ? SKY : MINT;
                if (o != null && o.has("u")) try { tint = android.graphics.Color.parseColor(o.optString("u")); } catch (IllegalArgumentException ignored) { }   // Book ahead: red, yellow, green or blue
                r.setImageViewResource(R.id.picon, "book".equals(slot) ? R.drawable.wi_ticket : "kid".equals(slot) ? R.drawable.wi_users : R.drawable.wi_sun);
                r.setInt(R.id.picon, "setColorFilter", tint);
                if (o == null) {
                    String none = cands == null || cands.length() == 0 ? ("book".equals(slot) ? "Nothing to book this week" : "Nothing fits this week") : "No more ideas this week";
                    r.setTextViewText(R.id.ptitle, none);
                    r.setTextColor(R.id.ptitle, SOFT);
                    if (!one) { r.setTextViewText(R.id.plabel, label); r.setTextColor(R.id.plabel, tint); }
                    r.setViewVisibility(R.id.pnext, View.GONE);
                    r.setContentDescription(R.id.pick, label + ": " + none);
                    r.setOnClickPendingIntent(R.id.pick, openApp(c, "wk/" + slot, null, today, null));
                } else {
                    r.setTextViewText(R.id.ptitle, o.optString("t"));
                    if (!one) r.setTextViewText(R.id.plabel, "book".equals(slot) ? o.optString("m") : label + " · " + o.optString("w", o.optString("m")));
                    if (!one) r.setTextColor(R.id.plabel, tint);
                    r.setContentDescription(R.id.pick, label + ": " + o.optString("t") + ", " + o.optString("m"));
                    r.setOnClickPendingIntent(R.id.pick, o.has("o") ? openApp(c, "wk/" + slot + "/" + o.optString("o"), o.optString("o"), o.optLong("d", today), null) : openPlace(c, "wk/" + slot + "/" + o.optString("p"), o.optString("p"), o.optLong("d", today)));
                    // 2.12: no round arrow: two taps within a second at its right swap it (the first says "Again")
                    boolean more = left > 1 && wide;   // narrow ones keep their width for the name
                    r.setViewVisibility(R.id.pnext, more ? View.VISIBLE : View.GONE);
                    if (more) {
                        String key = o.optString("k");
                        boolean again = SystemClock.elapsedRealtime() - p.getLong("tap." + slot, 0) < 1000 && key.equals(p.getString("tapk." + slot, ""));
                        r.setViewVisibility(R.id.phint, again ? View.VISIBLE : View.GONE);
                        r.setOnClickPendingIntent(R.id.pnext, swapTap(c, id, slot, key));
                        r.setContentDescription(R.id.pnext, (again ? "Tap again for another idea: " : "Another idea, with two quick taps: ") + label);
                    }
                }
                v.addView(mail && added > 0 ? R.id.picks : R.id.picks1, r);
                added++;
            }
        }
        v.setViewVisibility(R.id.prow, mail ? View.VISIBLE : View.GONE);   // the three picks always come (widgetmodel.js): one above, two beside the emails, evenly
        // 1.16: her days off in the next 10 days with nothing planned: a nudge beside the picks, until he plans one or keeps time free
        JSONObject off = model.optJSONObject("off");
        boolean nudge = off != null && picks && wk != null && wide && !mail, chip = off != null && !nudge && size == COMPACT, bar = off != null && !nudge && !chip;
        drawMail(c, v, id, size, mail, bar);   // 2.5: on every other size, a striped bar along the bottom, or on a 4 × 1 or 2 × 1 a chip by the time
        v.setViewVisibility(R.id.offn, nudge ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.offbar, bar ? View.VISIBLE : View.GONE);
        if (bar) {
            int n = off.optInt("n"); String w = off.optString("w", "her");
            v.setOnClickPendingIntent(R.id.offbar, openPage(c, "offdays"));
            v.setContentDescription(R.id.offbar, "Nothing planned on " + w + " " + (n == 1 ? "day off" : n + " days off") + " in the next 10 days. Opens them, to plan one or keep time free.");
            v.setTextViewText(R.id.offbart, wide ? "Nothing planned · " + w + " " + (n == 1 ? "day off" : n + " days off") : "Nothing planned ›");   // narrow: the short words, whole
            v.setViewVisibility(R.id.offbargo, wide ? View.VISIBLE : View.GONE);
        }
        v.setViewVisibility(R.id.offchip, chip ? View.VISIBLE : View.GONE);
        if (chip) {
            int n = off.optInt("n"); String w = off.optString("w", "her");
            v.setTextViewText(R.id.offchip, wide ? "Nothing planned ›" : "Nothing\nplanned ›");
            if (!wide) v.setViewVisibility(R.id.wx, View.GONE);   // a 2 × 1: the chip takes the weather's place
            v.setOnClickPendingIntent(R.id.offchip, openPage(c, "offdays"));
            v.setContentDescription(R.id.offchip, "Nothing planned on " + w + " " + (n == 1 ? "day off" : n + " days off") + " in the next 10 days. Opens them, to plan one or keep time free.");
        }
        if (nudge) {
            int n = off.optInt("n"); String w = off.optString("w", "her");
            v.setTextViewText(R.id.offs, "on " + w + " " + (n == 1 ? "day off" : n + " days off"));
            v.setOnClickPendingIntent(R.id.offn, openPage(c, "offdays"));
            v.setContentDescription(R.id.offn, "Nothing planned on " + w + " " + (n == 1 ? "day off" : n + " days off") + " in the next 10 days. Opens them, to plan one or keep time free.");
        }
        if (!full) return v;

        // THE LARGEST WIDGET: the day's events, with their filter (a chip opens all twelve) and stars
        filt = prefs(c).getString("filt." + id, "all");
        boolean picking = prefs(c).getBoolean("pick." + id, false);
        stars = starsOf(c);
        starsHere = Build.VERSION.SDK_INT >= 31;
        // a redraw reuses the views on screen, so each part is shown or hidden every time, never just switched on
        v.setViewVisibility(R.id.picker, picking ? View.VISIBLE : View.GONE);
        int fi = fIndex(filt); boolean on = fi > 0 || picking;
        v.setTextViewText(R.id.listt, fi > 0 ? "Next 3 weeks" : isToday ? "Today’s events" : "Events · " + LocalDate.ofEpochDay(sel).format(TITLE));
        v.setTextViewText(R.id.filtt, FLAB[fi]);
        v.setInt(R.id.filt, "setBackgroundResource", on ? R.drawable.w_chip_on : R.drawable.w_chip);
        v.setTextColor(R.id.filtt, on ? ON_GOLD : SOFT);
        v.setInt(R.id.filti, "setColorFilter", on ? ON_GOLD : SOFT);
        v.setContentDescription(R.id.filt, "Showing " + (fi == 0 ? "all events" : FLAB[fi]) + ". Change the filter");
        v.setOnClickPendingIntent(R.id.filt, mine(c, PICK, id, 0));
        if (picking) {
            v.setOnClickPendingIntent(R.id.picker, mine(c, PICK, id, 1));   // a tap between the filters closes the list
            for (int k = 0; k < PICKS.length; k++) {
                v.setTextViewText(PICKS[k], FLAB[k]);
                v.setInt(PICKS[k], "setBackgroundResource", k == fi ? R.drawable.w_chip_on : R.drawable.w_chip);
                v.setTextColor(PICKS[k], k == fi ? ON_GOLD : SOFT);
                v.setContentDescription(PICKS[k], "Filter: " + FLAB[k] + (k == fi ? ", on" : ""));
                v.setOnClickPendingIntent(PICKS[k], mine(c, FILTER, id, k));
            }
        }

            // THE DAY'S EVENTS
            List<RemoteViews> rows = new ArrayList<>();
            List<Tap> taps = new ArrayList<>();
            List<Long> keys = new ArrayList<>();
            List<JSONObject> open = live(day, "open", isToday, clock), risky = live(day, "risky", isToday, clock), clash = live(day, "clash", isToday, clock), trips = live(day, "trips", isToday, clock), coming = live(day, "coming", false, clock);
            boolean cal = model.optBoolean("cal"), work = day != null && day.optInt("work") == 1;
            if (!"all".equals(filt)) {   // a filter: what matches in the next 3 weeks, by date
                JSONArray up = model.optJSONArray("up");
                List<JSONObject> hit = new ArrayList<>();
                for (int j = 0; up != null && j < up.length(); j++) { JSONObject e = up.optJSONObject(j); if (e != null && fits(e, filt)) hit.add(e); }
                if (!hit.isEmpty()) { rows.add(head(c, FLAB[fIndex(filt)] + " · next 3 weeks · " + hit.size(), R.drawable.wi_filter, GOLD, false)); taps.add(null); keys.add(1L); }
                for (JSONObject e : hit) { rows.add(row(c, e, true, "Iffy".equals(e.optString("s")) ? IFFY : 0)); taps.add(new Tap(e.optString("id"), e.optLong("d"), null)); keys.add(((long) e.optString("id").hashCode() << 8) + 3); }
            } else {
            int out = day == null ? 0 : day.optInt("out");
            if (work) {
                List<JSONObject> kid = live(day, "kid", isToday, clock);   // his and their son's things that day, first
                if (!kid.isEmpty()) {
                    rows.add(head(c, day.optString("kl", "You & your little one") + " · " + kid.size(), R.drawable.wi_users, SKY, false)); taps.add(new Tap(null, sel, null)); keys.add(8L);
                    for (JSONObject e : kid) { rows.add(row(c, e, false, 0)); taps.add(new Tap(e.optString("id"), sel, null)); keys.add(((long) e.optString("id").hashCode() << 8) + 4); }
                }
                rows.add(head(c, day.optString("wl", "Work day"), R.drawable.wi_alert, IFFY, false)); taps.add(new Tap(null, sel, null)); keys.add(7L);
                for (JSONObject e : live(day, "iffy", isToday, clock)) { rows.add(row(c, e, false, IFFY)); taps.add(new Tap(e.optString("id"), sel, null)); keys.add(((long) e.optString("id").hashCode() << 8) + 3); }
            } else if (!open.isEmpty() || !risky.isEmpty() || !clash.isEmpty()) {
                rows.add(head(c, !cal ? (isToday ? "Today’s events · " : "Events · ") + open.size() : open.isEmpty() ? "Nothing open for you" : "Open for you · " + open.size(), cal ? R.drawable.wi_check : R.drawable.wi_calendar, SKY, false)); taps.add(null); keys.add(1L);
            }
            for (JSONObject e : open) { rows.add(row(c, e, false, 0)); taps.add(new Tap(e.optString("id"), sel, null)); keys.add((long) e.optString("id").hashCode() << 8); }
            if (!risky.isEmpty()) {
                rows.add(head(c, "Risky weather · " + risky.size(), R.drawable.wi_alert, ROSE, false)); taps.add(null); keys.add(2L);
                for (JSONObject e : risky) { rows.add(row(c, e, false, ROSE)); taps.add(new Tap(e.optString("id"), sel, null)); keys.add(((long) e.optString("id").hashCode() << 8) + 1); }
            }
            if (!clash.isEmpty()) { rows.add(head(c, "Clashes with your plans · " + clash.size(), R.drawable.wi_calx, SOFT, true)); taps.add(new Tap(null, sel, "clash")); keys.add(3L); }
            int big = day == null ? 0 : day.optInt("big");   // hikes and older kids' programs, in the app
            if (big > 0) { rows.add(head(c, day.optString("bl", "Better for older kids") + " · " + big, R.drawable.wi_people, SOFT, true)); taps.add(new Tap(null, sel, "big")); keys.add(9L); }
            if (out > 0) { rows.add(head(c, "Not for the family · " + out, R.drawable.wi_alert, RED, true)); taps.add(new Tap(null, sel, "out")); keys.add(6L); }
            if (!trips.isEmpty()) { rows.add(head(c, "Day trips nearby · " + trips.size(), R.drawable.wi_car, SOFT, true)); taps.add(new Tap(null, sel, "trips")); keys.add(4L); }
            if (!coming.isEmpty()) {
                rows.add(head(c, "Coming up", R.drawable.wi_calendar, SKY, false)); taps.add(null); keys.add(5L);
                for (JSONObject e : coming) { rows.add(row(c, e, true, 0)); taps.add(new Tap(e.optString("id"), sel, null)); keys.add(((long) e.optString("id").hashCode() << 8) + 2); }
            }
            }
            v.setTextViewText(R.id.empty, model.optLong("data", 0) == 0 ? c.getString(R.string.widget_first) : !"all".equals(filt) ? "Nothing for “" + FLAB[fIndex(filt)] + "” in the next 3 weeks" : "Nothing listed for this day");
            if (picking) { v.setViewVisibility(R.id.list, View.GONE); v.setViewVisibility(R.id.rows, View.GONE); v.setViewVisibility(R.id.empty, View.GONE); }
            else if (Build.VERSION.SDK_INT >= 31) {
                v.setViewVisibility(R.id.list, View.VISIBLE);   // back after the list of filters closes
                v.setViewVisibility(R.id.rows, View.GONE);
                RemoteViews.RemoteCollectionItems.Builder b = new RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(2);
                for (int k = 0; k < rows.size(); k++) {
                    Tap t = taps.get(k);
                    if (t != null) rows.get(k).setOnClickFillInIntent(t.open != null ? R.id.row : R.id.hrow, t.fill());
                    b.addItem(keys.get(k), rows.get(k));
                }
                v.setRemoteAdapter(R.id.list, b.build());
                v.setPendingIntentTemplate(R.id.list, PendingIntent.getActivity(c, 1, new Intent(c, TapActivity.class).setAction(OPEN).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_MUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));   // TapActivity: a row opens the app, its star stays on the Home screen
                v.setEmptyView(R.id.list, R.id.empty);
            } else {
                v.setViewVisibility(R.id.list, View.GONE);
                v.setViewVisibility(R.id.rows, View.VISIBLE);
                v.setViewVisibility(R.id.empty, rows.isEmpty() ? View.VISIBLE : View.GONE);
                for (int k = 0; k < rows.size() && k < 7; k++) {
                    Tap t = taps.get(k);
                    if (t != null) rows.get(k).setOnClickPendingIntent(t.open != null ? R.id.row : R.id.hrow, openApp(c, "r" + k + "/" + t.fill().getDataString(), t.open, t.day, t.fold));
                    v.addView(R.id.rows, rows.get(k));
                }
            }
        return v;
    }
}

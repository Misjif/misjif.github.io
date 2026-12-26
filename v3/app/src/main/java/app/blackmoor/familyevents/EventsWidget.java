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
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.SystemClock;
import android.provider.AlarmClock;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.text.format.DateFormat;
import android.text.style.ForegroundColorSpan;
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
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Family Events, the app's own Home screen widget. 3.0: it says what Home says: the day as a line on the hill under the farm sky
 * (Hill.java), what comes first in a line and a sentence, then the next things a row each: the next plan, or this week's picks;
 * somewhere open now; her day off with nothing planned; and the newest emails, under a cover. Tall ones list the day's events, with
 * a filter and stars. All of it is worked out by the app (widgetmodel.js) and handed over; each first answer says how long it's good
 * for, so the widget stays right between refreshes.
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
    private static final String[] SLOTS = {"book", "kid", "fam"};
    private static final int[] KICON = {R.drawable.wi_book, R.drawable.wi_ticket, R.drawable.wi_gift, R.drawable.wi_palette, R.drawable.wi_bolt, R.drawable.wi_users};
    private static final String[] KIND = {"Storytime", "Show", "Holiday event", "Make and learn", "Get moving", "Family fun"};
    private static final int GOLD = Hill.GOLD, SOFT = Hill.SOFT, INK = Hill.INK, NEED = Hill.NEED, WORK = Hill.WORK, ON = 0xFF14182B;
    private static final DateTimeFormatter TITLE = DateTimeFormatter.ofPattern("EEE, MMM d", Locale.US), WD = DateTimeFormatter.ofPattern("EEE", Locale.US), WEEKDAY = DateTimeFormatter.ofPattern("EEEE", Locale.US), LONG = DateTimeFormatter.ofPattern("EEEE, MMMM d", Locale.US), MONDAY = DateTimeFormatter.ofPattern("MMM d", Locale.US);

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
        if (m == null || before3(m)) return true;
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
            if (slot == null || !slot.matches("book|kid|fam|open") || key == null || !key.matches("[\\w|: .'’&-]{1,200}")) return;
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

    /** News 2.x left here, before 3.0 went over it: it has no answers in it. The page makes new ones the next time it runs. */
    static boolean before3(JSONObject m) { return m.optJSONArray("lead") == null; }

    static JSONObject model(Context c) {
        String s = prefs(c).getString("model", null);
        if (s == null) return null;
        try { return new JSONObject(s); } catch (JSONException e) { return null; }
    }

    static void update(Context c, AppWidgetManager m, int id) {
        try {
            JSONObject model = model(c);
            long today = LocalDate.now(ZONE).toEpochDay();
            if (model == null) { m.updateAppWidget(id, first(c)); return; }
            Bundle o = m.getAppWidgetOptions(id);
            if (Build.VERSION.SDK_INT >= 31) {   // 3.0: drawn for the exact sizes the Home screen shows it at (upright, and on its side), so the hill fits it and no row is cut
                Map<SizeF, RemoteViews> map = new ArrayMap<>();
                @SuppressWarnings("deprecation") ArrayList<SizeF> L = o == null ? null : o.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
                if (L != null) for (SizeF z : L) if (map.size() < 4 && z.getWidth() > 40 && z.getHeight() > 30) map.put(new SizeF(z.getWidth(), z.getHeight()), draw(c, model, id, today, z.getWidth(), z.getHeight()));
                if (!map.isEmpty()) { m.updateAppWidget(id, new RemoteViews(map)); return; }
            }
            int w = o == null ? 374 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 374), h = o == null ? 300 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 300);
            m.updateAppWidget(id, draw(c, model, id, today, w <= 0 ? 374 : w, h <= 0 ? 300 : h));
        } catch (Exception e) {
            Log.w(TAG, "drawing: " + e);
        }
    }

    private static RemoteViews first(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_loading);
        v.setOnClickPendingIntent(android.R.id.background, openApp(c, "first", null, -1, null));
        return v;
    }

    // THE PAINTED SKY on it: the app's own paintings (assets/sky), picked like the moving wallpaper's: the hour against today's sunrise and
    // sunset, and the weather now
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
    private static String deg(double t, boolean f) { return Math.round(f ? t * 1.8 + 32 : t) + "°"; }

    /** 3.0.1: the app's Time setting, for what's drawn outside the page (the countdown, the small widgets): 24-hour, or like the phone */
    static boolean h24(Context c) { JSONObject m = model(c); String clk = m == null ? "auto" : m.optString("clk", "auto"); return "24".equals(clk) || !"12".equals(clk) && DateFormat.is24HourFormat(c); }

    private static String hm(JSONObject m, Context c, int n) {   // as the app's Time setting says: like the phone, or always 12-hour or 24-hour
        n = ((n % 1440) + 1440) % 1440; String clk = m == null ? "auto" : m.optString("clk", "auto");
        if ("24".equals(clk) || !"12".equals(clk) && DateFormat.is24HourFormat(c)) return String.format(Locale.US, "%02d:%02d", n / 60, n % 60);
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

    /** The app, at one of his plans: its outing, or an invitation (day, for when the plan is gone). */
    private static PendingIntent openPlan(Context c, String plan, long day, long today) {
        if (plan == null || plan.isEmpty()) return openApp(c, "day/" + day, null, day, null);
        Intent i = new Intent(c, MainActivity.class).setAction(OPEN).setData(Uri.parse("fe-open://plan/" + Uri.encode(plan))).putExtra("plan", plan).putExtra("day", Math.max(day, today)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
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
        h.setImageViewResource(R.id.hicon, icon); h.setInt(R.id.hicon, "setColorFilter", tint);
        h.setTextViewText(R.id.htext, text); h.setTextColor(R.id.htext, tint == WORK ? WORK : INK);   // her work day's line is tan; the rest keep the ink
        h.setViewVisibility(R.id.hgo, go ? View.VISIBLE : View.GONE);   // every part set each time: the list reuses its rows
        h.setInt(R.id.hgo, "setColorFilter", SOFT);
        return h;
    }

    /** An event in the tall widget's list. leaf: another day's, so the date stands where the time would. */
    private static RemoteViews row(Context c, JSONObject model, JSONObject e, boolean leaf, int tone) {
        RemoteViews r = new RemoteViews(c.getPackageName(), R.layout.w_row);
        boolean risk = tone == NEED, iffy = tone == WORK; int k = Math.max(0, Math.min(5, e.optInt("k", 5))), a = e.optInt("a", -1);
        String m = e.optString("m"), s = e.optString("s"), t = e.optString("t"), q = e.optString("q"), time = a < 0 ? "Any" : hm(model, c, a), meta;
        String[] ap = time.split(" ");
        if (leaf) {   // "Thu 31 · 11 AM to 12:30 PM · its place"
            String[] w = m.split(" · ", 2)[0].split(" ");
            r.setTextViewText(R.id.lwd, w[0]); r.setTextViewText(R.id.ldn, w.length > 1 ? w[1] : ""); meta = (a < 0 ? "Any time" : time) + (q.isEmpty() ? "" : ". " + q);
        } else { r.setTextViewText(R.id.lwd, ap[0]); r.setTextViewText(R.id.ldn, a < 0 ? "time" : ap.length > 1 ? ap[1] : ""); meta = risk || !s.isEmpty() && !iffy ? s : q; }
        r.setImageViewResource(R.id.icon, KICON[k]); r.setInt(R.id.icon, "setColorFilter", SOFT);
        r.setTextViewText(R.id.t, t); r.setTextViewText(R.id.m, meta); r.setTextColor(R.id.m, risk ? NEED : SOFT); r.setViewVisibility(R.id.m, meta.isEmpty() ? View.GONE : View.VISIBLE);
        String tail = iffy ? "Iffy" : e.optInt("n") == 1 ? "New" : "";
        r.setViewVisibility(R.id.tail, tail.isEmpty() ? View.GONE : View.VISIBLE); r.setTextViewText(R.id.tail, tail); r.setTextColor(R.id.tail, iffy ? WORK : INK);
        // its star: saved here, and in the app's Saved once it opens
        String id = e.optString("id"); boolean starred = starOn(e), canStar = starsHere && !id.isEmpty();
        r.setViewVisibility(R.id.star, canStar ? View.VISIBLE : View.GONE);
        if (canStar) {
            r.setImageViewResource(R.id.star, starred ? R.drawable.wi_star_on : R.drawable.wi_star); r.setInt(R.id.star, "setColorFilter", starred ? GOLD : SOFT);
            r.setContentDescription(R.id.star, (starred ? "Saved: " : "Save ") + t);
            r.setOnClickFillInIntent(R.id.star, new Intent().setData(Uri.parse("fe-open://s/" + Uri.encode(id) + "/" + (starred ? 1 : 0))).putExtra("star", id).putExtra("on", starred));
        }
        r.setContentDescription(R.id.row, t + ", " + (leaf ? m.split(" · ", 2)[0] + ", " : "") + time + ", " + meta + (tail.isEmpty() ? "" : ", " + tail.toLowerCase(Locale.US)) + ", " + KIND[k] + (starred ? ", saved" : ""));
        return r;
    }

    /** The height a line of words takes, in dp, at a size; and how many lines some words need across a width. */
    private static float wideOf(Context c, String t, float sp, boolean medium) { return paint(c, sp, medium).measureText(t) / c.getResources().getDisplayMetrics().density; }   // how wide words are, in dp
    private static float lineH(Context c, float sp, boolean medium) { TextPaint p = paint(c, sp, medium); Paint.FontMetrics f = p.getFontMetrics(); return (f.descent - f.ascent) / c.getResources().getDisplayMetrics().density; }
    private static int linesOf(Context c, String t, float sp, boolean medium, float dp) {
        TextPaint p = paint(c, sp, medium); int px = Math.max(40, Math.round(dp * c.getResources().getDisplayMetrics().density));
        return StaticLayout.Builder.obtain(t, 0, t.length(), p, px).setIncludePad(false).build().getLineCount();
    }
    private static TextPaint paint(Context c, float sp, boolean medium) {
        TextPaint p = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        p.setTypeface(Typeface.create(medium ? "sans-serif-medium" : "sans-serif", Typeface.NORMAL));
        p.setTextSize(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sp, c.getResources().getDisplayMetrics()));
        return p;
    }

    /** Minutes in words, as the app says them (ui.js, durSay): "20 minutes", "an hour and a half". */
    private static String mins(long m) {
        if (m < 2) return "a minute";
        if (m < 20) return m + " minutes";
        long r = Math.round(m / 5.0) * 5;
        return r < 55 ? r + " minutes" : r <= 70 ? "an hour" : "an hour and a half";
    }
    private static String dayWord(long d, long today) { return d == today ? "Today" : d == today + 1 ? "Tomorrow" : LocalDate.ofEpochDay(d).format(WEEKDAY); }
    private static String dayShort(long d, long today) { return d == today ? "Today" : LocalDate.ofEpochDay(d).format(d < today + 7 ? WD : MONDAY); }

    /** What comes first: the first of the app's answers that's still good (widgetmodel.js, widgetLeads). */
    static JSONObject leadOf(JSONObject m, long now) {
        JSONArray L = m == null ? null : m.optJSONArray("lead");
        for (int i = 0; L != null && i < L.length(); i++) { JSONObject o = L.optJSONObject(i); if (o != null && o.optLong("u") > now) return o; }
        return null;
    }
    /** …and how it's said now: its line, and the sentence under it (widgettaps.js, widgetSays). */
    static String[] says(JSONObject l, long now, long today) {
        if (l == null) return new String[]{"Nothing left today", "Rest counts, too.", "Nothing left today"};
        long d = l.optLong("d", today), lv = l.optLong("lv"), st = l.optLong("st");
        String w = d == today ? "" : dayWord(d, today) + ". ";
        if (!"plan".equals(l.optString("k"))) return new String[]{l.optString("h"), w + l.optString("p"), l.optString("hs", l.optString("h"))};
        if (d != today) return new String[]{l.optString("t"), w + (lv > 0 ? l.optString("h") + "." : "Any time."), brief(l)};
        if (lv == 0) return new String[]{l.optString("t"), "Any time today.", brief(l)};
        if (now < lv + 30_000) { long m = Math.round((lv - now) / 60_000.0); String h = m > 90 ? l.optString("h") : m > 1 ? "Leave in " + mins(m) : "Time to leave"; return new String[]{h, l.optString("p"), h}; }
        return now < st ? new String[]{"Time to leave", l.optString("p"), "Time to leave"} : new String[]{l.optString("h2"), l.optString("t"), l.optString("h2")};
    }

    /** A sentence too long for one line: its first part ("Until 10 PM."), or without its time ("Lexington Children’s Museum"). */
    private static String brief1(String t) { int k = t.indexOf(". "); return k > 5 ? t.substring(0, k + 1) : t.replaceAll(",? at \\d[\\d:]*(.[AP]M)?$", ""); }

    /** One row: when (or its icon), what, a word at the right; what a tap does, and two quick taps at the right. */
    private static final class Line {
        String a = "", r = "", say = "", rsay = "", slot = "", key = ""; CharSequence t = ""; int icon = 0, end = 0, rank = 99, order = 99, rtint = SOFT, atint = INK; boolean again = false; PendingIntent tap, rtap;
    }
    /** A name in its short form, when the app gave one (widgetmodel.js, nameShort). */
    private static String brief(JSONObject o) { String s = o.optString("ts"); return s.isEmpty() ? o.optString("t") : s; }
    private static Line line(int rank, int order) { Line x = new Line(); x.rank = rank; x.order = order; return x; }

    /** The next things, the most useful first (rank), each with its place in the list (order). */
    private static List<Line> linesFor(Context c, JSONObject m, int id, JSONObject lead, long now, long today) {
        List<Line> L = new ArrayList<>(); SharedPreferences p = prefs(c); Set<String> had = new HashSet<>();
        String leadId = lead == null ? "" : lead.optString("pg") + "|" + lead.optString("o") + "|" + lead.optString("i");
        if (lead != null) had.add(lead.optString("t", lead.optString("h")));
        // your plans, in order
        JSONArray pls = m.optJSONArray("pls"); int np = 0;
        for (int i = 0; pls != null && i < pls.length() && np < 4; i++) {
            JSONObject o = pls.optJSONObject(i); if (o == null || o.optLong("u") <= now || (!o.optString("g").isEmpty() && lead != null && o.optString("g").equals(lead.optString("pg")))) continue;
            Line x = line(np == 0 ? 0 : 3 + np * 2, np); long d = o.optLong("d", today);
            x.a = dayShort(d, today); x.t = brief(o); x.r = o.optString("r"); if (o.optInt("n") == 1) x.rtint = NEED;
            x.tap = openPlan(c, o.optString("g"), d, today); x.say = dayWord(d, today) + ": " + o.optString("t") + ", " + x.r + ". Opens it."; had.add(o.optString("t")); L.add(x); np++;
        }
        // this week's picks: something to book, something for the two of you, a day out for everyone. Two quick taps at the right show another
        JSONObject wk = m.optJSONObject("week"); JSONArray slots = wk == null ? null : wk.optJSONArray("slots");
        if (wk != null && p.getLong("wk.k", -1) != wk.optLong("k")) { SharedPreferences.Editor e = p.edit().putLong("wk.k", wk.optLong("k")); for (String sl : SLOTS) e.remove("wk." + sl); e.apply(); }   // a new week starts over
        for (int k = 0; slots != null && k < slots.length(); k++) {
            JSONObject sl = slots.optJSONObject(k); if (sl == null) continue;
            String slot = sl.optString("s"), label = sl.optString("l").replace(" & ", " and "), no = "\n" + p.getString("wk." + slot, "") + "\n";
            JSONArray cs = sl.optJSONArray("c"); JSONObject o = null; int left = 0;
            for (int j = 0; cs != null && j < cs.length(); j++) { JSONObject x = cs.optJSONObject(j); if (x == null || no.contains("\n" + x.optString("k") + "\n") || x.optLong("d") < today || had.contains(x.optString("t"))) continue; if (o == null) o = x; left++; }
            if (o == null) continue;
            long d = o.optLong("d", today); Line x = line(np == 0 && k == 0 ? 0 : 4 + k * 2, 10 + k); had.add(o.optString("t"));
            x.a = dayShort(d, today); x.atint = SOFT; x.t = brief(o); x.r = "book".equals(slot) ? o.optString("m").split(" · ")[0] : o.optString("r"); x.say = label + ": " + o.optString("t") + ", " + dayWord(d, today) + (x.r.isEmpty() ? "" : ", " + x.r) + ". Opens it.";
            x.tap = o.has("o") ? openApp(c, "wk/" + slot + "/" + o.optString("o"), o.optString("o"), d, null) : openPlace(c, "wk/" + slot + "/" + o.optString("p"), o.optString("p"), d);
            if (left > 1) swap(c, x, id, slot, o.optString("k"), label);
            L.add(x);
        }
        // somewhere open right now
        if (p.getLong("wk.opend", -1) != today) p.edit().putLong("wk.opend", today).remove("wk.open").apply();
        JSONArray opn = m.optJSONArray("opn"); String no = "\n" + p.getString("wk.open", "") + "\n"; List<JSONObject> now1 = new ArrayList<>();
        for (int i = 0; opn != null && i < opn.length(); i++) { JSONObject o = opn.optJSONObject(i); if (o != null && o.optLong("f") <= now && o.optLong("u") > now && !leadId.endsWith("|" + o.optString("i")) && !had.contains(o.optString("t"))) now1.add(o); }
        List<JSONObject> left = new ArrayList<>(); for (JSONObject o : now1) if (!no.contains("\n" + o.optString("i") + "\n")) left.add(o);
        if (left.isEmpty() && !now1.isEmpty()) { p.edit().remove("wk.open").apply(); left = now1; }   // he's seen them all: from the top again
        for (int i = 0; i < left.size() && i < 2; i++) {
            JSONObject o = left.get(i); Line x = line(i == 0 ? 3 : 9, 20 + i);
            x.a = "Open"; x.atint = Hill.YES; x.t = brief(o); x.r = o.optString("r"); x.say = "Open now: " + o.optString("t") + ", " + x.r + ". Opens it.";
            x.tap = openPlace(c, "now/" + o.optString("i"), o.optString("i"), today);
            if (i == 0 && now1.size() > 1) swap(c, x, id, "open", o.optString("i"), "somewhere open now");
            L.add(x);
        }
        // her days off in the next 10 days with nothing planned: until he plans one, or keeps the time free
        JSONObject off = m.optJSONObject("off");
        if (off != null) {
            int n = off.optInt("n", 1); String w = off.optString("w", "her"), t = off.optString("t", cap(w) + (n == 1 ? " day off" : " days off"));
            Line x = line(np == 0 ? -1 : 2, 30); x.icon = R.drawable.wi_calendar; x.t = t; x.r = "Plan it"; x.rtint = GOLD; x.tap = openPage(c, "offdays");
            x.say = offSay(off); L.add(x);
        }
        return L;
    }
    private static String offSay(JSONObject off) { int n = off.optInt("n", 1); String w = off.optString("w", "her"); return "Nothing planned on " + (n == 1 ? w + " day off" : n + " of " + w + " days off") + " in the next 10 days. Opens them, to plan one or keep time free."; }
    private static String cap(String s) { return s.isEmpty() ? s : s.substring(0, 1).toUpperCase(Locale.US) + s.substring(1); }
    private static void swap(Context c, Line x, int id, String slot, String key, String label) {
        SharedPreferences p = prefs(c); x.slot = slot; x.key = key;
        x.again = SystemClock.elapsedRealtime() - p.getLong("tap." + slot, 0) < 1000 && key.equals(p.getString("tapk." + slot, ""));
        x.rtap = swapTap(c, id, slot, key); x.rsay = (x.again ? "Tap again for another idea: " : "Another idea, with two quick taps: ") + label;
    }

    private static RemoteViews lineView(Context c, Line x, float minH, boolean wide) {
        RemoteViews r = new RemoteViews(c.getPackageName(), wide ? R.layout.w_line : R.layout.w_line2);
        if (!wide) {   // two cells wide: when it is over what it is, each with the whole width
            String over = x.icon == 0 ? x.a + (x.r.isEmpty() ? "" : ", " + x.r.substring(0, 1).toLowerCase(Locale.US) + x.r.substring(1)) : x.r;
            r.setTextViewText(R.id.la, x.again ? "Again" : over); r.setTextColor(R.id.la, x.again || x.rtint == GOLD ? GOLD : x.rtint == NEED ? NEED : x.atint == Hill.YES ? Hill.YES : SOFT); r.setViewVisibility(R.id.la, over.isEmpty() ? View.GONE : View.VISIBLE);
            r.setTextViewText(R.id.lt, x.t); if (x.tap != null) r.setOnClickPendingIntent(R.id.lrow, x.tap);
            r.setContentDescription(R.id.lrow, x.say.isEmpty() ? String.valueOf(x.t) : x.say);
            return r;
        }
        r.setViewVisibility(R.id.la, x.icon == 0 ? View.VISIBLE : View.GONE); r.setViewVisibility(R.id.li, x.icon == 0 ? View.GONE : View.VISIBLE);
        if (x.icon == 0) { r.setTextViewText(R.id.la, x.a); r.setTextColor(R.id.la, x.atint); } else { r.setImageViewResource(R.id.li, x.icon); r.setInt(R.id.li, "setColorFilter", x.rtint == GOLD ? GOLD : INK); }
        r.setTextViewText(R.id.lt, x.t);
        String end = x.again ? "Again" : x.r;
        r.setViewVisibility(R.id.lend, !end.isEmpty() || x.end != 0 || x.rtap != null ? View.VISIBLE : View.GONE);
        r.setTextViewText(R.id.lr, end); r.setViewVisibility(R.id.lr, end.isEmpty() ? View.GONE : View.VISIBLE); r.setTextColor(R.id.lr, x.again ? GOLD : x.rtint);
        r.setViewVisibility(R.id.lx, x.end == 0 ? View.GONE : View.VISIBLE); if (x.end != 0) { r.setImageViewResource(R.id.lx, x.end); r.setInt(R.id.lx, "setColorFilter", SOFT); }
        if (x.tap != null) r.setOnClickPendingIntent(R.id.lrow, x.tap);
        r.setContentDescription(R.id.lrow, x.say.isEmpty() ? String.valueOf(x.t) : x.say);
        if (x.rtap != null) { r.setOnClickPendingIntent(R.id.lend, x.rtap); r.setContentDescription(R.id.lend, x.rsay); }
        if (Build.VERSION.SDK_INT >= 31) r.setInt(R.id.lrow, "setMinimumHeight", Math.round(minH * c.getResources().getDisplayMetrics().density));
        return r;
    }

    // ---------- THE EMAILS: the newest one to three (his pick), under a cover that opens his way (a tap, the corner button, or a swipe up in a
    // list) and comes back by itself. The cover is there whether or not any email has come (Brian, 23 Dec: "its function needs to be solely
    // tied to itself, not to any emails") ----------
    private static final class Mail {
        String how = "tap"; int n = 3, auto = 1, count = 0; boolean access, gneed, open; JSONArray items;
        boolean swipe() { return "swipe".equals(how) && access && Build.VERSION.SDK_INT >= 31; }
    }
    private static Mail mailOf(Context c) {
        if (!MailListener.on(c)) return null;
        SharedPreferences mp = MailListener.prefs(c); Mail x = new Mail();
        x.how = mp.getString("how", "tap"); x.n = Math.max(1, Math.min(3, mp.getInt("n", 3))); x.auto = mp.getInt("auto", 1);
        long at = mp.getLong("openAt", 0), now = System.currentTimeMillis();
        // 2.13: emails come from Gmail itself once he signs in (GmailSync), or from the alerts with Android's OK; Google wanting him to sign
        // in again shows as that, in place of the emails (they'd be getting old)
        x.gneed = GmailSync.needsSignIn(c); x.access = !x.gneed && (GmailSync.signedIn(c) || MailListener.allowed(c)); x.open = at > 0 && (x.auto <= 0 || now - at < x.auto * 60_000L);
        x.items = x.access ? MailListener.state(c).optJSONArray("items") : null; x.count = x.items == null ? 0 : Math.min(x.n, x.items.length());
        return x;
    }
    /** An email in a row: who in ink, about what in a softer one. */
    private static CharSequence mailWords(String from, String subj) {
        SpannableStringBuilder b = new SpannableStringBuilder(from);
        if (!subj.isEmpty()) { b.append("  ").append(subj); b.setSpan(new ForegroundColorSpan(SOFT), from.length(), b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE); }
        return b;
    }
    private static String when(Context c, JSONObject m, long at, long today) {
        if (at <= 0) return "";
        java.time.ZonedDateTime z = java.time.Instant.ofEpochMilli(at).atZone(ZONE); long d = z.toLocalDate().toEpochDay();
        return d == today ? hm(m, c, z.getHour() * 60 + z.getMinute()).replaceAll(" [AP]M$", "") : d > today - 7 ? z.toLocalDate().format(WD) : z.toLocalDate().format(MONDAY);
    }
    /** The rows the emails take: one while they're covered; while they're open, one each (as many as there's room for). */
    private static List<Line> mailLines(Context c, JSONObject m, Mail x, int room, long today) {
        List<Line> L = new ArrayList<>(); boolean corner = "corner".equals(x.how);
        if (!x.access) {
            Line r = line(1, 40); r.icon = R.drawable.wi_mail; r.t = x.gneed ? "Sign in to Gmail again" : "Email is off"; r.r = x.gneed ? "Sign in" : "Turn it on"; r.rtint = GOLD; r.tap = openPage(c, "mail");
            r.say = x.gneed ? "Google asks you to sign in to Gmail again. Opens the app's email settings." : "Email is off. Opens the app to turn it on."; L.add(r); return L;
        }
        if (!x.open) {
            Line r = line(1, 40); r.icon = R.drawable.wi_mail; r.t = x.count == 0 ? "Emails" : x.count + (x.count == 1 ? " email" : " emails");
            if (corner) { r.end = R.drawable.wi_eye; r.rtap = mailCover(c, true); r.rsay = "Show the emails"; r.tap = mailCover(c, null); r.say = "Emails, covered. The corner button shows them."; }
            else { r.r = "Tap to uncover"; r.tap = mailCover(c, true); r.say = "Emails, covered. Tap to show them."; }
            L.add(r); return L;
        }
        for (int k = 0; k < Math.max(1, Math.min(room, x.count)); k++) {
            JSONObject o = x.items == null ? null : x.items.optJSONObject(k); Line r = line(-3 + k, 40 + k);
            if (o == null || x.count == 0) { r.icon = R.drawable.wi_mail; r.t = "No new email yet"; r.tap = mailApp(c); r.say = "No new email yet. Opens your email app."; }
            else { String f = o.optString("f"), s = o.optString("s"); r.a = when(c, m, o.optLong("at"), today); if (r.a.isEmpty()) r.icon = R.drawable.wi_mail; r.t = mailWords(f, s); r.tap = mailOpen(c, o.optString("k"), k); r.say = "Email from " + f + ": " + s + ". Opens it."; }
            if (k == 0) { r.end = R.drawable.wi_eyeoff; r.rtap = mailCover(c, false); r.rsay = "Cover the emails"; }   // there to cover them again early
            L.add(r);
        }
        return L;
    }
    /** The swipe (Android 12 on): a list of two pages, the cover first; each is exactly as tall as the list. */
    @android.annotation.TargetApi(31)
    private static void mailSwipe(Context c, RemoteViews v, JSONObject m, Mail x, float hp, long today, String[] over, Intent go) {
        v.setViewVisibility(R.id.mlist, View.VISIBLE); v.setViewLayoutHeight(R.id.mlist, hp, TypedValue.COMPLEX_UNIT_DIP);
        String pkg = c.getPackageName(); RemoteViews.RemoteCollectionItems.Builder b = new RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(2);
        RemoteViews cov = new RemoteViews(pkg, R.layout.w_mailcov); cov.setViewLayoutHeight(R.id.mcrow, hp, TypedValue.COMPLEX_UNIT_DIP);
        cov.setViewVisibility(R.id.mclead, over == null ? View.GONE : View.VISIBLE);   // on a short widget what comes first is on the cover, and slides away with it
        if (over != null) { cov.setTextViewText(R.id.mcbig, over[0]); cov.setTextViewText(R.id.mcsub, over[1]); cov.setContentDescription(R.id.mclead, over[2]); cov.setOnClickFillInIntent(R.id.mclead, go); }
        cov.setTextViewText(R.id.mcrown, x.count == 0 ? "Emails" : x.count + (x.count == 1 ? " email" : " emails")); cov.setTextViewText(R.id.mcrowt, "Swipe up to show"); cov.setContentDescription(R.id.mcrow, "Emails, covered. Swipe up to show them."); b.addItem(1L, cov);
        RemoteViews card = new RemoteViews(pkg, R.layout.w_mailcard); card.setViewLayoutHeight(R.id.mcard, hp, TypedValue.COMPLEX_UNIT_DIP);
        int fit = Math.max(1, (int) Math.floor(hp / 27)), show = Math.min(x.count, fit);   // as many as there's room for
        for (int k = 0; k < 3; k++) {
            JSONObject o = k < show && x.items != null ? x.items.optJSONObject(k) : null; card.setViewVisibility(MCROW[k], o == null && k > 0 ? View.GONE : View.VISIBLE);   // the host can reuse a page's views: set every time
            if (o == null) { if (k == 0) { card.setTextViewText(MCAT[0], ""); card.setTextViewText(MCFROM[0], "No new email yet"); card.setOnClickFillInIntent(MCROW[0], new Intent().setData(Uri.parse("fe-mail://app"))); card.setContentDescription(MCROW[0], "No new email yet. Opens your email app."); } continue; }
            String f = o.optString("f"), s = o.optString("s"); card.setTextViewText(MCAT[k], when(c, m, o.optLong("at"), today)); card.setTextViewText(MCFROM[k], mailWords(f, s));
            card.setOnClickFillInIntent(MCROW[k], new Intent().setData(Uri.parse("fe-mail://" + k + "/" + Uri.encode(o.optString("k")))).putExtra("k", o.optString("k"))); card.setContentDescription(MCROW[k], "Email from " + f + ": " + s + ". Opens it.");
        }
        b.addItem(2L, card); v.setRemoteAdapter(R.id.mlist, b.build());
        v.setPendingIntentTemplate(R.id.mlist, PendingIntent.getActivity(c, 3, new Intent(c, MailOpen.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_MUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        // the widget can't tell when he swiped, so with "covers again" set it slides back to the cover at every redraw, and redraws after his
        // minutes while the phone is in use (an alarm that never wakes it)
        if (x.auto > 0) { v.setScrollPosition(R.id.mlist, 0); recoverLater(c, x.auto); }
    }
    private static final int[] MCROW = {R.id.mc1, R.id.mc2, R.id.mc3}, MCFROM = {R.id.mcf1, R.id.mcf2, R.id.mcf3}, MCAT = {R.id.mca1, R.id.mca2, R.id.mca3};

    private static RemoteViews draw(Context c, JSONObject model, int id, long today, float w, float h) {
        String pkg = c.getPackageName(); long now = System.currentTimeMillis(); float fs = c.getResources().getConfiguration().fontScale;
        boolean wide = w >= 230, bar = wide && h < 108, full = wide && h >= 540, tiny = !wide && h < 108;
        RemoteViews v = new RemoteViews(pkg, bar ? R.layout.w_bar : R.layout.w_main);
        JSONObject day = dayAt(model.optJSONArray("days"), today), x = day == null ? null : day.optJSONObject("x"), nw = model.optJSONObject("now"), lead = leadOf(model, now), off = model.optJSONObject("off");
        boolean f = !"C".equals(model.optString("unit", "F")); int clock = LocalTime.now(ZONE).toSecondOfDay() / 60; long age = now - model.optLong("data", 0);

        // THE TIME, THE DATE AND THE WEATHER, each its own tap: his clock, his calendar (Nori, or his pick) and his weather app
        String clk = model.optString("clk", "auto"), to = Taps.label(c, "date"), hol = day == null ? "" : day.optString("hol"), school = day == null ? "" : day.optString("school");
        v.setCharSequence(R.id.clock, "setFormat12Hour", "24".equals(clk) ? "HH:mm" : "h:mm"); v.setCharSequence(R.id.clock, "setFormat24Hour", "12".equals(clk) ? "h:mm" : "24".equals(clk) ? "HH:mm" : "H:mm");
        v.setOnClickPendingIntent(R.id.clock, alarms(c));
        LocalDate ld = LocalDate.ofEpochDay(today); String date = ld.format(bar || !wide || fs > 1.15f ? TITLE : LONG), more = age > 24 * HOUR ? ", events from " + (age > 48 * HOUR ? (age / (24 * HOUR)) + " days ago" : "yesterday") : "";
        if (wide && !bar && more.isEmpty() && !(hol + school).isEmpty()) { date = ld.format(TITLE); more = ", " + (hol.isEmpty() ? school.substring(0, 1).toLowerCase(Locale.US) + school.substring(1) : hol); }
        v.setOnClickPendingIntent(R.id.title, nori(c)); v.setContentDescription(R.id.title, ld.format(LONG) + more + ". Opens " + (to != null ? to : "your family calendar") + ".");
        String temp = "–", said = "No forecast yet. ", cond = wide ? "No forecast yet" : "";
        if (x != null) {
            boolean hasNow = nw != null && nw.has("t") && now - nw.optLong("at", 0) < 3 * HOUR;   // an old reading isn't "now"
            v.setImageViewResource(R.id.sky, hasNow ? sky(nw.optString("g", x.optString("g", "cloud")), !nw.optBoolean("light", true)) : sky(x.optString("g", "cloud"), false)); v.setViewVisibility(R.id.sky, View.VISIBLE);
            temp = deg(hasNow ? nw.optDouble("t") : x.optDouble("hi"), f);
            cond = (wide ? "High " + deg(x.optDouble("hi"), f) + ", low " : deg(x.optDouble("hi"), f) + " / ") + deg(x.optDouble("lo"), f);
            said = (hasNow ? "Now " : "High ") + temp + ", " + x.optString("long") + ", high " + deg(x.optDouble("hi"), f) + ", low " + deg(x.optDouble("lo"), f) + ". ";
        } else v.setViewVisibility(R.id.sky, View.GONE);
        v.setTextViewText(R.id.cond, cond);
        // the holiday beside the date only when both fit whole (big text)
        if (wide && !bar && !more.isEmpty() && age <= 24 * HOUR && wideOf(c, date + more, 14, true) > w - 22 - 14 - 16 - wideOf(c, cond, 13, false)) more = "";
        v.setTextViewText(R.id.title, date + (bar ? "" : more));
        float hs = !wide && fs > 1.1f ? 1.1f / fs : 1;   // two cells wide, the time and the weather share a line: very big text gives a little there, so neither is cut
        if (!wide) { v.setTextViewTextSize(R.id.clock, TypedValue.COMPLEX_UNIT_SP, 21 * hs); v.setTextViewTextSize(R.id.temp, TypedValue.COMPLEX_UNIT_SP, 19 * hs); v.setTextViewTextSize(R.id.title, TypedValue.COMPLEX_UNIT_SP, 12.5f * hs); v.setTextViewTextSize(R.id.cond, TypedValue.COMPLEX_UNIT_SP, 12 * hs); }
        v.setTextViewText(R.id.temp, temp); v.setOnClickPendingIntent(R.id.wx, weather(c)); v.setContentDescription(R.id.wx, said + c.getString(R.string.widget_weather));
        v.setOnClickPendingIntent(R.id.whead, openApp(c, "head/" + today, null, today, null));

        // WHAT COMES FIRST
        String[] s = before3(model) ? new String[]{"Filling this in", "Opening the app is quicker.", "Filling this in"} : says(lead, now, today); String opens = lead == null ? "Opens the app." : "plan".equals(lead.optString("k")) ? "Opens the outing." : "Opens it.";
        PendingIntent go = lead == null || "rest".equals(lead.optString("k")) ? openApp(c, "head/" + today, null, today, null) : lead.has("pg") ? openPlan(c, lead.optString("pg"), lead.optLong("d", today), today) : lead.has("o") ? openApp(c, "lead/" + lead.optString("o"), lead.optString("o"), lead.optLong("d", today), null) : openPlace(c, "lead/" + lead.optString("i"), lead.optString("i"), lead.optLong("d", today));
        Intent goes = new Intent().setData(Uri.parse("fe-mail://lead")).putExtra("go", true);
        if (lead != null && !"rest".equals(lead.optString("k"))) { goes.putExtra("day", lead.optLong("d", today)); if (lead.has("pg")) goes.putExtra("plan", lead.optString("pg")); else if (lead.has("o")) goes.putExtra("open", lead.optString("o")); else goes.putExtra("idea", lead.optString("i")); }
        v.setTextViewText(R.id.wbig, s[0]); v.setTextViewText(R.id.wsub, s[1]); v.setOnClickPendingIntent(R.id.wlead, go); v.setContentDescription(R.id.wlead, s[0] + ". " + s[1] + " " + opens);
        Mail mail = mailOf(c); List<Line> rest = linesFor(c, model, id, lead, now, today);
        if (bar || tiny) {   // one row high: what comes first, or two cells wide just the time and the weather; her empty days off as a few gold words
            boolean chip = off != null && bar && w >= 300; v.setViewVisibility(R.id.offchip, chip ? View.VISIBLE : View.GONE);
            float in1 = w - 172 - (chip ? 40 : 0);
            if (bar && linesOf(c, s[0], 17, true, in1) > 1) v.setTextViewText(R.id.wbig, s[2]);
            if (bar && linesOf(c, s[1], 13.5f, false, in1) > 1) v.setTextViewText(R.id.wsub, brief1(s[1]));
            if (chip) { v.setOnClickPendingIntent(R.id.offchip, openPage(c, "offdays")); v.setContentDescription(R.id.offchip, offSay(off)); }
            if (tiny) v.setViewVisibility(R.id.wbody, View.GONE);
            return v;
        }

        // HOW IT'S SHARED OUT: the words first, as many rows as fit, and the picture takes what's left
        boolean mid = wide && h < 330, low = wide && h < 236; float subSp = wide ? 15 : 14, in = w - 34, bigSp = !wide ? 20 : mid ? 18 : 24; int bigMax = low ? 1 : wide ? 2 : 3, subMax = mid ? 1 : 2; String big = s[0];
        if (mid) {   // a short one says it in one line, as large as fits; a name too long for that, in its short form
            boolean ok = false; for (float t : new float[]{24, 22, 20, 18}) { bigSp = t; if (linesOf(c, big, t, true, in) == 1) { ok = true; break; } }
            if (!ok && !s[2].equals(big)) { big = s[2]; for (float t : new float[]{24, 22, 20, 18}) { bigSp = t; if (linesOf(c, big, t, true, in) == 1) break; } }
        } else if (linesOf(c, big, bigSp, true, in) > 2) big = s[2];
        v.setTextViewText(R.id.wbig, big);
        v.setTextViewTextSize(R.id.wbig, TypedValue.COMPLEX_UNIT_SP, bigSp); v.setTextViewTextSize(R.id.wsub, TypedValue.COMPLEX_UNIT_SP, subSp);
        boolean goldBar = !wide && h < 250 && off != null; String sub = s[1];   // two by two: her empty days off get a line of their own, and the sentence keeps to one
        if (goldBar) { subMax = 1; if (linesOf(c, sub, subSp, false, in) > 1) { sub = brief1(sub); v.setTextViewText(R.id.wsub, sub); } }
        v.setViewVisibility(R.id.offbar, goldBar ? View.VISIBLE : View.GONE);
        if (goldBar) { v.setTextViewText(R.id.offbar, off.optString("t", "Plan " + off.optString("w", "her") + " day off")); v.setOnClickPendingIntent(R.id.offbar, openPage(c, "offdays")); v.setContentDescription(R.id.offbar, offSay(off)); }
        int bl = Math.min(bigMax, linesOf(c, big, bigSp, true, in)), sl = Math.min(subMax, linesOf(c, sub, subSp, false, in)); v.setInt(R.id.wbig, "setMaxLines", bigMax); v.setInt(R.id.wsub, "setMaxLines", subMax);
        float leadH = bl * lineH(c, bigSp, true) * 1.04f + sl * lineH(c, subSp, false) * 1.1f + 9 + (goldBar ? 12 + lineH(c, 14, true) : 0), headH = 7 + 4 + lineH(c, wide ? 24 : 21 * hs, true) + 11 + lineH(c, wide ? 14 : 12.5f * hs, true), rowH = (wide ? 34 : 45) * Math.max(1, fs * .92f), foot = 8;
        boolean instead = low && mail != null && mail.open && mail.access && !mail.swipe(), slide = low && mail != null && mail.swipe();   // a short one: the open emails take the answer's place, and a swipe slides it away with the cover
        if (instead) { leadH = 2; rowH = 31 * Math.max(1, fs * .92f); } v.setViewVisibility(R.id.wlead, instead || slide ? View.GONE : View.VISIBLE);
        boolean words = wide && !low; float under = words ? 8 + 15 * Math.min(1.3f, fs) : 8, picMin = headH + (words ? (mid ? 50 : 60) : 26);
        boolean pic = h >= headH + leadH + foot + 24; float room = h - (pic ? picMin : headH) - leadH - foot - 4;
        int fit = Math.max(0, Math.min(full || mid ? 3 : wide ? (h < 460 ? 4 : 5) : h < 250 ? 0 : 4, (int) Math.floor(room / rowH)));
        boolean swipe = mail != null && mail.swipe() && wide && !full && (slide ? pic : fit >= 2); float swipeH = !swipe ? 0 : slide ? leadH + room : Math.min(rowH * Math.min(3, Math.max(1, fit - 1)), 108 * Math.max(1, fs));
        if (slide && !swipe) v.setViewVisibility(R.id.wlead, View.VISIBLE);
        int take = swipe && slide ? 0 : swipe ? (int) Math.floor((room - swipeH) / rowH) : fit;
        List<Line> L = new ArrayList<>(rest); if (mail != null && !swipe && wide && take > 0) { List<Line> M = mailLines(c, model, mail, take, today); if (take == 1) for (Line r : M) r.rank -= 9; L.addAll(M); }   // with one row, it's theirs
        L.sort((a, b) -> a.rank - b.rank); if (L.size() > take) L = new ArrayList<>(L.subList(0, Math.max(0, take))); L.sort((a, b) -> a.order - b.order);
        float used = L.size() * rowH, spare = slide && swipe ? 0 : Math.max(0, room - used - swipeH);

        // THE PICTURE: the farm sky, and the day on the hill
        if (pic) {
            float ph = picMin + Math.min(spare, Math.max(0, Math.min(w * (wide ? .56f : .8f), picMin + spare) - picMin)); if (full) ph = picMin + (h >= 580 ? 26 : 10);
            Bitmap b = Hill.draw(c, model.optBoolean("sky", true) ? skyFile(model) : null, lead == null ? null : lead.optJSONObject("l"), w, ph, wide ? (ph > 150 ? 20 : 15) : 10, words, lead != null && lead.optLong("d", today) != today ? -1 : clock);
            v.setImageViewBitmap(R.id.wpic, b); v.setViewVisibility(R.id.wpic, View.VISIBLE); v.setViewVisibility(R.id.wline, View.VISIBLE);
            v.setOnClickPendingIntent(R.id.wline, openPage(c, "week")); v.setContentDescription(R.id.wline, "Your day on a line. Opens Our week.");
        } else { v.setViewVisibility(R.id.wpic, View.GONE); v.setViewVisibility(R.id.wline, View.GONE); }
        boolean chip = off != null && wide; for (Line l : L) if (l.order == 30) chip = false;   // no room for its own row: a few gold words by the date
        v.setViewVisibility(R.id.offchip, chip ? View.VISIBLE : View.GONE);
        if (chip) { v.setTextViewText(R.id.offchip, "Plan " + off.optString("w", "her") + " day off"); v.setOnClickPendingIntent(R.id.offchip, openPage(c, "offdays")); v.setContentDescription(R.id.offchip, offSay(off)); v.setTextViewText(R.id.title, ld.format(TITLE)); }

        // THE ROWS
        int box = full ? R.id.wrowsb : R.id.wrows; v.removeAllViews(R.id.wrows); v.removeAllViews(R.id.wrowsb);
        for (Line l : L) v.addView(box, lineView(c, l, rowH, wide));
        v.setViewVisibility(R.id.wrows, !full ? View.VISIBLE : View.GONE); v.setViewVisibility(R.id.wrowsb, full && !L.isEmpty() ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.mlist, View.GONE); if (swipe) mailSwipe(c, v, model, mail, (float) Math.floor(swipeH), today, slide ? new String[]{big, s[1], s[0] + ". " + s[1] + " " + opens} : null, goes);
        v.setViewVisibility(R.id.lhead, full ? View.VISIBLE : View.GONE); v.setViewVisibility(R.id.lbox, full ? View.VISIBLE : View.GONE);
        if (full) list(c, v, model, day, id, today, clock);
        return v;
    }

    /** THE TALL WIDGET'S LIST: the day's events, with their filter (a chip opens all twelve) and stars. */
    private static void list(Context c, RemoteViews v, JSONObject model, JSONObject day, int id, long sel, int clock) {
        boolean isToday = true;
        filt = prefs(c).getString("filt." + id, "all");
        boolean picking = prefs(c).getBoolean("pick." + id, false);
        stars = starsOf(c); starsHere = Build.VERSION.SDK_INT >= 31;
        // a redraw reuses the views on screen, so each part is shown or hidden every time, never just switched on
        v.setViewVisibility(R.id.picker, picking ? View.VISIBLE : View.GONE);
        int fi = fIndex(filt); boolean on = fi > 0 || picking;
        v.setTextViewText(R.id.listt, fi > 0 ? "The next three weeks" : "Also today");
        v.setTextViewText(R.id.filtt, FLAB[fi]);
        v.setInt(R.id.filt, "setBackgroundResource", on ? R.drawable.w_chip_on : R.drawable.w_chip);
        v.setTextColor(R.id.filtt, on ? ON : INK); v.setInt(R.id.filti, "setColorFilter", on ? ON : INK);
        v.setContentDescription(R.id.filt, "Showing " + (fi == 0 ? "all events" : FLAB[fi]) + ". Change the filter");
        v.setOnClickPendingIntent(R.id.filt, mine(c, PICK, id, 0));
        if (picking) {
            v.setOnClickPendingIntent(R.id.picker, mine(c, PICK, id, 1));   // a tap between the filters closes the list
            for (int k = 0; k < PICKS.length; k++) {
                v.setTextViewText(PICKS[k], FLAB[k]); v.setInt(PICKS[k], "setBackgroundResource", k == fi ? R.drawable.w_chip_on : R.drawable.w_chip);
                v.setTextColor(PICKS[k], k == fi ? ON : INK); v.setContentDescription(PICKS[k], "Filter: " + FLAB[k] + (k == fi ? ", on" : "")); v.setOnClickPendingIntent(PICKS[k], mine(c, FILTER, id, k));
            }
        }
        List<RemoteViews> rows = new ArrayList<>(); List<Tap> taps = new ArrayList<>(); List<Long> keys = new ArrayList<>();
        List<JSONObject> open = live(day, "open", isToday, clock), risky = live(day, "risky", isToday, clock), clash = live(day, "clash", isToday, clock), trips = live(day, "trips", isToday, clock), coming = live(day, "coming", false, clock);
        boolean work = day != null && day.optInt("work") == 1;
        if (!"all".equals(filt)) {   // a filter: what matches in the next 3 weeks, by date
            JSONArray up = model.optJSONArray("up"); List<JSONObject> hit = new ArrayList<>();
            for (int j = 0; up != null && j < up.length(); j++) { JSONObject e = up.optJSONObject(j); if (e != null && fits(e, filt)) hit.add(e); }
            for (JSONObject e : hit) { rows.add(row(c, model, e, true, "Iffy".equals(e.optString("s")) ? WORK : 0)); taps.add(new Tap(e.optString("id"), e.optLong("d"), null)); keys.add(((long) e.optString("id").hashCode() << 8) + 3); }
        } else {
            int out = day == null ? 0 : day.optInt("out"), big = day == null ? 0 : day.optInt("big");
            if (work) {
                List<JSONObject> kid = live(day, "kid", isToday, clock);   // his and their little one's things that day, first
                if (!kid.isEmpty()) {
                    rows.add(head(c, day.optString("kl", "You and your little one").replace(" & ", " and ") + ", " + kid.size(), R.drawable.wi_users, SOFT, false)); taps.add(new Tap(null, sel, null)); keys.add(8L);
                    for (JSONObject e : kid) { rows.add(row(c, model, e, false, 0)); taps.add(new Tap(e.optString("id"), sel, null)); keys.add(((long) e.optString("id").hashCode() << 8) + 4); }
                }
                rows.add(head(c, day.optString("wl", "Work day").replace(" · ", ", "), R.drawable.wi_alert, WORK, false)); taps.add(new Tap(null, sel, null)); keys.add(7L);
                for (JSONObject e : live(day, "iffy", isToday, clock)) { rows.add(row(c, model, e, false, WORK)); taps.add(new Tap(e.optString("id"), sel, null)); keys.add(((long) e.optString("id").hashCode() << 8) + 3); }
            }
            for (JSONObject e : open) { rows.add(row(c, model, e, false, 0)); taps.add(new Tap(e.optString("id"), sel, null)); keys.add((long) e.optString("id").hashCode() << 8); }
            if (!risky.isEmpty()) {
                rows.add(head(c, "Weather risk, " + risky.size(), R.drawable.wi_alert, NEED, false)); taps.add(null); keys.add(2L);
                for (JSONObject e : risky) { rows.add(row(c, model, e, false, NEED)); taps.add(new Tap(e.optString("id"), sel, null)); keys.add(((long) e.optString("id").hashCode() << 8) + 1); }
            }
            if (!clash.isEmpty()) { rows.add(head(c, "Clashes with your plans, " + clash.size(), R.drawable.wi_calx, SOFT, true)); taps.add(new Tap(null, sel, "clash")); keys.add(3L); }
            if (big > 0) { rows.add(head(c, day.optString("bl", "Better for older kids") + ", " + big, R.drawable.wi_people, SOFT, true)); taps.add(new Tap(null, sel, "big")); keys.add(9L); }   // hikes and older kids' programs, in the app
            if (out > 0) { rows.add(head(c, "Not for the family, " + out, R.drawable.wi_alert, SOFT, true)); taps.add(new Tap(null, sel, "out")); keys.add(6L); }
            if (!trips.isEmpty()) { rows.add(head(c, trips.size() == 1 ? "A day trip nearby" : trips.size() + " day trips nearby", R.drawable.wi_car, SOFT, true)); taps.add(new Tap(null, sel, "trips")); keys.add(4L); }
            if (!coming.isEmpty()) {
                rows.add(head(c, "Coming up", R.drawable.wi_calendar, SOFT, false)); taps.add(null); keys.add(5L);
                for (JSONObject e : coming) { rows.add(row(c, model, e, true, 0)); taps.add(new Tap(e.optString("id"), sel, null)); keys.add(((long) e.optString("id").hashCode() << 8) + 2); }
            }
        }
        v.setTextViewText(R.id.empty, model.optLong("data", 0) == 0 ? c.getString(R.string.widget_first) : !"all".equals(filt) ? "Nothing for “" + FLAB[fi] + "” in the next three weeks" : "Nothing else today");
        if (picking) { v.setViewVisibility(R.id.list, View.GONE); v.setViewVisibility(R.id.rows, View.GONE); v.setViewVisibility(R.id.empty, View.GONE); }
        else if (Build.VERSION.SDK_INT >= 31) {
            v.setViewVisibility(R.id.list, View.VISIBLE);   // back after the list of filters closes
            v.setViewVisibility(R.id.rows, View.GONE);
            RemoteViews.RemoteCollectionItems.Builder b = new RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(2);
            for (int k = 0; k < rows.size(); k++) { Tap t = taps.get(k); if (t != null) rows.get(k).setOnClickFillInIntent(t.open != null ? R.id.row : R.id.hrow, t.fill()); b.addItem(keys.get(k), rows.get(k)); }
            v.setRemoteAdapter(R.id.list, b.build());
            v.setPendingIntentTemplate(R.id.list, PendingIntent.getActivity(c, 1, new Intent(c, TapActivity.class).setAction(OPEN).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_MUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));   // TapActivity: a row opens the app, its star stays on the Home screen
            v.setEmptyView(R.id.list, R.id.empty);
        } else {
            v.setViewVisibility(R.id.list, View.GONE); v.setViewVisibility(R.id.rows, View.VISIBLE); v.setViewVisibility(R.id.empty, rows.isEmpty() ? View.VISIBLE : View.GONE);
            v.removeAllViews(R.id.rows);
            for (int k = 0; k < rows.size() && k < 7; k++) { Tap t = taps.get(k); if (t != null) rows.get(k).setOnClickPendingIntent(t.open != null ? R.id.row : R.id.hrow, openApp(c, "r" + k + "/" + t.fill().getDataString(), t.open, t.day, t.fold)); v.addView(R.id.rows, rows.get(k)); }
        }
    }
}

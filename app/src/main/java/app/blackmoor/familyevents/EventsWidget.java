package app.blackmoor.familyevents;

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
import android.provider.AlarmClock;
import android.text.format.DateFormat;
import android.util.ArrayMap;
import android.util.Log;
import android.util.SizeF;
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
    private static final String TAG = "EventsWidget", DAY = "app.blackmoor.familyevents.W_DAY", REFRESH = "app.blackmoor.familyevents.W_REFRESH", WEEK = "app.blackmoor.familyevents.W_WEEK", FILTER = "app.blackmoor.familyevents.W_FILTER", PICK = "app.blackmoor.familyevents.W_PICK", PREFS = "widget";
    private static String filt = "all";   // the filter of the widget being drawn (FKEY); "all" is the day view
    // FILTERS, as in the Claude widget it was copied from: each lists what matches in the next 3 weeks, by date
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
    private static final long HOUR = 3_600_000L;
    private static final int COMPACT = 0, TALL = 1, STRIP = 2, CARDS = 3, FULL = 4, TALLW = 5;   // CARDS: the week's picks; FULL: the four things to know too; TALLW: narrow, with the picks
    private static final String[] SLOTS = {"book", "kid", "fam"};
    private static final int[] BADGE = {R.drawable.w_badge0, R.drawable.w_badge1, R.drawable.w_badge2, R.drawable.w_badge3, R.drawable.w_badge4, R.drawable.w_badge5};
    private static final int[] KICON = {R.drawable.wi_book, R.drawable.wi_ticket, R.drawable.wi_gift, R.drawable.wi_palette, R.drawable.wi_bolt, R.drawable.wi_users};
    private static final int[] LIGHT = {0xFF9CD1FF, 0xFFDDBFFF, 0xFFFFA599, 0xFF8CE0C3, 0xFFC6E584, 0xFFE6ECF8};
    private static final String[] KIND = {"Storytime", "Show", "Holiday event", "Make and learn", "Get moving", "Family fun"};
    private static final int GOLD = 0xFFFFC75A, SKY = 0xFF8ED8FF, ROSE = 0xFFFFA393, SOFT = 0xFFC6D5EE, ON_GOLD = 0xFF1A2142;
    private static final int IFFY = 0xFFFFE15A, RED = 0xFFFF7A7A, MINT = 0xFF8CE0C3;   // her work day: yellow inside the family window, red outside it
    private static final DateTimeFormatter TITLE = DateTimeFormatter.ofPattern("EEE, MMM d", Locale.US), WD = DateTimeFormatter.ofPattern("EEE", Locale.US), SHORT = DateTimeFormatter.ofPattern("EEE d", Locale.US), LONG = DateTimeFormatter.ofPattern("EEEE, MMMM d", Locale.US);

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** The app's news: what the widget shows, as the app worked it out (temperatures in °C, the unit to show them in). */
    static void fromApp(Context c, String json) {
        prefs(c).edit().putString("model", json).putLong("got", System.currentTimeMillis()).remove("busy").apply();
        updateAll(c);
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
        RefreshJob.keep(c);
        if (stale(c) || Sites.calendarChanged(c, LocalDate.now(ZONE).atStartOfDay(ZONE).toInstant().toEpochMilli())) RefreshJob.now(c, false);
    }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { update(c, m, id); }
    @Override public void onEnabled(Context c) { RefreshJob.keep(c); }
    @Override public void onDisabled(Context c) { RefreshJob.stop(c); }
    @Override public void onDeleted(Context c, int[] ids) { SharedPreferences.Editor e = prefs(c).edit(); for (int id : ids) e.remove("sel." + id); e.apply(); }

    @Override
    public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        String a = i.getAction();
        int id = i.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (DAY.equals(a) && id != AppWidgetManager.INVALID_APPWIDGET_ID) { prefs(c).edit().putLong("sel." + id, i.getLongExtra("d", 0)).putString("filt." + id, "all").putBoolean("pick." + id, false).apply(); update(c, AppWidgetManager.getInstance(c), id); }   // a day: its full list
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
            long today = LocalDate.now(ZONE).toEpochDay(), sel = prefs(c).getLong("sel." + id, today);
            if (sel < today || sel > today + 13) sel = today;
            if (model == null) { m.updateAppWidget(id, first(c)); return; }
            if (Build.VERSION.SDK_INT >= 31) {
                Map<SizeF, RemoteViews> map = new ArrayMap<>();
                map.put(new SizeF(100, 80), draw(c, model, id, sel, today, COMPACT, false));
                map.put(new SizeF(250, 80), draw(c, model, id, sel, today, COMPACT, true));
                map.put(new SizeF(100, 280), draw(c, model, id, sel, today, TALL, false));
                map.put(new SizeF(100, 400), draw(c, model, id, sel, today, TALLW, false));
                map.put(new SizeF(250, 220), draw(c, model, id, sel, today, STRIP, true));
                map.put(new SizeF(250, 400), draw(c, model, id, sel, today, CARDS, true));
                map.put(new SizeF(250, 560), draw(c, model, id, sel, today, FULL, true));
                m.updateAppWidget(id, new RemoteViews(map));
            } else {
                Bundle o = m.getAppWidgetOptions(id);
                int w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250), h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 180);
                m.updateAppWidget(id, draw(c, model, id, sel, today, w >= 250 && h >= 560 ? FULL : w >= 250 && h >= 400 ? CARDS : w >= 250 && h >= 220 ? STRIP : h >= 400 ? TALLW : h >= 280 ? TALL : COMPACT, w >= 250));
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

    private static int tipIcon(String i) {
        switch (i) {
            case "sun": return R.drawable.wi_sun;
            case "sunset": return R.drawable.wi_sunset;
            case "gift": return R.drawable.wi_gift;
            case "ticket": return R.drawable.wi_ticket;
            default: return R.drawable.wi_tag;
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
    private static PendingIntent nextPick(Context c, int id, String slot, String key) {
        Intent i = new Intent(c, EventsWidget.class).setAction(WEEK).setData(Uri.parse("fe-widget://" + id + "/week/" + slot + "/" + Uri.encode(key))).putExtra("slot", slot).putExtra("key", key);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** The app, at a place from Ideas, on a day. */
    private static PendingIntent openPlace(Context c, String key, String idea, long day) {
        Intent i = new Intent(c, MainActivity.class).setAction(OPEN).setData(Uri.parse("fe-open://" + Uri.encode(key))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra("idea", idea).putExtra("day", day);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** The phone's own alarms (its Clock app), from a tap on the time. */
    private static PendingIntent alarms(Context c) {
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
        RemoteViews v = new RemoteViews(pkg, R.layout.w_root);
        JSONArray days = model.optJSONArray("days");
        JSONObject day = dayAt(days, sel), x = day == null ? null : day.optJSONObject("x"), now = model.optJSONObject("now");
        boolean f = !"C".equals(model.optString("unit", "F")), isToday = sel == today;
        int clock = LocalTime.now(ZONE).toSecondOfDay() / 60;
        long age = System.currentTimeMillis() - model.optLong("data", 0);

        // THE HEAD: the day, its weather
        String hol = day == null ? "" : day.optString("hol"), school = day == null ? "" : day.optString("school");
        String lead = isToday ? "Today · " : sel == today + 1 ? "Tomorrow · " : "";
        v.setTextViewText(R.id.title, wide ? lead + LocalDate.ofEpochDay(sel).format(TITLE) + (!hol.isEmpty() ? " · " + hol : size != COMPACT && !school.isEmpty() ? " · " + school : "") : "");
        v.setOnClickPendingIntent(R.id.clock, alarms(c));
        String sub;
        if (x != null) {
            v.setImageViewResource(R.id.sky, sky(x.optString("g", "cloud"), isToday && now != null && !now.optBoolean("light", true)));
            int set = x.optInt("set", -1);
            sub = deg(x.optDouble("hi"), f) + (f ? "F" : "C") + " / " + deg(x.optDouble("lo"), f) + " · " + x.optString(size == COMPACT ? "short" : "long") + (set > 0 && size != COMPACT ? " · sunset " + hm(c, set) : "");
        } else { v.setViewVisibility(R.id.sky, View.GONE); sub = "No forecast this far ahead"; }
        if (isToday && now != null && now.has("t") && x != null) sub = deg(now.optDouble("t"), f) + " now · " + sub;   // the temperature now, then the day's forecast
        if (age > 24 * HOUR) sub = "Events from " + (age > 48 * HOUR ? (age / (24 * HOUR)) + " days ago" : "yesterday") + " · " + sub;
        if (!wide) sub = (lead.isEmpty() ? LocalDate.ofEpochDay(sel).format(SHORT) + " · " : lead) + (!hol.isEmpty() ? hol + " · " : "") + sub;
        v.setTextViewText(R.id.sub, sub);
        // its filters: a chip on the weather line of a wide widget opens the list of them (a narrow one shows the day)
        filt = wide ? prefs(c).getString("filt." + id, "all") : "all";
        boolean picking = wide && prefs(c).getBoolean("pick." + id, false);
        stars = starsOf(c);
        starsHere = wide && Build.VERSION.SDK_INT >= 31;
        // a redraw reuses the views on screen, so each part is shown or hidden every time, never just switched on
        v.setViewVisibility(R.id.filt, wide ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.picker, picking ? View.VISIBLE : View.GONE);
        if (wide) {
            int fi = fIndex(filt); boolean on = fi > 0 || picking;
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
        }
        if (size == TALL || size == TALLW || size == CARDS || size == FULL) v.setInt(R.id.sub, "setMaxLines", 2);
        v.setOnClickPendingIntent(R.id.head, openApp(c, "head/" + sel, null, sel, null));
        v.setOnClickPendingIntent(R.id.refresh, mine(c, REFRESH, id, 0));
        boolean busy = System.currentTimeMillis() - prefs(c).getLong("busy", 0) < 3 * 60_000L;   // dim while its refresh runs
        v.setInt(R.id.refresh, "setImageAlpha", busy ? 90 : 255);
        v.setContentDescription(R.id.refresh, c.getString(busy ? R.string.widget_refreshing : R.string.widget_refresh));

        // THE WEEK'S DAYS
        if (size == STRIP || size == CARDS || size == FULL) {
            v.removeAllViews(R.id.strip);
            long start = today + ((sel - today) / 7) * 7;
            for (long d = start; d < start + 7; d++) {
                RemoteViews t = new RemoteViews(pkg, R.layout.w_tile);
                JSONObject dd = dayAt(days, d), dx = dd == null ? null : dd.optJSONObject("x");
                boolean on = d == sel;
                LocalDate ld = LocalDate.ofEpochDay(d);
                t.setTextViewText(R.id.wd, d == today ? "Today" : ld.format(WD));
                t.setTextViewText(R.id.dn, String.valueOf(ld.getDayOfMonth()));
                if (dx != null) { t.setImageViewResource(R.id.g, sky(dx.optString("g", "cloud"), false)); t.setTextViewText(R.id.hi, deg(dx.optDouble("hi"), f)); }
                else { t.setViewVisibility(R.id.g, View.GONE); t.setTextViewText(R.id.hi, "–"); }
                t.setInt(R.id.tile, "setBackgroundResource", on ? R.drawable.w_tile_on : d == today ? R.drawable.w_tile_today : R.drawable.w_tile);
                boolean work = dd != null && dd.optInt("work") == 1;
                t.setViewVisibility(R.id.work, work ? View.VISIBLE : View.GONE);
                if (on) { t.setTextColor(R.id.wd, ON_GOLD); t.setTextColor(R.id.dn, ON_GOLD); t.setTextColor(R.id.hi, ON_GOLD); }
                t.setContentDescription(R.id.tile, ld.format(LONG) + (dx != null ? ", high " + deg(dx.optDouble("hi"), f) : "") + (work ? ", work day" : "") + (on ? ", shown" : ""));
                t.setOnClickPendingIntent(R.id.tile, mine(c, DAY, id, d));
                v.addView(R.id.strip, t);
            }
            v.setOnClickPendingIntent(R.id.prev, mine(c, DAY, id, Math.max(today, start - 7)));
            v.setOnClickPendingIntent(R.id.next, mine(c, DAY, id, Math.min(today + 13, start + 7)));
            v.setInt(R.id.prev, "setImageAlpha", start > today ? 255 : 80);
            v.setInt(R.id.next, "setImageAlpha", start + 7 <= today + 13 ? 255 : 80);
        } else v.setViewVisibility(R.id.stripRow, View.GONE);

        // THIS WEEK: three picks, each with its own refresh (which turns that one down)
        JSONObject wk = model.optJSONObject("week");
        if ((size == CARDS || size == FULL || size == TALLW) && wk != null) {
            SharedPreferences p = prefs(c);
            if (p.getLong("wk.k", -1) != wk.optLong("k")) { SharedPreferences.Editor e = p.edit().putLong("wk.k", wk.optLong("k")); for (String sl : SLOTS) e.remove("wk." + sl); e.apply(); }   // a new week starts over
            v.setViewVisibility(R.id.week, View.VISIBLE);
            v.removeAllViews(R.id.picks);
            JSONArray slots = wk.optJSONArray("slots");
            for (int k = 0; slots != null && k < slots.length(); k++) {
                JSONObject sl = slots.optJSONObject(k); if (sl == null) continue;
                String slot = sl.optString("s"), label = sl.optString("l"), no = "\n" + p.getString("wk." + slot, "") + "\n";
                JSONArray cands = sl.optJSONArray("c"); JSONObject o = null; int left = 0;
                for (int j = 0; cands != null && j < cands.length(); j++) { JSONObject cand = cands.optJSONObject(j); if (cand != null && !no.contains("\n" + cand.optString("k") + "\n")) { if (o == null) o = cand; left++; } }
                RemoteViews r = new RemoteViews(pkg, R.layout.w_pick);
                r.setImageViewResource(R.id.picon, "book".equals(slot) ? R.drawable.wi_ticket : "kid".equals(slot) ? R.drawable.wi_users : R.drawable.wi_sun);
                r.setInt(R.id.picon, "setColorFilter", "book".equals(slot) ? GOLD : "kid".equals(slot) ? SKY : MINT);
                if (o == null) { r.setTextViewText(R.id.plabel, label); r.setTextViewText(R.id.ptitle, cands == null || cands.length() == 0 ? ("book".equals(slot) ? "Nothing to book this week" : "Nothing fits this week") : "No more ideas this week"); r.setViewVisibility(R.id.pnext, View.GONE); }
                else {
                    r.setTextViewText(R.id.plabel, label + " · " + o.optString("m"));
                    if (o.has("u")) try {   // Book ahead: the urgency's color (red, yellow, green, blue; deeper is more urgent)
                        int uc = android.graphics.Color.parseColor(o.optString("u")); r.setInt(R.id.picon, "setColorFilter", uc); r.setTextColor(R.id.plabel, uc);
                    } catch (IllegalArgumentException ignored) { }
                    r.setTextViewText(R.id.ptitle, o.optString("t"));
                    r.setContentDescription(R.id.pick, label + ": " + o.optString("t") + ", " + o.optString("m"));
                    r.setOnClickPendingIntent(R.id.pick, o.has("o") ? openApp(c, "wk/" + slot + "/" + o.optString("o"), o.optString("o"), o.optLong("d", today), null) : openPlace(c, "wk/" + slot + "/" + o.optString("p"), o.optString("p"), o.optLong("d", today)));
                    r.setViewVisibility(R.id.pnext, left > 1 ? View.VISIBLE : View.GONE);
                    r.setOnClickPendingIntent(R.id.pnext, nextPick(c, id, slot, o.optString("k")));
                    r.setContentDescription(R.id.pnext, "Another idea: " + label);
                }
                v.addView(R.id.picks, r);
            }
        } else v.setViewVisibility(R.id.week, View.GONE);
        if (picking) v.setViewVisibility(R.id.week, View.GONE);   // the list of filters takes This week's room

        // THE DAY'S EVENTS
        List<RemoteViews> rows = new ArrayList<>();
        List<Tap> taps = new ArrayList<>();
        List<Long> keys = new ArrayList<>();
        List<JSONObject> open = live(day, "open", isToday, clock), risky = live(day, "risky", isToday, clock), clash = live(day, "clash", isToday, clock), trips = live(day, "trips", isToday, clock), coming = live(day, "coming", false, clock);
        boolean cal = model.optBoolean("cal"), work = day != null && day.optInt("work") == 1;
        if (!"all".equals(filt)) {   // a filter: what matches in the next 3 weeks, by date, as in the Claude widget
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

        // FOUR THINGS TO KNOW
        if (size == FULL) {
            JSONArray tips = model.optJSONArray("tips");
            v.removeAllViews(R.id.cardRow1);
            v.removeAllViews(R.id.cardRow2);
            for (int k = 0; k < 4; k++) {
                RemoteViews card = new RemoteViews(pkg, R.layout.w_card);
                JSONObject t = tips == null ? null : tips.optJSONObject(k);
                if (t == null) card.setViewVisibility(R.id.card, View.INVISIBLE);
                else {
                    String i = t.optString("i");
                    card.setImageViewResource(R.id.cicon, tipIcon(i));
                    card.setInt(R.id.cicon, "setColorFilter", "tag".equals(i) ? SKY : "gift".equals(i) ? ROSE : GOLD);   // the next thing to book is gold, like the app
                    card.setTextViewText(R.id.clabel, t.optString("l"));
                    card.setTextViewText(R.id.cvalue, t.optString("v"));
                    card.setContentDescription(R.id.card, t.optString("l") + ": " + t.optString("v"));
                    card.setOnClickPendingIntent(R.id.card, openApp(c, "tip/" + k + "/" + t.optLong("d", today) + "/" + t.optString("o"), t.has("o") ? t.optString("o") : null, t.has("d") ? t.optLong("d") : today, null));   // the next thing to book opens that event
                }
                v.addView(k < 2 ? R.id.cardRow1 : R.id.cardRow2, card);
            }
        } else v.setViewVisibility(R.id.cards, View.GONE);
        return v;
    }
}

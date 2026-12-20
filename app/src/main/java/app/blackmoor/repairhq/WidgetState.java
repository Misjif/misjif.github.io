package app.blackmoor.repairhq;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * What the Home screen widget knows, and what it shows on a given day. The progress is the app's own (the page sends it
 * each time it changes) plus the ticks made on the widget since then, which the app takes in the next time it opens.
 * The day's picks follow the same rules as the Claude widget "Fix of the Day": the day's turn in the rotation of what is
 * still open, or the job that a tap chose today; in bad weather an indoor job comes first.
 */
final class WidgetState {
    /** Where the widget keeps its own few values (SharedPreferences on the phone). put(key, null) removes one. */
    interface Store {
        String get(String key);
        void put(String key, String value);
        default void flush() { }
    }

    static final long HOUR = 3_600_000L;
    private static final Pattern ID = Pattern.compile("[a-z0-9]{1,12}");

    JSONObject snap;   // {done: {id: ISO}, up: {id: ISO}}: the app's progress as it last said; null until the app has run once
    JSONObject ticks = new JSONObject();   // made on the widget and not yet taken in: "f:id" or "u:id" -> {on, at, seq}
    long seq;   // the number of the last tick
    long pinDay = Long.MIN_VALUE;
    String pinFix, pinUp;   // the job that a tap chose today ("another one", or the one just ticked)
    String unit;   // the widget's own °F / °C switch; null: the phone's setting
    JSONObject wx;   // {at: ms, days: [{d: "2026-12-20", hi, lo, p, s, g}]} in °C, mm, cm and km/h, as Open-Meteo sends them
    long wxTry;   // when the weather was last asked for

    // ---------- keeping ----------

    static WidgetState load(Store s) {
        WidgetState w = new WidgetState();
        w.snap = obj(s.get("snap"));
        JSONObject t = obj(s.get("ticks"));
        if (t != null) w.ticks = t;
        w.seq = num(s.get("seq"));
        JSONObject p = obj(s.get("pin"));
        if (p != null) { w.pinDay = p.optLong("day", Long.MIN_VALUE); w.pinFix = text(p, "fix"); w.pinUp = text(p, "up"); }
        String u = s.get("unit");
        w.unit = "fahrenheit".equals(u) || "celsius".equals(u) ? u : null;
        w.wx = obj(s.get("wx"));
        w.wxTry = num(s.get("wxTry"));
        return w;
    }

    void save(Store s) {
        s.put("snap", snap == null ? null : snap.toString());
        s.put("ticks", ticks.toString());
        s.put("seq", Long.toString(seq));
        JSONObject p = new JSONObject();
        try { p.put("day", pinDay); p.put("fix", pinFix); p.put("up", pinUp); } catch (JSONException ignored) { }
        s.put("pin", pinDay == Long.MIN_VALUE ? null : p.toString());
        s.put("unit", unit);
        s.put("wx", wx == null ? null : wx.toString());
        s.put("wxTry", Long.toString(wxTry));
        s.flush();
    }

    // ---------- the progress: the app's, and the widget's own ticks on top ----------

    boolean fixDone(String id) {
        JSONObject t = ticks.optJSONObject("f:" + id);
        return t != null ? t.optBoolean("on") : app("done", id) != null;
    }

    /** When an upkeep job was last done (ISO), or null. */
    String upLast(String id) {
        JSONObject t = ticks.optJSONObject("u:" + id);
        if (t != null) return t.optBoolean("on") ? when(t.opt("at")) : null;
        return app("up", id);
    }

    String app(String part, String id) {
        JSONObject m = snap == null ? null : snap.optJSONObject(part);
        return m == null ? null : when(m.opt(id));
    }

    static long dayOf(String iso, ZoneId z) {
        if (iso == null) return Long.MIN_VALUE;
        try { return Instant.parse(iso).atZone(z).toLocalDate().toEpochDay(); } catch (RuntimeException e) { return Long.MIN_VALUE; }
    }

    // ---------- today ----------

    static final class Today {
        long day;
        boolean bad, fresh, fixIsDone, upIsDone;
        final List<WidgetBook.Fix> fixOpen = new ArrayList<>();
        final List<WidgetBook.Up> upOpen = new ArrayList<>();
        WidgetBook.Fix fix;
        WidgetBook.Up up;
        int done;   // easy fixes done
    }

    Today today(WidgetBook b, long day, ZoneId z) {
        Today t = new Today();
        t.day = day;
        t.fresh = snap == null;
        t.bad = wet(day);
        int month = LocalDate.ofEpochDay(day).getMonthValue() - 1;
        for (WidgetBook.Fix x : b.fixes) if (!fixDone(x.id)) t.fixOpen.add(x);
        for (WidgetBook.Up u : b.ups) if (u.inSeason(month) && !(dayOf(upLast(u.id), z) > day - u.every)) t.upOpen.add(u);
        boolean pinned = pinDay == day;
        WidgetBook.Fix pf = pinned && pinFix != null ? b.fix(pinFix) : null;
        if (pf != null) t.fix = pf;
        else { List<WidgetBook.Fix> dry = new ArrayList<>(); if (t.bad) for (WidgetBook.Fix x : t.fixOpen) if (!x.out) dry.add(x);
            List<WidgetBook.Fix> l = dry.isEmpty() ? t.fixOpen : dry; t.fix = l.isEmpty() ? null : l.get((int) Math.floorMod(day, (long) l.size())); }
        WidgetBook.Up pu = pinned && pinUp != null ? b.up(pinUp) : null;
        if (pu != null) t.up = pu;
        else { List<WidgetBook.Up> dry = new ArrayList<>(); if (t.bad) for (WidgetBook.Up x : t.upOpen) if (!x.out) dry.add(x);
            List<WidgetBook.Up> l = dry.isEmpty() ? t.upOpen : dry; t.up = l.isEmpty() ? null : l.get((int) Math.floorMod(day, (long) l.size())); }
        t.fixIsDone = t.fix != null && fixDone(t.fix.id);
        t.upIsDone = t.up != null && dayOf(upLast(t.up.id), z) == day;
        t.done = b.fixes.size() - t.fixOpen.size();
        return t;
    }

    /** The job after this one in the rotation of what is open (indoors only in bad weather, if any is). */
    static <T> T following(List<T> open, T cur, boolean bad, java.util.function.Predicate<T> outdoors) {
        List<T> pool = new ArrayList<>();
        if (bad) for (T x : open) if (!outdoors.test(x)) pool.add(x);
        if (pool.isEmpty()) pool = open;
        if (pool.isEmpty()) return null;
        return pool.get((pool.indexOf(cur) + 1) % pool.size());
    }

    // ---------- taps on the widget ----------

    /** The ring of a repair: done if it was open, open again if it was done. The job stays the day's pick. */
    boolean tickFix(WidgetBook b, String id, long day, String now) {
        if (b.fix(id) == null) return false;
        boolean is = fixDone(id), app = app("done", id) != null;
        if (!is == app) ticks.remove("f:" + id); else tick("f:" + id, !is, now);
        pin(day, true, id);
        return true;
    }

    /** The ring of an upkeep job: done today, or not done today after all. */
    boolean tickUp(WidgetBook b, String id, long day, String now, ZoneId z) {
        if (b.up(id) == null) return false;
        boolean today = dayOf(upLast(id), z) == day, appToday = dayOf(app("up", id), z) == day;
        if (!today) { if (appToday) ticks.remove("u:" + id); else tick("u:" + id, true, now); }
        else { if (!appToday) ticks.remove("u:" + id); else tick("u:" + id, false, now); }
        pin(day, false, id);
        return true;
    }

    boolean nextFix(WidgetBook b, String from, long day, ZoneId z) {
        Today t = today(b, day, z);
        WidgetBook.Fix cur = from != null && b.fix(from) != null ? b.fix(from) : t.fix, n = following(t.fixOpen, cur, t.bad, x -> x.out);
        if (n == null) return false;
        pin(day, true, n.id);
        return true;
    }

    boolean nextUp(WidgetBook b, String from, long day, ZoneId z) {
        Today t = today(b, day, z);
        WidgetBook.Up cur = from != null && b.up(from) != null ? b.up(from) : t.up, n = following(t.upOpen, cur, t.bad, x -> x.out);
        if (n == null) return false;
        pin(day, false, n.id);
        return true;
    }

    boolean fahrenheit(boolean phone) { return unit != null ? unit.equals("fahrenheit") : phone; }

    void switchUnit(boolean phone) { unit = fahrenheit(phone) ? "celsius" : "fahrenheit"; }

    private void pin(long day, boolean fix, String id) {
        if (pinDay != day) { pinDay = day; pinFix = null; pinUp = null; }
        if (fix) pinFix = id; else pinUp = id;
    }

    private void tick(String key, boolean on, String at) {
        JSONObject o = new JSONObject();
        try { o.put("on", on); o.put("at", at); o.put("seq", ++seq); ticks.put(key, o); } catch (JSONException ignored) { }
    }

    // ---------- the app's side ----------

    /** The page's progress after a change; took: the last widget tick it has taken in. Returns whether anything changed. */
    boolean fromApp(JSONObject o) {
        JSONObject s = new JSONObject();
        try { s.put("done", clean(o.optJSONObject("done"))); s.put("up", clean(o.optJSONObject("up"))); } catch (JSONException ignored) { }
        boolean changed = snap == null || !snap.toString().equals(s.toString());
        snap = s;
        long took = o.optLong("took", 0);
        List<String> gone = new ArrayList<>();   // not removed while going through the keys: Android's keys() is live
        for (Iterator<String> k = ticks.keys(); k.hasNext(); ) {
            String key = k.next();
            JSONObject t = ticks.optJSONObject(key);
            if (t == null || t.optLong("seq", 0) <= took) gone.add(key);
        }
        for (String key : gone) ticks.remove(key);
        return changed || !gone.isEmpty();
    }

    /** The ticks for the page to take in, oldest first: {seq, ticks: [{k: "f" or "u", id, on, at}]}. They stay until the page says it took them. */
    String forApp() {
        List<JSONObject> l = new ArrayList<>();
        for (Iterator<String> k = ticks.keys(); k.hasNext(); ) {
            String key = k.next();
            JSONObject t = ticks.optJSONObject(key);
            if (t == null || key.length() < 3) continue;
            JSONObject o = new JSONObject();
            try { o.put("k", key.substring(0, 1)); o.put("id", key.substring(2)); o.put("on", t.optBoolean("on")); o.put("at", t.optString("at")); o.put("seq", t.optLong("seq")); } catch (JSONException ignored) { }
            l.add(o);
        }
        l.sort((x, y) -> Long.compare(x.optLong("seq"), y.optLong("seq")));
        JSONArray a = new JSONArray();
        for (JSONObject o : l) a.put(o);
        JSONObject r = new JSONObject();
        try { r.put("seq", seq); r.put("ticks", a); } catch (JSONException ignored) { }
        return r.toString();
    }

    private static JSONObject clean(JSONObject m) throws JSONException {
        JSONObject o = new JSONObject();
        if (m == null) return o;
        for (Iterator<String> k = m.keys(); k.hasNext(); ) {
            String id = k.next(), v = when(m.opt(id));
            if (ID.matcher(id).matches() && v != null) o.put(id, v);
        }
        return o;
    }

    private static String when(Object v) {
        if (!(v instanceof String) || ((String) v).length() > 40) return null;
        try { Instant.parse((String) v); return (String) v; } catch (RuntimeException e) { return null; }
    }

    // ---------- the weather ----------

    /** Open-Meteo's daily forecast, kept in its own units: °C, mm of rain, cm of snow, km/h of gusts. */
    static JSONObject readWeather(String body, long now) throws JSONException {
        JSONObject d = new JSONObject(body).getJSONObject("daily");
        JSONArray time = d.getJSONArray("time"), hi = d.optJSONArray("temperature_2m_max"), lo = d.getJSONArray("temperature_2m_min"),
                p = d.optJSONArray("precipitation_sum"), s = d.optJSONArray("snowfall_sum"), g = d.optJSONArray("wind_gusts_10m_max");
        JSONArray days = new JSONArray();
        for (int i = 0; i < time.length(); i++) {
            double h = num(hi, i, Double.NaN), l = num(lo, i, Double.NaN);
            String day = time.optString(i, "");
            if (Double.isNaN(h) || Double.isNaN(l) || !day.matches("\\d{4}-\\d{2}-\\d{2}")) continue;
            JSONObject x = new JSONObject();
            x.put("d", day); x.put("hi", h); x.put("lo", l); x.put("p", num(p, i, 0)); x.put("s", num(s, i, 0)); x.put("g", num(g, i, 0));
            days.put(x);
        }
        if (days.length() == 0) throw new JSONException("no days");
        JSONObject w = new JSONObject();
        w.put("at", now); w.put("days", days);
        return w;
    }

    private static double num(JSONArray a, int i, double fallback) {
        Object v = a == null ? null : a.opt(i);
        return v instanceof Number && !Double.isNaN(((Number) v).doubleValue()) ? ((Number) v).doubleValue() : fallback;
    }

    JSONObject wxOn(long day) {
        JSONArray a = wx == null ? null : wx.optJSONArray("days");
        if (a == null) return null;
        for (int i = 0; i < a.length(); i++) {
            JSONObject x = a.optJSONObject(i);
            if (x != null && day(x) == day) return x;
        }
        return null;
    }

    private static long day(JSONObject x) {
        try { return LocalDate.parse(x.optString("d")).toEpochDay(); } catch (RuntimeException e) { return Long.MIN_VALUE; }
    }

    /** Under 40°F or wet: too cold for caulk and sealant, so outdoor jobs wait. */
    boolean wet(long day) {
        JSONObject w = wxOn(day);
        return w != null && (w.optDouble("hi", 99) < 4.5 || w.optDouble("p", 0) >= 2.5 || w.optDouble("s", 0) > 0);
    }

    /** The weather's line on the widget: the first threat to the house in 3 days, else today's high and low. */
    static final class Sky {
        final String icon;   // sun, temp, snow, drop, wind
        final boolean calm, temp;   // temp: it shows degrees, so a tap switches °F and °C
        final List<String[]> ps = new ArrayList<>();   // {head, advice}, from the fullest to the shortest

        Sky(String icon, boolean calm, boolean temp) { this.icon = icon; this.calm = calm; this.temp = temp; }
    }

    Sky sky(long day, long now, ZoneId z, Locale loc, boolean h24, boolean phoneF, boolean us) {
        JSONArray a = wx == null ? null : wx.optJSONArray("days");
        if (a == null) return null;
        List<JSONObject> days = new ArrayList<>();
        for (int i = 0; i < a.length(); i++) {
            JSONObject x = a.optJSONObject(i);
            long n = x == null ? -1 : day(x) - day;
            if (n >= 0 && n <= 2) days.add(x);
        }
        if (days.isEmpty()) return null;
        boolean F = fahrenheit(phoneF);
        long at = wx.optLong("at", now), got = Instant.ofEpochMilli(at).atZone(z).toLocalDate().toEpochDay();
        String age = now - at > 6 * HOUR ? " · as of " + (got == day ? "" : weekday(got, false, loc) + " ")
                + DateTimeFormatter.ofPattern(h24 ? "H" : "h a", loc).format(Instant.ofEpochMilli(at).atZone(z)) : "";
        for (JSONObject x : days) {
            long n = day(x) - day;
            double lo = x.optDouble("lo"), hi = x.optDouble("hi"), s = x.optDouble("s", 0), p = x.optDouble("p", 0), g = x.optDouble("g", 0);
            if (lo <= -6.7) return hit("temp", true, "Hard freeze", "Freeze", deg(lo, F), "Drip the faucets on outside walls", "Let faucets drip", n, day, loc, age);
            if (s >= 5) return hit("snow", false, "Snow", "Snow", us ? fixed(s / 2.54) + " in" : Math.round(s) + " cm", "Keep both heat pumps clear", "Clear the heat pumps", n, day, loc, age);
            if (p >= 25) return hit("drop", false, "Heavy rain", "Rain", us ? fixed(p / 25.4) + " in" : Math.round(p) + " mm", "Check the sump and downspouts", "Check the sump", n, day, loc, age);
            if (g >= 72) return hit("wind", false, "Gusts", "Gusts", us ? Math.round(g / 1.609) + " mph" : Math.round(g) + " km/h", "Secure patio furniture and bins", "Secure loose items", n, day, loc, age);
            if (hi >= 35) return hit("temp", true, "Hot", "Hot", deg(hi, F), "Check both HVAC filters", "Check HVAC filters", n, day, loc, age);
        }
        JSONObject d0 = days.get(0);
        long n0 = day(d0) - day;
        String v = deg(d0.optDouble("hi"), F) + " / " + deg(d0.optDouble("lo"), F), m = (n0 == 0 && wet(day) ? "Indoor fixes today" : "Fine for outdoor fixes") + age;
        Sky k = new Sky("sun", true, true);
        k.ps.add(new String[]{(n0 != 0 ? "Tomorrow " : "Today ") + v, m});
        k.ps.add(new String[]{v, m});
        return k;
    }

    private static Sky hit(String icon, boolean temp, String full, String brief, String v, String advice, String shortAdvice, long n, long day, Locale loc, String age) {
        Sky k = new Sky(icon, false, temp);
        k.ps.add(new String[]{full + " " + on(n, true, day, loc) + " · " + v, advice + age});
        k.ps.add(new String[]{brief + " " + on(n, false, day, loc) + " · " + v, shortAdvice + age});
        k.ps.add(new String[]{brief + " " + on(n, false, day, loc), v + " · " + shortAdvice + age});
        return k;
    }

    private static String on(long n, boolean full, long day, Locale loc) {
        if (n == 0) return "today";
        if (n == 1 && full) return "tomorrow";
        return weekday(day + n, full, loc);
    }

    private static String weekday(long day, boolean full, Locale loc) {
        return LocalDate.ofEpochDay(day).getDayOfWeek().getDisplayName(full ? TextStyle.FULL : TextStyle.SHORT, loc);
    }

    static String deg(double c, boolean F) { return F ? Math.round(c * 9 / 5 + 32) + "°F" : Math.round(c) + "°C"; }

    private static String fixed(double v) { return String.format(Locale.ROOT, "%.1f", v); }

    // ---------- small things ----------

    private static JSONObject obj(String s) {
        if (s == null || s.isEmpty()) return null;
        try { return new JSONObject(s); } catch (JSONException e) { return null; }
    }

    private static long num(String s) {
        try { return s == null ? 0 : Long.parseLong(s); } catch (NumberFormatException e) { return 0; }
    }

    private static String text(JSONObject o, String k) {
        Object v = o.opt(k);
        return v instanceof String && ID.matcher((String) v).matches() ? (String) v : null;
    }
}

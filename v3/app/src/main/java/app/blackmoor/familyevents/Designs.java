package app.blackmoor.familyevents;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * 3.2: HOW THE WIDGET LOOKS. Three designs, his pick for each widget (Settings, The widget; or press and hold it on the Home screen), and
 * each has all of it: the time and the next alarm, the date, the weather, the day on a line, what comes first, the next things, his emails
 * under a shutter, directions, and on a tall one the day's events with their filter and stars.
 *   THE HILL (w_main): the day as a line on a hill under the farm sky (Hill.java), 3.0's, finished.
 *   THE LINE (w_dayline, w_dayline2): the clock is the dot that says now, and the day hangs under it, stop by stop.
 *   THE DIAL (w_dial): the day around the clock (Dial.java), with five buttons that say what they open.
 * A widget is drawn for the exact size it's shown at: the words first, then as much of the rest as fits. What goes first when it's small: the
 * third row, the second, the high and the low, the day's name. What never goes: the time, the weather, what's next, and the shutter.
 * What the words are and what a tap does is EventsWidget's; this only puts it together.
 */
final class Designs {
    static final String HILL = "hill", LINE = "line", DIAL = "dial";
    private static final ZoneId ZONE = ZoneId.of("America/New_York");
    private static final long MIN = 60_000L, HOUR = 3_600_000L;
    private static final int GOLD = Hill.GOLD, SOFT = Hill.SOFT, INK = Hill.INK, NAP = Hill.NAP, WORK = Hill.WORK;
    private static final DateTimeFormatter LONG = DateTimeFormatter.ofPattern("EEEE, MMMM d", Locale.US), TITLE = DateTimeFormatter.ofPattern("EEE, MMM d", Locale.US), SHORT = DateTimeFormatter.ofPattern("EEE d", Locale.US), WD = DateTimeFormatter.ofPattern("EEE", Locale.US);

    private final Context c; private final String pkg; private final JSONObject m, day, lead, off; private final int id, clock; private final long today, now; private final float w, h, fs, den; private final boolean wide;
    private final EventsWidget.Mail mail; private final List<EventsWidget.Line> rest; private final String[] s; private final String opens, alarm, look; private final PendingIntent go;   // look: the shutter's, his pick
    private boolean small = false, chipOn = false;   // the dial, two cells wide; her empty days off, as a few gold words
    private RemoteViews v;      // the one being put together
    private String cond = "";   // the high and the low, as said on this size

    private Designs(Context c, JSONObject m, int id, long today, float w, float h) {
        this.c = c; this.m = m; this.id = id; this.today = today; this.w = w; this.h = h; pkg = c.getPackageName(); now = System.currentTimeMillis(); clock = LocalTime.now(ZONE).toSecondOfDay() / 60;
        fs = c.getResources().getConfiguration().fontScale; den = c.getResources().getDisplayMetrics().density; wide = w >= 230;
        day = EventsWidget.dayAt(m.optJSONArray("days"), today); lead = EventsWidget.leadOf(m, now); off = m.optJSONObject("off"); mail = EventsWidget.mailOf(c); rest = EventsWidget.linesFor(c, m, id, lead, now, today); alarm = alarmOf(c, m, now);
        s = whole(EventsWidget.before3(m) ? new String[]{"Filling this in", "Opening the app is quicker.", "Filling this in"} : EventsWidget.says(lead, now, today));
        opens = lead == null ? "Opens the app." : "plan".equals(lead.optString("k")) ? "Opens the outing." : "Opens it."; go = EventsWidget.openLead(c, lead, today); look = Shutter.lookOf(m.optString("shut"));
    }

    /** For its picture in Settings: the widget as it is now, shut. */
    static RemoteViews still(Context c, JSONObject m, String design, long today, float w, float h) {
        Designs d = new Designs(c, m, AppWidgetManager.INVALID_APPWIDGET_ID, today, w, h); if (d.mail != null) { d.mail.open = false; if ("swipe".equals(d.mail.how)) d.mail.how = "tap"; }
        return d.pick(design);
    }
    /** A name with a hyphen in it ("Joseph-Beth") stays in one piece when a line breaks. */
    private static String[] whole(String[] s) { String[] o = new String[s.length]; for (int i = 0; i < s.length; i++) o[i] = s[i].replaceAll("(?<=\\p{L})-(?=\\p{L})", "\u2011"); return o; }

    static RemoteViews draw(Context c, JSONObject m, String design, int id, long today, float w, float h) {
        return new Designs(c, m, id, today, w, h).pick(design);
    }
    private RemoteViews pick(String design) {
        if (h < 108) return wide ? bar() : hill();
        if (DIAL.equals(design) && !wide) return dialSmall();
        if (DIAL.equals(design) && h >= 170) return dial();
        if (LINE.equals(design) && wide && h >= 170) return line();
        return hill();
    }

    // ---------- THE PIECES EVERY DESIGN IS MADE OF ----------

    /** The phone's next alarm, his Clock app's: "6:30", or "6:30 Mon" when it's more than a day off. "" with none, or when he turned it off. */
    static String alarmOf(Context c, JSONObject m, long now) {
        if (m == null || !m.optBoolean("alarm", true)) return "";
        AlarmManager am = c.getSystemService(AlarmManager.class); AlarmManager.AlarmClockInfo a = am == null ? null : am.getNextAlarmClock(); long t = a == null ? 0 : a.getTriggerTime();
        if (t <= now || t - now > 7 * 24 * HOUR) return "";
        ZonedDateTime z = Instant.ofEpochMilli(t).atZone(ZoneId.systemDefault()); int n = z.getHour() * 60 + z.getMinute();
        String at = EventsWidget.h24(c) ? String.format(Locale.US, "%d:%02d", n / 60, n % 60) : (n / 60 % 12 == 0 ? 12 : n / 60 % 12) + String.format(Locale.US, ":%02d", n % 60) + (n >= 720 ? " PM" : "");   // the morning goes without saying
        return t - now < 24 * HOUR ? at : at + " " + z.format(WD);
    }

    private float hi(float sp, float max) { return fs > max ? sp * max / fs : sp; }   // large type grows with his text size only up to `max` times
    private float lh(float sp, boolean medium) { return EventsWidget.lineH(c, sp, medium); }
    private float wd(String t, float sp, boolean medium) { return EventsWidget.wideOf(c, t, sp, medium); }
    private int px(float dp) { return Math.round(dp * den); }
    private void size(int view, float sp) { v.setTextViewTextSize(view, TypedValue.COMPLEX_UNIT_SP, sp); }
    private void show(int view, boolean on) { v.setViewVisibility(view, on ? View.VISIBLE : View.GONE); }
    private void tall(RemoteViews r, int view, float dp) { if (Build.VERSION.SDK_INT >= 31) r.setViewLayoutHeight(view, dp, TypedValue.COMPLEX_UNIT_DIP); }

    /** THE TIME (and the next alarm beside it), THE DATE AND THE WEATHER, each its own tap: his clock, his calendar and his weather app. The
     *  widest way to say the date that fits is used: `room` is what it has, in dp. */
    // 3.10: on a wide hill the high and the low stand beside the temperature, small, in two lines: under it they covered the farmhouse. In full where
    // there's room beside the alarm, else H and L; tomorrow's high once what's next is tomorrow
    private boolean beside, brief;
    private String hilo(JSONObject x, boolean f) {
        JSONObject tm = EventsWidget.dayAt(m.optJSONArray("days"), today + 1), tx = tm == null ? null : tm.optJSONObject("x"); boolean late = clock >= 1080 && lead != null && lead.optLong("d", today) > today && tx != null;
        return late ? (brief ? "Tmrw" : "Tomorrow") + "\n" + EventsWidget.deg(tx.optDouble("hi"), f) : (brief ? "H " : "High ") + EventsWidget.deg(x.optDouble("hi"), f) + "\n" + (brief ? "L " : "Low ") + EventsWidget.deg(x.optDouble("lo"), f);
    }
    private float besideWide(float tempSp) { float z = hi(12.5f, 1.3f); return 36 + wd("40°", tempSp, true) + 9 + wd(brief ? "Tmrw" : "Tomorrow", z, true); }
    private void head(float clockSp, float tempSp, float dateSp, float condSp, float room, boolean alarmFits, boolean level) {
        JSONObject x = day == null ? null : day.optJSONObject("x"), nw = m.optJSONObject("now"); boolean f = !"C".equals(m.optString("unit", "F")); long age = now - m.optLong("data", 0);
        String clk = m.optString("clk", "auto"), to = Taps.label(c, "date"), hol = day == null ? "" : day.optString("hol"), school = day == null ? "" : day.optString("school");
        v.setCharSequence(R.id.clock, "setFormat12Hour", "24".equals(clk) ? "HH:mm" : "h:mm"); v.setCharSequence(R.id.clock, "setFormat24Hour", "12".equals(clk) ? "h:mm" : "24".equals(clk) ? "HH:mm" : "H:mm");
        size(R.id.clock, clockSp); v.setOnClickPendingIntent(R.id.wclk, EventsWidget.alarms(c)); show(R.id.wal, alarmFits && !alarm.isEmpty()); v.setTextViewText(R.id.walt, alarm);
        v.setContentDescription(R.id.walt, "Next alarm " + alarm);   // the time reads itself out
        // the date, and with it the holiday or a day with no school; or, when the events are old, how old
        LocalDate ld = LocalDate.ofEpochDay(today); String more = age > 24 * HOUR ? "events from " + (age > 48 * HOUR ? (age / (24 * HOUR)) + " days ago" : "yesterday") : !hol.isEmpty() ? hol : school.isEmpty() ? "" : school.substring(0, 1).toLowerCase(Locale.US) + school.substring(1);
        String date = null; String[] ways = more.isEmpty() ? new String[]{ld.format(LONG), ld.format(TITLE), ld.format(SHORT)} : new String[]{ld.format(TITLE) + ", " + more, ld.format(LONG), ld.format(TITLE), ld.format(SHORT)};
        for (String d : ways) { date = d; if (wd(d, dateSp, true) <= room) break; }
        v.setTextViewText(R.id.title, date); size(R.id.title, dateSp); v.setOnClickPendingIntent(R.id.title, EventsWidget.nori(c)); v.setContentDescription(R.id.title, ld.format(LONG) + (more.isEmpty() ? "" : ", " + more) + ". Opens " + (to != null ? to : "your family calendar") + ".");
        // the weather now, with the day's high and low; tomorrow's once what's next is tomorrow
        String temp = "–", said = "No forecast yet. "; cond = "";
        if (x != null) {
            boolean hasNow = nw != null && nw.has("t") && now - nw.optLong("at", 0) < 3 * HOUR;   // an old reading isn't "now"
            v.setImageViewResource(R.id.sky, hasNow ? EventsWidget.sky(nw.optString("g", x.optString("g", "cloud")), !nw.optBoolean("light", true)) : EventsWidget.sky(x.optString("g", "cloud"), false)); show(R.id.sky, true);
            temp = EventsWidget.deg(hasNow ? nw.optDouble("t") : x.optDouble("hi"), f); String hi = EventsWidget.deg(x.optDouble("hi"), f), lo = EventsWidget.deg(x.optDouble("lo"), f); JSONObject tm = EventsWidget.dayAt(m.optJSONArray("days"), today + 1), tx = tm == null ? null : tm.optJSONObject("x");
            boolean late = clock >= 1080 && lead != null && lead.optLong("d", today) > today && tx != null; cond = late ? EventsWidget.deg(tx.optDouble("hi"), f) + (wide ? " tomorrow" : " tmrw") : wide ? "High " + hi + ", low " + lo : hi + " / " + lo;
            said = (hasNow ? "Now " : "High ") + temp + ", " + x.optString("long") + ", high " + hi + ", low " + lo + ". " + (late ? "Tomorrow, high " + EventsWidget.deg(tx.optDouble("hi"), f) + ". " : "");
        } else { show(R.id.sky, false); if (wide) cond = "No forecast yet"; }
        if (beside) { v.setTextViewText(R.id.hilo, x == null ? "" : hilo(x, f)); size(R.id.hilo, hi(12.5f, 1.3f)); show(R.id.hilo, x != null); show(R.id.cond, x == null); }
        v.setTextViewText(R.id.cond, cond); size(R.id.cond, condSp); v.setTextViewText(R.id.temp, temp); size(R.id.temp, tempSp); v.setOnClickPendingIntent(R.id.wx, EventsWidget.weather(c)); v.setContentDescription(R.id.wx, said + c.getString(R.string.widget_weather));
        if (level) v.setViewPadding(R.id.wxr, 0, 0, 0, px(Math.max(2, lh(clockSp, true) * .512f + lh(dateSp, true) + (beside && x != null ? 14 : -lh(condSp, false)) - Math.max(30, lh(tempSp, true)) * .5f)));   // the middle of its numbers at the middle of the time's
        v.setOnClickPendingIntent(R.id.whead, EventsWidget.openApp(c, "head/" + today, null, today, null));
    }
    /** How wide the weather is, in dp (its two lines, whichever is wider). */
    private float wxWide(float tempSp, float condSp) { return Math.max(36 + wd("100°", tempSp, true), wd(wide ? "High 100°, low 100°" : "100° / 100°", condSp, false)); }
    private float alarmWide(float sp) { return alarm.isEmpty() ? 0 : 29 + wd(alarm, sp, true); }

    /** WHAT COMES FIRST, as large as fits across `in`: in one line down to `least`, then (with `max` 2 or more) in two; a name too long for that in its
     *  short form. Returns how high it is, in dp. */
    private float lead(float in, float top, float least, int max, float subSp, int subMax) {
        String big = s[0], sub = s[1]; float sp = -1; int bl = 1; least = Math.min(least, top); if (fs > 1.4f && wide) { max = 1; subMax = 1; least = top * .75f; } subSp = hi(subSp, 1.5f);   // very large text: one line each
        for (String t : new String[]{s[0], s[2]}) { for (float z = top; z >= least; z -= 1.5f) if (EventsWidget.linesOf(c, t, z, true, in) == 1) { sp = z; big = t; break; } if (sp > 0) break; }
        if (sp < 0) {
            sp = max > 1 ? Math.max(least, top - 3) : least; big = EventsWidget.linesOf(c, s[0], sp, true, in) <= max ? s[0] : s[2]; while (sp > 14 && EventsWidget.linesOf(c, big, sp, true, in) > max) sp -= 1; bl = Math.min(max, EventsWidget.linesOf(c, big, sp, true, in));
        }
        if (subMax == 1 && EventsWidget.linesOf(c, sub, subSp, false, in) > 1) sub = EventsWidget.brief1(sub);
        int sl = Math.min(subMax, EventsWidget.linesOf(c, sub, subSp, false, in));
        v.setTextViewText(R.id.wbig, big); size(R.id.wbig, sp); v.setInt(R.id.wbig, "setMaxLines", max); v.setTextViewText(R.id.wsub, sub); size(R.id.wsub, subSp); v.setInt(R.id.wsub, "setMaxLines", subMax);
        v.setOnClickPendingIntent(R.id.wlead, go); v.setContentDescription(R.id.wlead, s[0] + ". " + s[1] + " " + opens);
        return bl * lh(sp, true) * 1.04f + sl * lh(subSp, false) * 1.12f + 8;
    }

    /** THE NEXT THINGS, the most useful ones there's room for, a row each. */
    private int rows(int box, int n, float rowH) {
        List<EventsWidget.Line> L = new ArrayList<>(rest); L.sort((a, b) -> a.rank - b.rank); if (L.size() > n) L = new ArrayList<>(L.subList(0, Math.max(0, n))); L.sort((a, b) -> a.order - b.order);
        v.removeAllViews(box); float col = 56; if (wide) for (EventsWidget.Line l : L) if (l.icon == 0) col = Math.max(col, Math.min(96, 10 + wd(l.a, hi(14.5f, 1.3f), true)));   // 3.10: "Jan 16" in bold needs more than "Tue"
        for (EventsWidget.Line l : L) v.addView(box, EventsWidget.lineView(c, l, rowH, wide, col)); show(box, !L.isEmpty() || box == R.id.wrows);
        boolean chip = off != null && !has(L, 30) && (wide || h >= w + 90 && box == R.id.wrows && small); chipOn = chip; show(R.id.offchip, chip);   // her days off with nothing planned, and no room for their row: a few gold words
        if (chip) { v.setTextViewText(R.id.offchip, "Plan " + off.optString("w", "her") + " day off"); v.setOnClickPendingIntent(R.id.offchip, EventsWidget.openPage(c, "offdays")); v.setContentDescription(R.id.offchip, EventsWidget.offSay(off)); }
        return L.size();
    }
    private static boolean has(List<EventsWidget.Line> L, int order) { for (EventsWidget.Line l : L) if (l.order == order) return true; return false; }

    private String skyNow() { return m.optBoolean("sky", true) ? EventsWidget.skyFile(m) : null; }
    private boolean picking() { return EventsWidget.prefs(c).getBoolean("pick." + id, false); }   // 3.3: a tall one's filters are open: the rows over them make way
    private JSONObject ground() { return lead == null ? null : lead.optJSONObject("l"); }
    private int nowAt() { return lead != null && lead.optLong("d", today) != today ? -1 : clock; }   // the dot that says now, when the line is today's

    // ---------- THE SHUTTER ----------
    private boolean open() { return opened() && !mail.swipe(); }
    private boolean opened() { return mail != null && mail.open && mail.access; }   // the round ones open with a tap, whatever his pick for the wide one
    private String count() { return !mail.access ? (mail.gneed ? "Sign in to Gmail again" : "Email is off") : mail.fresh == 0 ? "No new email" : mail.fresh + " new"; }
    private String mailSay() { return !mail.access ? (mail.gneed ? "Google asks you to sign in to Gmail again. Opens the app’s email settings." : "Email is off. Opens the app to turn it on.") : "Emails, covered. " + (mail.fresh == 0 ? "None new. " : (mail.fresh == 1 ? "One new. " : mail.fresh == 2 ? "Two new. " : "Three new. ")); }

    /** The shutter's picture in his look (Shutter.java), lit when something new has come. Frost shows the hour's sky through it, if the painted sky is on. */
    private android.graphics.Bitmap cover(float wDp, float hDp, float corner, boolean lit) { return Shutter.draw(c, wDp, hDp, corner, lit, look, skyNow()); }

    /** Shut: the cover and how many are new, a third of the way in. 3.10: no box around it and no "Open" (28 Dec): the whole strip opens it, or the eye in
     *  the corner when he picked that; only email that's off says what to press. inList: a page of the swipe's list, which has its own height. */
    private RemoteViews shutter(float wDp, float hDp, boolean inList) {
        RemoteViews r = new RemoteViews(pkg, R.layout.w_shut); tall(r, R.id.shut, hDp); float hh = Build.VERSION.SDK_INT >= 31 ? hDp : 60, ls = hi(15, 1.5f); boolean lit = mail.access && mail.fresh > 0;
        boolean corner = mail.access && "corner".equals(mail.how) && !inList; String left = count(), right = mail.access ? "" : mail.gneed ? "Sign in" : "Turn it on";
        float ww = 27 + wd(left, ls, true), end = corner ? 58 : right.isEmpty() ? 14 : 26 + wd(right, ls, true); boolean fits = 14 + ww + end <= wDp; if (!corner && !fits) { right = ""; end = 14; }
        float x = Math.max(14, Math.min(wDp * .37f - ww / 2, wDp - end - ww));   // its middle a little left of the strip's
        r.setImageViewBitmap(R.id.shpic, Shutter.draw(c, wDp, hh, Math.min(18, hh * .32f), lit, look, skyNow(), x + ww / 2, ww)); r.setInt(R.id.shi, "setColorFilter", lit ? GOLD : INK);   // gold, like the light: something new
        r.setViewPadding(R.id.shl, px(x), 0, 0, 0); r.setTextViewText(R.id.sht, left); r.setTextViewTextSize(R.id.sht, TypedValue.COMPLEX_UNIT_SP, ls); r.setTextViewText(R.id.shrt, right); r.setTextViewTextSize(R.id.shrt, TypedValue.COMPLEX_UNIT_SP, ls);
        r.setViewVisibility(R.id.shr, corner || !right.isEmpty() ? View.VISIBLE : View.GONE); r.setViewVisibility(R.id.shrt, right.isEmpty() ? View.GONE : View.VISIBLE); r.setViewVisibility(R.id.shri, corner ? View.VISIBLE : View.GONE);
        if (inList) r.setContentDescription(R.id.shut, mailSay() + "Swipe up to show them.");
        else if (!mail.access) { r.setOnClickPendingIntent(R.id.shut, EventsWidget.openPage(c, "mail")); r.setContentDescription(R.id.shut, mailSay()); }
        else if (corner) { r.setOnClickPendingIntent(R.id.shr, EventsWidget.mailCover(c, true)); r.setContentDescription(R.id.shr, "Show the emails"); r.setOnClickPendingIntent(R.id.shut, EventsWidget.mailCover(c, null)); r.setContentDescription(R.id.shut, mailSay() + "The corner button shows them."); }
        else { r.setOnClickPendingIntent(R.id.shut, EventsWidget.mailCover(c, true)); r.setContentDescription(R.id.shut, mailSay() + "Tap to show them."); }
        return r;
    }

    /** Shut, as a round button: his pick of how it opens is for the wide one; a round one is its own corner, and a tap opens it (or, open, covers them). */
    private RemoteViews round(float size) {
        RemoteViews r = new RemoteViews(pkg, R.layout.w_rnd); boolean lit = mail.access && mail.fresh > 0, op = opened();
        r.setImageViewBitmap(R.id.rndpic, cover(size, size, size / 2, lit)); r.setImageViewResource(R.id.rndi, op ? R.drawable.wi_eyeoff : R.drawable.wi_mail); r.setInt(R.id.rndi, "setColorFilter", mail.access ? INK : GOLD);
        r.setViewVisibility(R.id.rndn, lit && !op ? View.VISIBLE : View.GONE); r.setTextViewText(R.id.rndn, String.valueOf(mail.fresh)); r.setTextViewTextSize(R.id.rndn, TypedValue.COMPLEX_UNIT_SP, hi(13, 1.3f));
        r.setOnClickPendingIntent(R.id.rnd, !mail.access ? EventsWidget.openPage(c, "mail") : EventsWidget.mailCover(c, !op)); r.setContentDescription(R.id.rnd, op ? "Cover the emails" : mailSay() + (mail.access ? "Tap to show them." : ""));
        return r;
    }

    private float mailRow() { return Math.max(30, lh(15, false) + 11); }   // the least an email's row needs
    private float openH(int n, boolean foot) { return 13 + 4 + Math.max(1, n) * mailRow() + (foot ? 48 : 8); }   // 3.3: the foot is a finger tall (48), to touch
    /** 3.3: what the emails' rows can have more of what's spare, up to a finger tall (48) each, so none is hard to touch where there's room. */
    private float roomier(int n, float spare) { return Math.min(Math.max(0, spare), Math.max(1, n) * Math.max(0, 48 - mailRow())); }
    /** Whether there's room under them for when they shut: only once all of his emails fit (without it, the eye is by the first one). */
    private boolean footIn(float room) { return openH(mail.count, true) <= room || openH(fitOf(room, false), true) <= room && fitOf(room, false) >= mail.count; }
    /** As many of the emails as `room` holds (at least one), up to his pick. */
    private int fitOf(float room, boolean foot) { int n = Math.max(1, mail.count); while (n > 1 && openH(n, foot) > room) n--; return n; }

    /** Open: the slats folded at the top, the emails, and when it covers itself (the eye does it now). inList: the swipe's second page. */
    private RemoteViews emails(float wDp, float hDp, int n, boolean foot, boolean inList) {
        RemoteViews r = new RemoteViews(pkg, R.layout.w_shutopen); if (inList || Build.VERSION.SDK_INT >= 31) tall(r, R.id.mopen, hDp); r.setImageViewBitmap(R.id.mfold, Shutter.fold(c, wDp, 13, look, skyNow())); r.removeAllViews(R.id.mrows);
        for (int k = 0; k < Math.max(1, Math.min(n, mail.count)); k++) {
            JSONObject o = mail.items == null || mail.count == 0 ? null : mail.items.optJSONObject(k); RemoteViews e = new RemoteViews(pkg, R.layout.w_mail); String key = o == null ? "" : o.optString("k"), from = o == null ? "" : o.optString("f"), about = o == null ? "" : o.optString("s");
            e.setTextViewText(R.id.mwho, o == null ? "No new email yet" : EventsWidget.mailWords(from, mail.who ? "" : about)); e.setTextViewText(R.id.mat, o == null ? "" : EventsWidget.when(c, m, o.optLong("at"), today)); String say = o == null ? "No new email yet. Opens your email app." : "Email from " + from + (mail.who ? "" : ": " + about) + ". Opens it.";
            if (inList) e.setOnClickFillInIntent(R.id.mrow, o == null ? new Intent().setData(Uri.parse("fe-mail://app")) : new Intent().setData(Uri.parse("fe-mail://" + k + "/" + Uri.encode(key))).putExtra("k", key)); else e.setOnClickPendingIntent(R.id.mrow, o == null ? EventsWidget.mailApp(c) : EventsWidget.mailOpen(c, key, k));
            e.setContentDescription(R.id.mrow, say); boolean eye = k == 0 && !foot && !inList; e.setViewVisibility(R.id.meye, eye ? View.VISIBLE : View.GONE); if (eye) e.setOnClickPendingIntent(R.id.meye, EventsWidget.mailCover(c, false));
            r.addView(R.id.mrows, e);
        }
        r.setViewVisibility(R.id.mfoot, foot ? View.VISIBLE : View.GONE);
        if (foot) {
            r.setTextViewText(R.id.mfoott, inList ? "Swipe down to cover them" : mail.auto <= 0 ? (wDp < 220 ? "Open" : "Open until you cover them") : wDp < 220 ? "Shuts in " + mail.auto + " min" : mail.auto == 1 ? "Covers itself in a minute" : "Covers itself in " + mail.auto + " minutes"); r.setViewVisibility(R.id.mfooti, inList ? View.GONE : View.VISIBLE);
            if (!inList) { r.setOnClickPendingIntent(R.id.mfoot, EventsWidget.mailCover(c, false)); r.setContentDescription(R.id.mfoot, "Cover the emails"); }
        }
        return r;
    }

    /** The emails in their place in a wide design: the shutter, the emails, or (a swipe) a list of the two. `hDp` is what it has, the space over it included. */
    private void mailAt(float hDp, float gap, float wDp, int n, boolean foot) {
        show(R.id.mlist, false); show(R.id.mslot, false); v.removeAllViews(R.id.mslot); if (mail == null || hDp <= 0) return;
        if (mail.swipe()) { swipe(shutter(wDp, hDp - gap, true), emails(wDp, hDp - gap, n, foot, true), hDp - gap); v.setViewPadding(R.id.mlist, 0, 0, 0, 0); return; }
        show(R.id.mslot, true); v.setViewPadding(R.id.mslot, 0, px(gap), 0, 0); v.addView(R.id.mslot, open() ? emails(wDp, hDp - gap, n, foot, false) : shutter(wDp, hDp - gap, false));
    }
    /** The swipe (Android 12 on): a list of two pages, the shutter first; each is exactly as tall as the list. */
    @android.annotation.TargetApi(31)
    private void swipe(RemoteViews shut, RemoteViews card, float hDp) {
        show(R.id.mlist, true); tall(v, R.id.mlist, hDp); v.setRemoteAdapter(R.id.mlist, new RemoteViews.RemoteCollectionItems.Builder().setHasStableIds(true).setViewTypeCount(2).addItem(1L, shut).addItem(2L, card).build());
        v.setPendingIntentTemplate(R.id.mlist, PendingIntent.getActivity(c, 3, new Intent(c, MailOpen.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_MUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        // the widget can't tell when he swiped, so with "shuts again" set it slides back to the shutter at every redraw, and redraws after his
        // minutes while the phone is in use (an alarm that never wakes it)
        if (mail.auto > 0) { v.setScrollPosition(R.id.mlist, 0); EventsWidget.recoverLater(c, mail.auto); }
    }

    // ---------- 1. THE HILL ----------
    private RemoteViews hill() {
        v = new RemoteViews(pkg, R.layout.w_main); boolean full = wide && h >= 540, low = wide && h < 236, mid = wide && !low && h < 330, big = wide && !low && !mid, bar1 = !wide && h < 108;
        // THE TOP: how large the time is goes by how tall the widget is
        float cl = hi(big ? 40 : mid ? 34 : low ? 29 : 22, big ? 1.15f : 1.2f), te = hi(big ? 28 : mid ? 25 : low ? 23 : 19, big ? 1.15f : 1.2f), da = hi(low ? 14 : wide ? 15 : 12.5f, wide ? 1.5f : 1.1f), co = hi(low ? 13 : wide ? 14 : 12, wide ? 1.5f : 1.1f), padT = low ? 8 : wide ? 12 : 9;
        if (!wide && Build.VERSION.SDK_INT >= 31) { tall(v, R.id.sky, 22); v.setViewLayoutWidth(R.id.sky, 22, TypedValue.COMPLEX_UNIT_DIP); } v.setViewPadding(R.id.wclk, px(6), px(padT), px(wide ? 10 : 0), 0); v.setViewPadding(R.id.wal, px(low ? 8 : 10), 0, 0, px(big ? 12 : mid ? 10 : 8)); beside = wide; float al = 6 + wd("00:00", cl, true) + alarmWide(14) + 10; if (wide) { brief = false; brief = w - 28 - 16 - besideWide(te) < al || low; }
        float wxw = wide ? besideWide(te) : wxWide(te, co) - 8, left = w - 28 - 16 - wxw; if (!wide) while (cl > 14 && 6 + wd("00:00", cl, true) > left) cl -= 1;
        head(cl, te, da, co, left - 14, wide && al <= left, true);
        float headH = padT + lh(cl, true) + lh(da, true) + 4;
        if (bar1) { show(R.id.wbody, false); return v; }
        // WHAT COMES FIRST. On a short one it shares its row with the round shutter
        boolean rnd = low && mail != null && !mail.swipe(), op = open(), slide = low && mail != null && mail.swipe(); float in = w - 36 - (rnd || slide ? 72 : 0), pad = low ? 10 : 14, gap = 8; v.setViewPadding(R.id.wbody, px(20), 0, px(16), px(pad));
        float leadH = big ? lead(in, hi(27, 1.3f), 22, h >= 400 ? 2 : 1, 16, h >= 400 ? 2 : 1) : mid ? lead(in, hi(24, 1.3f), 18, 1, 15, 1) : low ? lead(in, hi(23, 1.3f), 17, 1, 15, 1) : lead(in, hi(20, 1.2f), 17, h < 230 ? 2 : 3, 14, h < 250 ? 1 : 2);
        if (low) leadH = Math.max(leadH, rnd ? 66 : 0);
        // two by two: her empty days off get a line of their own
        boolean gold = !wide && h < 250 && off != null; show(R.id.offbar, gold); if (gold) { v.setTextViewText(R.id.offbar, off.optString("t", "Plan " + off.optString("w", "her") + " day off")); v.setOnClickPendingIntent(R.id.offbar, EventsWidget.openPage(c, "offdays")); v.setContentDescription(R.id.offbar, EventsWidget.offSay(off)); leadH += 12 + lh(14, true); }
        // HOW IT'S SHARED OUT: the picture's least, the emails, as many rows as fit, and the picture takes what's left
        boolean words = wide && !low; float under = words ? 8 + 15 * Math.min(1.3f, fs) : 8, sag = big ? 20 : wide ? (low ? 11 : 14) : 10, picMin = headH + (words ? sag + 17 + under : sag + 16 + (low && op ? 0 : 6)); boolean pic = h >= picMin + leadH + pad;
        if (!pic) picMin = headH + 10; float room = h - picMin - leadH - pad, rowH = (wide ? 36 : 45) * Math.max(1, fs * .92f);
        float mailH = 0; int n = 0; boolean foot = false, aside = false;   // aside: the open emails take the answer's place
        if (mail != null && !low && (wide || h >= 330)) {
            float shut = (big ? 50 : h >= 285 ? 48 : 44) * (fs > 1.3f ? 1.1f : 1);
            if (mail.swipe()) { n = fitOf(Math.max(shut, room - gap - rowH), false); mailH = gap + Math.max(shut, Math.min(room - gap, openH(n, false))); }
            else if (op) { if (openH(Math.min(2, mail.count), false) + gap > room) { aside = true; room += leadH - 2; } foot = footIn(room - gap); n = fitOf(room - gap, foot); mailH = gap + openH(n, foot); }
            else mailH = gap + shut;
        } else if (rnd && op) { aside = true; room += leadH - 2; n = fitOf(room - 2, false); mailH = Math.min(room, 2 + openH(n, false)); }
        int most = full ? (h >= 680 ? 3 : 2) : big ? 3 : mid ? 2 : low ? 0 : h < 250 ? 0 : 3; if (mail == null && wide && !low) most++; if (full && picking()) most = 0;
        float list = full ? 44 + 3 * 56 : 0; int fit = Math.max(0, Math.min(most, (int) Math.floor((room - mailH - list + 2) / rowH))), got = full ? rows(R.id.wrowsb, fit, rowH) : rows(R.id.wrows, fit, rowH); if (gold) show(R.id.offchip, false);
        if (off != null && wide && !gold) {   // the gold words beside the date only where both fit whole
            String gw = "Plan " + off.optString("w", "her") + " day off", dt = null; LocalDate ld = LocalDate.ofEpochDay(today); for (String t : new String[]{ld.format(TITLE), ld.format(SHORT)}) if (wd(t, da, true) + wd(gw, 14, true) + 28 <= left) { dt = t; break; }
            if (chipOn) { if (dt == null) show(R.id.offchip, false); else v.setTextViewText(R.id.title, dt); }
        }
        float spare = Math.max(0, room - mailH - list - got * rowH);
        if (op && mailH > 0) { float more = roomier(n, spare); mailH += more; spare -= more; }
        // THE EMAILS
        if (slide) slide(leadH + Math.max(0, room), in); else { show(R.id.wleadrow, !aside); mailAt(mailH, low ? 2 : gap, w - 36, n, foot); }
        show(R.id.wround, rnd && !op); if (rnd && !op) { v.removeAllViews(R.id.wround); v.addView(R.id.wround, round(58)); }
        // THE PICTURE: the farm sky, and the day on the hill
        show(R.id.wpic, pic); show(R.id.wline, pic);
        if (pic) {
            float ph = picMin + (full ? Math.min(spare, 26) : slide ? 0 : Math.min(spare, Math.max(0, w * (wide ? .56f : .8f) - picMin)));
            v.setImageViewBitmap(R.id.wpic, Hill.draw(c, skyNow(), ground(), w, ph, wide && ph < 150 && big ? 16 : sag, words, nowAt())); v.setOnClickPendingIntent(R.id.wline, EventsWidget.openPage(c, "week")); v.setContentDescription(R.id.wline, "Your day on a line. Opens Our week.");
        }
        show(R.id.wrows, !full); tallList(full);
        return v;
    }
    /** A short hill whose emails open with a swipe: what comes first is on the shutter's page, and slides away with it. */
    private void slide(float hDp, float in) {
        RemoteViews cov = new RemoteViews(pkg, R.layout.w_mailcov); tall(cov, R.id.mcrow, hDp); cov.setOnClickFillInIntent(R.id.mclead, EventsWidget.goes(lead, today)); cov.setContentDescription(R.id.mclead, s[0] + ". " + s[1] + " " + opens);
        String big = EventsWidget.linesOf(c, s[0], 21, true, in) == 1 ? s[0] : s[2]; cov.setTextViewText(R.id.mcbig, big); cov.setTextViewText(R.id.mcsub, EventsWidget.linesOf(c, s[1], 15, false, in) == 1 ? s[1] : EventsWidget.brief1(s[1]));
        cov.setImageViewBitmap(R.id.mcpic, cover(58, 58, 29, mail.access && mail.fresh > 0)); cov.setViewVisibility(R.id.mcn, mail.fresh > 0 ? View.VISIBLE : View.GONE); cov.setTextViewText(R.id.mcn, String.valueOf(mail.fresh)); cov.setContentDescription(R.id.mcshut, mailSay() + "Swipe up to show them.");
        show(R.id.wleadrow, false); show(R.id.mslot, false); swipe(cov, emails(w - 36, hDp, fitOf(hDp, false), false, true), hDp);
    }
    private void tallList(boolean full) { show(R.id.lhead, full); show(R.id.lbox, full); if (full) EventsWidget.list(c, v, m, day, id, today, clock); }

    // ---------- 2. THE LINE ----------
    private RemoteViews line() {
        boolean full = h >= 540, small = h < 300; v = new RemoteViews(pkg, small ? R.layout.w_dayline2 : R.layout.w_dayline); boolean op = open(); float in = w - 36;
        float cl = hi(small ? 38 : 50, 1.1f), te = hi(small ? 25 : 28, 1.15f), da = hi(small ? 15 : 17, 1.4f), co = hi(14, 1.4f), wxw = wxWide(te, co), left = small ? in - 92 - wxw - 14 : in - wxw - 14;
        head(cl, te, da, co, left - 8, (small ? left : in - 92) >= wd("00:00", cl, true) + alarmWide(14) + 12, small);
        // THE TOP: the date and the weather, then the clock as the dot on the line
        float headH = small ? 9 + lh(cl, true) + lh(da, true) + 9 : Math.max(13 + Math.max(30, lh(te, true)) + 4 + lh(co, false) + 8, 19 + lh(da, true) + 10), nowH = small ? 0 : lh(cl, true), pad = small ? 10 : 14, stopH = 14 + lh(hi(16, 1.5f), true) + 3 + lh(hi(14, 1.5f), false) + 2, last = 14 + lh(hi(16, 1.5f), true) + 8, gap = 8;
        float room = h - headH - nowH - pad, shut = mail == null || small ? 0 : (h >= 360 ? 58 : 50) + gap, list = full ? 44 + 3 * 56 : 0, rowH = 36 * Math.max(1, fs * .92f), mailH = shut; int n = 0; boolean foot = false;
        List<JSONObject> L = stopsOf(); int keep = 1;
        if (op) { float r = small ? room : room - (h >= 360 ? stopH : 0); if (small) keep = 0; else if (h < 360) keep = 0; foot = footIn(r - (small ? 0 : gap)); n = fitOf(r - (small ? 0 : gap), foot); mailH = (small ? 0 : gap) + openH(n, foot); }
        else if (mail != null && !small && mail.swipe()) { n = fitOf(Math.max(shut - gap, room - gap - stopH * 2), false); mailH = gap + Math.max(shut - gap, openH(n, false)); }
        // as many stops as there's room for, the ones that matter first; then rows
        float have = room - mailH - list, used = 0; int most = op && keep == 0 ? 0 : Math.min(full ? 4 : 5, L.size()); List<JSONObject> S = new ArrayList<>(); boolean brief = false;
        for (; most > 0; most--) { S = pickStops(L, most); used = stopsH(S, stopH, last, false); brief = false; if (used <= have + 1) break; used = stopsH(S, stopH, last, true); brief = "nap".equals(S.get(S.size() - 1).optString("k")); if (brief && used <= have + 1 || most == 1) break; }
        if (most == 0) { S = new ArrayList<>(); used = 0; } L = S;
        v.removeAllViews(R.id.wstops); for (int i = 0; i < L.size(); i++) v.addView(R.id.wstops, stop(L.get(i), i, L.size(), stopH, last, brief && i == L.size() - 1, small && i == L.size() - 1 && mail != null && !op)); show(R.id.wstops, !L.isEmpty()); v.setViewVisibility(R.id.wdotl, L.isEmpty() ? View.INVISIBLE : View.VISIBLE); v.setInt(R.id.wdotl, "setColorFilter", 0x4DFFFFFF);
        float spare = have - used; int got = 0;
        if (!small) { int fit = full && picking() ? 0 : Math.max(0, Math.min(3, (int) Math.floor((spare - 4) / rowH))); got = rows(full ? R.id.wrowsb : R.id.wrows, fit, rowH); spare = Math.max(0, spare - got * rowH); show(R.id.wrows, !full); }
        if (op && !small && mailH > 0) { float more = roomier(n, spare); mailH += more; spare -= more; }
        float air = small ? 0 : Math.min(spare, 44); if (!small) v.setViewPadding(R.id.whead, 0, 0, 0, px(air));   // what's left shows more of the painting
        if (small) { show(R.id.mslot, op); v.removeAllViews(R.id.mslot); if (op) v.addView(R.id.mslot, emails(in, room, n, foot, false)); show(R.id.wround, mail != null && !op); v.removeAllViews(R.id.wround); if (mail != null && !op) v.addView(R.id.wround, round(50)); }
        else mailAt(mailH, gap, in, n, foot);
        // THE PICTURE: the plan's own painting, or the sky
        JSONArray a = lead == null ? null : lead.optJSONArray("a"); String sky = skyNow(), art = sky == null ? null : a != null && !"rest".equals(lead.optString("k")) ? "art/" + a.optString(0) : "sky/" + sky; boolean night = art != null && !art.startsWith("sky/") && (sky.startsWith("night") || sky.endsWith("-night"));
        android.graphics.Bitmap b = art == null ? null : Hill.head(c, art, a == null || art.startsWith("sky/") ? 50 : a.optInt(1, 50), a == null || art.startsWith("sky/") ? 66 : a.optInt(2, 60), w, headH + nowH + air + (small ? 34 : 62), headH + air * .6f, night); show(R.id.wpic, b != null); if (b != null) v.setImageViewBitmap(R.id.wpic, b);
        if (!small) tallList(full);
        return v;
    }

    /** The day's stops still ahead: the app's (widgetmodel.js, widgetStops), with a pick's own among them. */
    private List<JSONObject> stopsOf() {
        List<JSONObject> L = new ArrayList<>(); long d = lead == null ? today : lead.optLong("d", today); JSONObject all = m.optJSONObject("stops"); JSONArray a = all == null ? null : all.optJSONArray(String.valueOf(d)), own = lead == null ? null : lead.optJSONArray("s");
        for (JSONArray q : new JSONArray[]{own, a}) for (int i = 0; q != null && i < q.length(); i++) { JSONObject o = q.optJSONObject(i); if (o != null && o.optLong("u") > now && o.optLong("a") <= now) L.add(o); }
        L.sort((p, q) -> Long.compare(p.optLong("t"), q.optLong("t")));
        if (L.isEmpty()) try { L.add(new JSONObject().put("t", now).put("u", now + HOUR).put("i", "moon").put("h", s[0]).put("p", s[1]).put("any", 1)); } catch (org.json.JSONException ignored) { }
        return L;
    }
    private static float stopsH(List<JSONObject> L, float each, float last, boolean brief) { return L.isEmpty() ? 0 : (L.size() - 1) * each + (brief || !L.get(L.size() - 1).has("p") && L.get(L.size() - 1).optInt("c") != 1 ? last : each); }
    /** Which of them to show when there isn't room for all: what comes first and its leaving, then the soonest. */
    private List<JSONObject> pickStops(List<JSONObject> L, int n) {
        if (L.size() <= n) return L; List<JSONObject> out = new ArrayList<>(); String pg = lead == null ? "" : lead.optString("pg");
        for (int pass = 0; pass < 4 && out.size() < n; pass++) for (JSONObject o : L) {
            if (out.size() >= n || out.contains(o)) continue; boolean mine = !pg.isEmpty() && pg.equals(o.optString("g")) || "gh".equals(o.optString("k")) || o.optInt("any") == 1;
            if (pass == 0 ? mine && (o.optInt("c") == 1 || !"".equals(o.optString("k")) && !"ink".equals(o.optString("k"))) : pass == 1 ? mine && "ink".equals(o.optString("k")) : pass == 2 ? o.optInt("x") != 1 : true) out.add(o);
        }
        out.sort((p, q) -> Long.compare(p.optLong("t"), q.optLong("t"))); return out;
    }

    private RemoteViews stop(JSONObject o, int i, int n, float hDp, float shortDp, boolean brief, boolean endFree) {
        RemoteViews r = new RemoteViews(pkg, R.layout.w_stop); long t = o.optLong("t"), d = Instant.ofEpochMilli(t).atZone(ZONE).toLocalDate().toEpochDay(); String k = o.optString("k"), title = o.optString("h"), p = brief ? "" : o.optString("p"); int col = "nap".equals(k) ? NAP : "work".equals(k) ? WORK : 0; boolean last = i == n - 1, count = o.optInt("c") == 1, home = "Head back".equals(title);
        ZonedDateTime z = Instant.ofEpochMilli(t).atZone(ZONE); int min = z.getHour() * 60 + z.getMinute(); String at = o.optInt("any") == 1 ? (d == today ? "Now" : "Any") : EventsWidget.h24(c) ? String.format(Locale.US, "%d:%02d", min / 60, min % 60) : (min / 60 % 12 == 0 ? 12 : min / 60 % 12) + String.format(Locale.US, ":%02d", min % 60), say = at;
        if (count && d == today) {   // how long until it's time to go, or that it is
            long left = Math.round((t - now) / (double) MIN); if (left <= 1) { title = home ? "Time to head back" : "Time to leave"; } else if (left <= 90) p = "In " + EventsWidget.mins(left) + "." + (p.isEmpty() ? "" : " " + p);
        }
        if (d != today && i == 0) { if ("work".equals(k)) at = z.format(WD); else p = EventsWidget.dayWord(d, today) + "." + (p.isEmpty() ? "" : " " + p); }
        r.setTextViewTextSize(R.id.stime, TypedValue.COMPLEX_UNIT_SP, hi(15, 1.12f)); r.setTextViewTextSize(R.id.stitle, TypedValue.COMPLEX_UNIT_SP, hi(16, 1.5f)); r.setTextViewTextSize(R.id.ssub, TypedValue.COMPLEX_UNIT_SP, hi(14, 1.5f)); r.setTextViewText(R.id.stime, at); r.setTextColor(R.id.stime, "work".equals(k) ? WORK : INK); r.setImageViewResource(R.id.sicon, iconOf(o.optString("i"))); r.setInt(R.id.sicon, "setColorFilter", col != 0 ? col : "ink".equals(k) || "gh".equals(k) ? INK : SOFT);
        boolean thick = "ink".equals(k) || col != 0; int bar = thick ? R.id.sthick : R.id.sthin; r.setViewVisibility(R.id.sthick, thick ? View.VISIBLE : View.GONE); r.setViewVisibility(R.id.sthin, thick ? View.GONE : View.VISIBLE); r.setImageViewResource(bar, last ? R.drawable.w_lnfade : R.drawable.w_ln); r.setInt(bar, "setColorFilter", col != 0 ? col : thick ? INK : 0x4DFFFFFF);
        r.setTextViewText(R.id.stitle, title); r.setTextColor(R.id.stitle, "nap".equals(k) ? NAP : INK); r.setTextViewText(R.id.ssub, p); r.setViewVisibility(R.id.ssub, p.isEmpty() ? View.GONE : View.VISIBLE); if (Build.VERSION.SDK_INT >= 31) r.setInt(R.id.srow, "setMinimumHeight", px(p.isEmpty() && last ? shortDp : hDp));
        PendingIntent dir = count && d == today && !home ? EventsWidget.drive(c, m, o.optString("g"), now) : home ? EventsWidget.driveHome(c) : null; r.setViewVisibility(R.id.sgo, dir == null || endFree ? View.GONE : View.VISIBLE); if (dir != null) { r.setOnClickPendingIntent(R.id.sgo, dir); r.setContentDescription(R.id.sgo, home ? "Directions home" : "Directions to it"); }
        if (endFree) r.setViewPadding(R.id.srow, 0, 0, px(62), 0);
        PendingIntent tap = "gh".equals(k) || o.optInt("any") == 1 && !o.has("g") ? go : o.has("g") ? EventsWidget.openPlan(c, o.optString("g"), d, today) : EventsWidget.openPage(c, o.optString("n", "week")); r.setOnClickPendingIntent(R.id.srow, tap);
        r.setContentDescription(R.id.srow, say + ", " + title + (p.isEmpty() ? "" : ". " + p) + " Opens it.");
        return r;
    }
    private static int iconOf(String n) {
        switch (n) {
            case "car": return R.drawable.wi_car; case "home": return R.drawable.wi_home; case "moon": return R.drawable.wi_moon; case "brief": return R.drawable.wi_brief; case "sunset": return R.drawable.wi_sunset; case "leaf": return R.drawable.wi_leaf; case "book": return R.drawable.wi_book;
            case "ticket": return R.drawable.wi_ticket; case "gift": return R.drawable.wi_gift; case "palette": return R.drawable.wi_palette; case "bolt": return R.drawable.wi_bolt; case "users": return R.drawable.wi_users; case "horse": return R.drawable.wi_horse; case "tree": return R.drawable.wi_tree;
            case "slide": return R.drawable.wi_slide; case "balloon": return R.drawable.wi_balloon; case "museum": return R.drawable.wi_museum; case "bag": return R.drawable.wi_bag; case "calendar": return R.drawable.wi_calendar; default: return R.drawable.wi_pin;
        }
    }

    // ---------- 3. THE DIAL ----------
    private RemoteViews dial() {
        v = new RemoteViews(pkg, R.layout.w_dial); boolean full = h >= 540, strip = h < 280, op = opened(); float fl = hi(13, 1.1f), fiveH = 50 + 6 + lh(fl, true) + 2, pad = 12, gap = 8;
        // HOW LARGE IT IS: as wide as leaves the words beside it their room, and as tall as leaves the buttons theirs
        float side = 132 * Math.min(1.3f, Math.max(1, fs)), r = Math.min(98, Math.min((w - 18 - side) / 2 - Dial.AROUND, (strip ? h - 8 : h - 6 - fiveH - pad) / 2 - Dial.AROUND)); if (op && !strip && !full) r = Math.min(r, Math.max(62, (h - 6 - gap - openH(mail.count, false) - pad) / 2 - Dial.AROUND)); r = Math.max(50, r); float box = 2 * (r + Dial.AROUND), rc = w - 18 - box - 2;
        float k = r / 98, cl = hi(45 * k, 1.1f), te = hi(strip ? 25 : 28, 1.15f), da = hi(Math.max(12.5f, 15 * Math.min(1, k + .08f)), 1.2f), co = hi(14, 1.25f), face = 2 * (r - 11);
        head(cl, te, da, co, face * .78f, r >= 70 && alarmWide(hi(13, 1.2f)) <= face * .72f && fs <= 1.4f, false); size(R.id.walt, hi(13, 1.2f)); v.setImageViewBitmap(R.id.wpic, Dial.draw(c, skyNow(), ground(), r, 11 * Math.max(.8f, k), nowAt())); v.setOnClickPendingIntent(R.id.wpic, EventsWidget.openPage(c, "week")); v.setContentDescription(R.id.wpic, "Your day around the clock. Opens Our week.");
        // BESIDE IT: the weather, and what comes first
        float side1 = box - (strip ? (mail != null ? 58 : 0) : 0) - 10 - Math.max(30, lh(te, true)) - 4 - 10; boolean hl = side1 - lh(co, false) > (strip ? 60 : 84) && wd(cond, co, false) <= rc; show(R.id.cond, hl); if (hl) side1 -= lh(co, false);
        int subs = (int) Math.floor((side1 - 8 - 8 - 2 * lh(hi(19, 1.25f), true) * 1.05f) / (lh(14, false) * 1.12f)); lead(rc, hi(19, 1.25f), 17, 2, 14, Math.max(1, Math.min(3, subs)));
        show(R.id.wround, strip); if (strip) { v.removeAllViews(R.id.wround); if (mail != null) v.addView(R.id.wround, round(46)); v.addView(R.id.wround, goButton()); }
        // UNDER IT: two rows (or the emails), then the five buttons
        float room = h - box - 6 - pad, rowH = 34 * Math.max(1, fs * .92f), list = full ? 44 + 3 * 56 : 0; boolean five = !strip; int n = 0; boolean foot = false; float mailH = 0;
        if (op && !strip) { float have = room - fiveH - list; five = have >= gap + openH(Math.max(1, mail.count), true); float r1 = five ? have : room - list; foot = footIn(r1 - gap); n = fitOf(r1 - gap, foot); mailH = gap + openH(n, foot); }
        int fit = strip ? 0 : Math.max(0, Math.min(full ? (picking() ? 0 : 2) : 3, (int) Math.floor((room - (five ? fiveH : 0) - mailH - list + 2) / rowH))), got = rows(full ? R.id.wrowsb : R.id.wrows, fit, rowH); show(R.id.wrows, !full); if (strip) show(R.id.offchip, false);
        if (op && strip) { show(R.id.wbody, false); return dialEmails(box, rc); }
        show(R.id.mlist, false); show(R.id.mslot, false); v.removeAllViews(R.id.mslot); if (op && !strip) { mailH += roomier(n, room - (five ? fiveH : 0) - mailH - list - got * rowH); show(R.id.mslot, true); v.setViewPadding(R.id.mslot, 0, px(gap), 0, px(five ? gap : 0)); v.addView(R.id.mslot, emails(w - 36, mailH - gap, n, foot, false)); }
        show(R.id.fslot, five); v.setViewPadding(R.id.fslot, 0, 0, 0, px(full ? 8 : 0)); v.removeAllViews(R.id.fslot); if (five) v.addView(R.id.fslot, five(fl)); show(R.id.wbody, !strip); tallList(full);
        return v;
    }
    /** A short dial, opened: the emails take the place of the weather and what comes first, beside the clock. */
    private RemoteViews dialEmails(float box, float rc) {
        show(R.id.wx, false); show(R.id.wlead, false); show(R.id.wround, true); v.removeAllViews(R.id.wround); boolean foot = footIn(box - 14); int n = fitOf(box - 14, foot); float hh = Math.min(box - 14, openH(n, foot) + roomier(n, box - 14 - openH(n, foot))); v.addView(R.id.wround, emails(rc, hh, n, foot, false));
        return v;
    }
    private RemoteViews goButton() {
        RemoteViews r = new RemoteViews(pkg, R.layout.w_gob); PendingIntent dir = EventsWidget.drive(c, m, "", now); r.setOnClickPendingIntent(R.id.gob, dir != null ? dir : EventsWidget.openPage(c, "nodrive")); r.setInt(R.id.gob, "setColorFilter", dir != null ? INK : SOFT); r.setContentDescription(R.id.gob, dir != null ? "Directions to " + EventsWidget.driveTo(m, now) : "Directions. Nothing to drive to yet. Opens the map."); return r;
    }
    /** THE FIVE BUTTONS: the calendar, the alarms, the weather, the emails under a round shutter, and directions to what's next. words: what
     *  each opens, under it (a widget of their own that's very short goes without; TalkBack still says it). */
    private RemoteViews five(float sp) { return five(sp, true); }
    private RemoteViews five(float sp, boolean words) {
        RemoteViews r = new RemoteViews(pkg, R.layout.w_five); for (int t : new int[]{R.id.fct, R.id.fat, R.id.fwt, R.id.fmt, R.id.fgt}) { r.setTextViewTextSize(t, TypedValue.COMPLEX_UNIT_SP, sp); r.setViewVisibility(t, words ? View.VISIBLE : View.GONE); }
        String cal = Taps.label(c, "date"); r.setOnClickPendingIntent(R.id.fc, EventsWidget.nori(c)); r.setContentDescription(R.id.fc, "Opens " + (cal != null ? cal : "your family calendar") + "."); r.setOnClickPendingIntent(R.id.fa, EventsWidget.alarms(c, false)); r.setContentDescription(R.id.fa, "Alarms." + (alarm.isEmpty() ? "" : " The next is " + alarm + "."));
        JSONObject nw = m.optJSONObject("now"), x = day == null ? null : day.optJSONObject("x"); String g = nw != null ? nw.optString("g") : x == null ? "" : x.optString("g"); r.setImageViewResource(R.id.fwi, EventsWidget.sky(g.isEmpty() ? "partly" : g, nw != null && !nw.optBoolean("light", true))); r.setOnClickPendingIntent(R.id.fw, EventsWidget.weather(c)); r.setContentDescription(R.id.fw, c.getString(R.string.widget_weather));
        r.setViewVisibility(R.id.fm, mail == null ? View.GONE : View.VISIBLE);
        if (mail != null) {
            boolean op = opened(); r.setImageViewBitmap(R.id.fmpic, cover(50, 50, 25, mail.access && mail.fresh > 0)); r.setImageViewResource(R.id.fmi, op ? R.drawable.wi_eyeoff : R.drawable.wi_mail); r.setInt(R.id.fmi, "setColorFilter", mail.access ? INK : GOLD);
            r.setTextViewText(R.id.fmt, !mail.access ? (mail.gneed ? "Sign in" : "Turn it on") : op ? "Cover" : mail.fresh > 0 ? mail.fresh + " new" : c.getString(R.string.w_fm)); r.setTextColor(R.id.fmt, !mail.access ? GOLD : mail.fresh > 0 && !op ? INK : SOFT);
            r.setOnClickPendingIntent(R.id.fm, !mail.access ? EventsWidget.openPage(c, "mail") : EventsWidget.mailCover(c, !op)); r.setContentDescription(R.id.fm, op ? "Cover the emails" : mailSay() + (mail.access ? "Tap to show them." : ""));
        }
        PendingIntent dir = EventsWidget.drive(c, m, "", now); r.setOnClickPendingIntent(R.id.fg, dir != null ? dir : EventsWidget.openPage(c, "nodrive")); r.setInt(R.id.fgi, "setColorFilter", dir != null ? INK : SOFT); r.setContentDescription(R.id.fg, dir != null ? "Directions to " + EventsWidget.driveTo(m, now) : "Directions. Nothing to drive to yet. Opens the map.");
        return r;
    }
    /** Two cells wide: the dial alone, with the weather in its opening and what comes first inside it; taller, that's under it with a row or two. */
    private RemoteViews dialSmall() {
        v = new RemoteViews(pkg, R.layout.w_dial2); small = true; boolean only = h < w + 90, op = opened(); float r = Math.max(40, Math.min(w, h) / 2 - Dial.AROUND), k = r / 98, face = 2 * (r - 11), da = hi(13, 1.1f), cl = hi(50 * k, 1.05f);
        head(cl, hi(17, 1.1f), da, 12, face * .74f, false, false); show(R.id.cond, false); v.setInt(R.id.whead, "setGravity", only ? android.view.Gravity.CENTER : android.view.Gravity.CENTER_HORIZONTAL);
        v.setImageViewBitmap(R.id.wpic, Dial.draw(c, skyNow(), ground(), r, Math.max(8, 11 * k), nowAt())); v.setOnClickPendingIntent(R.id.wpic, EventsWidget.openPage(c, "week")); v.setContentDescription(R.id.wpic, "Your day around the clock. Opens Our week.");
        String nx = nextIn(face * .74f, hi(13, 1.1f)); show(R.id.wnext, only && !nx.isEmpty()); show(R.id.wbody, !only); if (only) { v.setTextViewText(R.id.wnext, nx); size(R.id.wnext, hi(13, 1.1f)); v.setOnClickPendingIntent(R.id.wnext, go); v.setContentDescription(R.id.wnext, s[0] + ". " + s[1] + " " + opens); return v; }
        float in = w - 32, room = h - 2 * (r + Dial.AROUND) - 16, btn = 56, rowH = 45 * Math.max(1, fs * .92f); float leadH = lead(in, hi(19, 1.2f), 16, room < 190 ? 2 : 3, 14, room < 190 ? 1 : 2); room -= leadH + btn; int fit = Math.max(0, Math.min(3, (int) Math.floor(room / rowH)));
        v.removeAllViews(R.id.wround); show(R.id.wround, true);
        if (op) { show(R.id.wlead, false); rows(R.id.wrows, 0, rowH); show(R.id.offchip, false); show(R.id.wrows, false); float have = room + leadH + btn; int n = fitOf(have, true); v.addView(R.id.wround, emails(in, have, n, true, false)); return v; }
        rows(R.id.wrows, fit, rowH); if (mail != null) v.addView(R.id.wround, round(46)); v.addView(R.id.wround, goButton()); return v;
    }
    /** What comes first in a word or two, for inside a small dial: "Leave 10:00". */
    private String nextIn(float in, float sp) {
        if (lead == null) return ""; long d = lead.optLong("d", today), lv = lead.optLong("lv"), st = lead.optLong("st"); String on = d == today ? "" : LocalDate.ofEpochDay(d).format(WD) + " ";
        String t = !"plan".equals(lead.optString("k")) ? "" : lv > now ? (on.isEmpty() ? "Leave " : on) + timeOf(lv) : st > now ? "Time to go" : lv > 0 ? s[2] : ""; return wd(t, sp, true) <= in ? t : "";
    }
    private String timeOf(long ms) { ZonedDateTime z = Instant.ofEpochMilli(ms).atZone(ZONE); return EventsWidget.h24(c) ? String.format(Locale.US, "%d:%02d", z.getHour(), z.getMinute()) : (z.getHour() % 12 == 0 ? 12 : z.getHour() % 12) + String.format(Locale.US, ":%02d", z.getMinute()); }

    // ---------- 3.3: ON THEIR OWN (SmallWidgets): the shutter, two by two, and the five buttons, four by one. Their taps are their own (the
    // emails' cover, the apps), never the big one's day, filter or list ----------
    static RemoteViews square(Context c, JSONObject m, long today, float w, float h) { return new Designs(c, m, AppWidgetManager.INVALID_APPWIDGET_ID, today, w, h).sq(); }
    static RemoteViews buttons(Context c, JSONObject m, long today, float w, float h) { return new Designs(c, m, AppWidgetManager.INVALID_APPWIDGET_ID, today, w, h).fiveRow(); }

    /** The shutter alone: shut, the cover in his look with how many are new in the middle; open, the emails, and the eye (or the foot) that covers
     *  them again. A tap opens it, or only the eye in the corner, as he picked for the big one; a swipe is the big one's, so here it's a tap. */
    private RemoteViews sq() {
        v = new RemoteViews(pkg, R.layout.w_sq); float in = w - 20, hh = h - 20, ls = hi(15, 1.5f); boolean op = opened();
        show(R.id.sqshut, !op); show(R.id.sqopen, op); v.removeAllViews(R.id.sqopen);
        if (op) { boolean foot = footIn(hh); v.addView(R.id.sqopen, emails(in, hh, fitOf(hh, foot), foot, false)); return v; }
        boolean on = mail != null && mail.access, lit = on && mail.fresh > 0, corner = on && "corner".equals(mail.how);
        v.setImageViewBitmap(R.id.sqpic, Shutter.draw(c, in, hh, 18, lit, look, skyNow(), in / 2, Math.min(in * .7f, 27 + wd(mail == null ? "Emails are off" : count(), ls, true)))); v.setInt(R.id.sqi, "setColorFilter", lit ? GOLD : INK);
        String words = mail == null ? "Emails are off" : count(); float room = in - 66, tw = wd(words, ls, true);   // on one line where it can be: a little smaller first
        v.setTextViewText(R.id.sqt, words); size(R.id.sqt, tw > room ? Math.max(13, ls * room / tw) : ls); show(R.id.sqo, !on); show(R.id.sqe, corner);
        v.setTextViewText(R.id.sqo, mail != null && mail.gneed ? "Sign in" : "Turn them on"); size(R.id.sqo, ls); v.setTextColor(R.id.sqo, GOLD);
        if (!on) { v.setOnClickPendingIntent(R.id.sqshut, EventsWidget.openPage(c, "mail")); v.setContentDescription(R.id.sqshut, mail == null ? "Emails are off. Opens the app to turn them on." : mailSay()); }
        else if (corner) { v.setOnClickPendingIntent(R.id.sqe, EventsWidget.mailCover(c, true)); v.setContentDescription(R.id.sqe, "Show the emails"); v.setOnClickPendingIntent(R.id.sqshut, EventsWidget.mailCover(c, null)); v.setContentDescription(R.id.sqshut, mailSay() + "The corner button shows them."); }
        else { v.setOnClickPendingIntent(R.id.sqshut, EventsWidget.mailCover(c, true)); v.setContentDescription(R.id.sqshut, mailSay() + "Tap to show them."); }
        return v;
    }
    /** The five buttons alone; open, the newest emails take their place, with the eye that covers them. */
    private RemoteViews fiveRow() {
        v = new RemoteViews(pkg, R.layout.w_fivew); float in = w - 16, hh = h - 12, fl = hi(13, 1.1f); v.removeAllViews(R.id.fvslot);
        v.addView(R.id.fvslot, opened() ? emails(in, hh, fitOf(hh, false), false, false) : five(fl, hh >= 50 + 6 + lh(fl, true) + 2));
        return v;
    }

    // ---------- ONE ROW HIGH ----------
    private RemoteViews bar() {
        v = new RemoteViews(pkg, R.layout.w_bar); boolean rnd = mail != null && w >= 280, op = rnd && mail.open && mail.access, chip = off != null && !op && w >= (rnd ? 400 : 300); float cl = hi(22, 1.2f), te = hi(20, 1.2f), da = hi(13, 1.2f);
        float rest = w - 24 - 14 - 42 - wd("100°", te, true) - 14 - (rnd ? 54 : 0) - (chip ? 40 : 0), clockW = wd("00:00", cl, true); head(cl, te, da, da, rest - 71 > 150 ? 90 : Math.max(clockW, wd("Wed 30", da, true)) + 2, false, false); show(R.id.cond, false);
        String date = LocalDate.ofEpochDay(today).format(rest - 71 > 150 ? TITLE : SHORT); float in = rest - Math.max(clockW, wd(date, da, true)), bs = hi(17, 1.3f), ss = hi(13.5f, 1.3f);
        show(R.id.offchip, chip); if (chip) { v.setOnClickPendingIntent(R.id.offchip, EventsWidget.openPage(c, "offdays")); v.setContentDescription(R.id.offchip, EventsWidget.offSay(off)); }
        show(R.id.wround, rnd); v.removeAllViews(R.id.wround); if (rnd) v.addView(R.id.wround, round(Math.min(46, h - 12)));
        if (op) {   // open: the newest email, in the place of what comes first
            JSONObject o = mail.items == null || mail.count == 0 ? null : mail.items.optJSONObject(0); String from = o == null ? "No new email yet" : o.optString("f"), about = o == null ? "" : mail.who ? EventsWidget.when(c, m, o.optLong("at"), today) : o.optString("s");
            v.setTextViewText(R.id.wbig, from); size(R.id.wbig, hi(16, 1.3f)); v.setTextViewText(R.id.wsub, about); size(R.id.wsub, ss); show(R.id.wsub, !about.isEmpty()); v.setOnClickPendingIntent(R.id.wlead, o == null ? EventsWidget.mailApp(c) : EventsWidget.mailOpen(c, o.optString("k"), 0)); v.setContentDescription(R.id.wlead, o == null ? "No new email yet. Opens your email app." : "Email from " + from + ". Opens it."); return v;
        }
        String big = s[2]; boolean ok = false; for (String t : new String[]{s[0], s[2], s[0].replace(" minutes", " min")}) { for (float z = bs; z >= bs - 2; z -= 1) if (EventsWidget.linesOf(c, t, z, true, in) == 1) { big = t; bs = z; ok = true; break; } if (ok) break; } if (!ok) bs -= 2;
        String sub = EventsWidget.linesOf(c, s[1], ss, false, in) == 1 ? s[1] : EventsWidget.brief1(s[1]); v.setTextViewText(R.id.wbig, big); size(R.id.wbig, bs); v.setTextViewText(R.id.wsub, sub); size(R.id.wsub, ss); show(R.id.wsub, h >= 52); v.setOnClickPendingIntent(R.id.wlead, go); v.setContentDescription(R.id.wlead, s[0] + ". " + s[1] + " " + opens);
        return v;
    }
}

package app.blackmoor.familyevents;

import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Insets;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.Handler;
import android.os.Looper;
import android.service.dreams.DreamService;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.util.Log;
import android.util.TypedValue;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextClock;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

/**
 * 3.4: ON THE COUNTER. Android's screen saver, while the phone charges or stands in a dock: a clock with the day on it, made to be read
 * from across the kitchen. A plain Android view (dream_main), not the app's page, so it's light: the hour's sky and the day on the hill
 * (Hill.java, as on the widget), the time large and the day and date (two TextClocks), what's next and the weather, all from the widget's
 * saved model (EventsWidget.model). On its side the time is at the left and the rest at the right; upright they're stacked, with the hill
 * along the bottom. At night (after bedtime until 6 AM) it's the clock alone, dim and warm, so it can stand by the bed.
 * It shows while the phone is locked, so it says what's next only when he turned that on (Look, "Say what's next on it": the model's
 * `dream`); off, it's the time, the weather and the hill's shapes. Drawn again each minute, and everything moves a few points each time,
 * so nothing burns in. A tap on what's next opens the app there (once he unlocks); a tap anywhere else wakes the phone.
 */
public class DayDream extends DreamService {
    private static final String TAG = "DayDream";
    private static final ZoneId ZONE = ZoneId.of("America/New_York");
    private static final long MIN = 60_000L, HOUR = 3_600_000L;
    private static final int PANEL = 0xFF0A1C29, MATCH = ViewGroup.LayoutParams.MATCH_PARENT, WRAP = ViewGroup.LayoutParams.WRAP_CONTENT;   // the widget's dark page (w_colors.xml): the hill's ground
    private static final float Q = 17f / 12.5f;   // the hill's words at 17: Hill draws them at 12.5, so its picture is drawn that much smaller and shown larger

    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable tick = this::minute;
    private final TextPaint tp = new TextPaint(Paint.ANTI_ALIAS_FLAG);
    private View root, day, time, wx; private LinearLayout cols, side, next; private ImageView pic, wxi; private TextClock clock, date, night; private TextView big, sub, wxt;
    private String raw; private JSONObject model;   // the widget's model, as last read
    private JSONObject lead; private long today;     // what's next, for a tap on it
    private Insets cut = Insets.NONE;                // the camera's cutout, and any bar that shows
    private int dark = -1;                           // 1 at night, 0 by day

    @Override
    public void onAttachedToWindow() {
        super.onAttachedToWindow();
        setInteractive(true);   // a tap on what's next opens it; anywhere else, the phone wakes as usual
        setFullscreen(true);
        setContentView(R.layout.dream_main);
        root = findViewById(R.id.dream); day = findViewById(R.id.dday); pic = findViewById(R.id.dpic); cols = findViewById(R.id.dcols); time = findViewById(R.id.dtime); clock = findViewById(R.id.dclock); date = findViewById(R.id.ddate);
        side = findViewById(R.id.dside); next = findViewById(R.id.dnext); big = findViewById(R.id.dbig); sub = findViewById(R.id.dsub); wx = findViewById(R.id.dwx); wxi = findViewById(R.id.dwxi); wxt = findViewById(R.id.dwxt); night = findViewById(R.id.dnight);
        next.setOnClickListener(v -> open());
        root.setOnClickListener(v -> finish());
        root.setOnTouchListener((v, e) -> { if (e.getActionMasked() == MotionEvent.ACTION_UP) v.performClick(); return true; });   // a swipe wakes it too
        root.setOnApplyWindowInsetsListener((v, in) -> { cut = in.getInsets(WindowInsets.Type.displayCutout() | WindowInsets.Type.systemBars()); v.post(this::draw); return in; });
        root.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> { if (r - l != or - ol || b - t != ob - ot) v.post(this::draw); });   // first laid out, or turned
    }

    @Override
    public void onDreamingStarted() { super.onDreamingStarted(); minute(); }

    @Override
    public void onDreamingStopped() { h.removeCallbacks(tick); super.onDreamingStopped(); }

    @Override
    public void onDetachedFromWindow() { h.removeCallbacks(tick); root = null; super.onDetachedFromWindow(); }

    /** Each minute, just after the clock turns: drawn again, a few points from where it was. */
    private void minute() {
        h.removeCallbacks(tick); draw();
        h.postDelayed(tick, MIN - System.currentTimeMillis() % MIN + 120);
    }

    /** All of it, for now: by day or at night, on its side or upright. The sizes are for his phone on its side (998 by 448), and grow and
     *  shrink with the screen. */
    private void draw() {
        if (root == null) return;
        int W = root.getWidth(), H = root.getHeight(); if (W <= 0 || H <= 0) return;
        float den = getResources().getDisplayMetrics().density, fs = getResources().getConfiguration().fontScale, w = W / den, hh = H / den;
        long now = System.currentTimeMillis(); today = LocalDate.now(ZONE).toEpochDay(); int clk = LocalTime.now(ZONE).toSecondOfDay() / 60;
        JSONObject m = model(); boolean wide = w > hh;   // on its side
        float k = Math.max(.6f, Math.min(1.25f, wide ? Math.min(w / 998, hh / 448) : Math.min(w / 448, hh / 998))), g = Math.max(.85f, Math.min(fs, 1.2f));   // his larger text, up to a point
        String c = m == null ? "auto" : m.optString("clk", "auto"), f12 = "24".equals(c) ? "HH:mm" : "h:mm", f24 = "12".equals(c) ? "h:mm" : "24".equals(c) ? "HH:mm" : "H:mm";   // the app's Time setting, as on the widget
        int nt = clk >= bedOf(m, today) || clk < 360 ? 1 : 0;
        if (nt != dark) { dark = nt; setScreenBright(nt == 0); root.setBackgroundColor(nt == 1 ? 0xFF000000 : PANEL); day.setVisibility(nt == 1 ? View.GONE : View.VISIBLE); night.setVisibility(nt == 1 ? View.VISIBLE : View.GONE); }
        if (nt == 1) {   // AT NIGHT: the clock alone, dim and warm (the screen dims too), so it can stand by the bed
            night.setFormat12Hour(f12); night.setFormat24Hour(f24); size(night, fit(150 * k, w - 48 * k)); move(night, drift(now, 10 * k), den);
            return;
        }
        // THE SKY AND THE HILL: the sky 356 of 448 high on its side, upright down to the hill along the bottom, and the hill's words under
        // it (Hill's own room for them). A little larger than the screen all round, so a move never shows its edge. The plan's words on it
        // only when what's next may show
        boolean says = m != null && m.optBoolean("dream", false); lead = EventsWidget.leadOf(m, now);
        float M = 8 * k, pw = w + 2 * M, gh = (wide ? hh * 356 / 448 : hh - 92 * k) + M, ph = gh + (says ? 8 + 15 * Math.min(1.3f, fs) : 8) * Q;
        int at = lead != null && lead.optLong("d", today) != today ? -1 : clk;   // the dot that says now, when the line is today's
        Bitmap b = Hill.draw(this, EventsWidget.skyFile(m != null ? m : new JSONObject()), lead == null ? null : lead.optJSONObject("l"), pw / Q, ph / Q, .04f * w / Q, says, at);
        place(pic, px(pw, den), px(ph, den), -px(M, den), -px(M, den), 0); pic.setImageBitmap(b);
        // THE TIME AND THE DATE, top left; what's next and the weather beside them, or under them upright. Clear of the camera
        int padL = Math.max(px((wide ? 48 : 24) * k, den), cut.left + px(12 * k, den)), padR = Math.max(px((wide ? 40 : 24) * k, den), cut.right + px(12 * k, den)), padT = Math.max(px((wide ? 20 : 36) * k, den), cut.top);
        cols.setOrientation(wide ? LinearLayout.HORIZONTAL : LinearLayout.VERTICAL); cols.setPadding(padL, padT, padR, 0);
        int left = wide ? Math.round(W * .55f) - padL : MATCH; float in = (W - padL - padR - (wide ? left : 0)) / den, cl = fit(150 * k, wide ? left / den - 12 * k : in);
        clock.setFormat12Hour(f12); clock.setFormat24Hour(f24); size(clock, cl); size(date, 23 * k * g);
        place(time, left, WRAP, 0, 0, 0); place(date, WRAP, WRAP, 0, -px(cl * .1f, den), 0);   // the date tucked up into the room under the time's numbers
        place(side, wide ? 0 : MATCH, WRAP, 0, px((wide ? 47 : 26) * k, den), wide ? 1 : 0);
        // WHAT'S NEXT: it's seen with the phone locked, so only when he said so. As large as fits: one line, or its short form, or two
        next.setVisibility(says ? View.VISIBLE : View.GONE);
        if (says) {
            String[] s = whole(said(lead, now, today)); float bs = 36 * k * g, ss = 20 * k * g; String t = s[0], u = s[1]; int bl = 1;
            if (lines(t, bs, 600, in) > 1) { if (lines(s[2], bs, 600, in) == 1) t = s[2]; else { bl = 2; while (bs > 27 * k && lines(t, bs, 600, in) > 2) bs -= 1; } }
            int sl = bl == 2 ? 1 : 2; if (lines(u, ss, 400, in) > sl) u = EventsWidget.brief1(u);
            big.setText(t); size(big, bs); big.setLineHeight(px(bs * 43 / 36, den)); big.setMaxLines(bl);
            sub.setText(u); size(sub, ss); sub.setLineHeight(px(ss * 29 / 20, den)); sub.setMaxLines(sl); sub.setVisibility(u.isEmpty() ? View.GONE : View.VISIBLE);
            next.setContentDescription(s[0] + ". " + s[1] + " " + getString(R.string.dream_open));
        }
        // THE WEATHER, with its painted sun, as on the widget
        String wt = weather(m, now, clk); wx.setVisibility(wt == null ? View.GONE : View.VISIBLE);
        if (wt != null) { float ws = 20 * k * g; int ic = px(ws * 1.35f, den); wxt.setText(wt); size(wxt, ws); place(wxi, ic, ic, 0, 0, 0); place(wxt, WRAP, WRAP, px(ws * .5f, den), 0, 0); place(wx, WRAP, WRAP, 0, says ? px(14 * k, den) : 0, 0); }
        move(day, drift(now, 6 * k), den);
    }

    /** The widget's model, read again only when the app has handed over another. */
    private JSONObject model() {
        String s = EventsWidget.prefs(this).getString("model", null);
        if (s == null || !s.equals(raw)) { raw = s; try { model = s == null ? null : new JSONObject(s); } catch (JSONException e) { model = null; } }
        return model;
    }

    /** Bedtime, in minutes: the model's when it says, else the day's "Bed" on the line (widgetmodel.js, widgetStops), else 7 PM (visit.js, BED). */
    static int bedOf(JSONObject m, long today) {
        int b = m == null ? -1 : m.optInt("bed", -1); if (b >= 960 && b <= 1410) return b;
        JSONObject all = m == null ? null : m.optJSONObject("stops"); JSONArray a = all == null ? null : all.optJSONArray(String.valueOf(today));
        for (int i = 0; a != null && i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i); if (o == null || !"Bed".equals(o.optString("h"))) continue;
            int n = Instant.ofEpochMilli(o.optLong("t")).atZone(ZONE).toLocalTime().toSecondOfDay() / 60; if (n >= 960 && n <= 1410) return n;
        }
        return 1140;
    }

    /** What's next, said: the widget's words (EventsWidget.says), except that leaving counts down by the minute here, from an hour
     *  before ("Leave in 49 minutes"; before that, "Leave at 10 AM"), then says "Leave now" until it starts. */
    static String[] said(JSONObject l, long now, long today) {
        String[] s = EventsWidget.says(l, now, today);
        if (l == null || !"plan".equals(l.optString("k")) || l.optLong("d", today) != today) return s;
        long lv = l.optLong("lv"), st = l.optLong("st"), m = Math.floorDiv(lv - now + MIN - 1, MIN);   // the minutes left, a started one counted
        if (lv <= 0 || st > 0 && now >= st) return s;
        String t = m > 60 ? l.optString("h", s[0]) : m >= 2 ? "Leave in " + m + " minutes" : m == 1 ? "Leave in a minute" : "Leave now";
        return new String[]{t, s[1], t};
    }

    /** The weather now and the day's high, "40°, high of 43°" (from 6 PM, tomorrow's high); its painted sun goes beside it. null with no forecast. */
    private String weather(JSONObject m, long now, int clk) {
        JSONArray days = m == null ? null : m.optJSONArray("days"); JSONObject d = EventsWidget.dayAt(days, today), x = d == null ? null : d.optJSONObject("x"), nw = m == null ? null : m.optJSONObject("now");
        if (x == null) return null;
        JSONObject tm = EventsWidget.dayAt(days, today + 1), tx = tm == null ? null : tm.optJSONObject("x");
        boolean f = !"C".equals(m.optString("unit", "F")), fresh = nw != null && nw.has("t") && now - nw.optLong("at", 0) < 3 * HOUR, late = clk >= 1080 && tx != null;   // an old reading isn't "now"
        wxi.setImageResource(fresh ? EventsWidget.sky(nw.optString("g", x.optString("g", "cloud")), !nw.optBoolean("light", true)) : EventsWidget.sky((late ? tx : x).optString("g", "cloud"), false));
        String hi = late ? EventsWidget.deg(tx.optDouble("hi"), f) + " tomorrow" : EventsWidget.deg(x.optDouble("hi"), f);
        return fresh ? EventsWidget.deg(nw.optDouble("t"), f) + ", high of " + hi : late ? "High of " + hi : "High of " + hi + ", low of " + EventsWidget.deg(x.optDouble("lo"), f);
    }

    /** Where it all sits this minute, in dp from its place: a different spot each minute, all within `r`, so nothing stays on the same
     *  pixels for long. Steps of the golden angle spread the spots evenly. */
    static float[] drift(long now, float r) {
        long n = Math.floorDiv(now, MIN); double a = Math.floorMod(n, 1000L) * 2.39996323, d = r * Math.sqrt((Math.floorMod(n * 7, 12L) + .5) / 12);
        return new float[]{(float) (d * Math.cos(a)), (float) (d * Math.sin(a))};
    }
    /** …moved there gently, so the move isn't a jump. */
    private static void move(View v, float[] o, float den) { v.animate().translationX(o[0] * den).translationY(o[1] * den).setDuration(1500); }

    /** A tap on what's next: the app, at its page (EventsWidget.goes, as from the widget). Android asks him to unlock first. */
    private void open() {
        try { startActivity(EventsWidget.goes(lead, today).setClass(this, MainActivity.class).setAction(EventsWidget.OPEN).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (RuntimeException e) { Log.w(TAG, "open: " + e); }
        finish();
    }

    /** A name with a hyphen in it ("Joseph-Beth") stays in one piece when a line breaks (Designs, whole). */
    private static String[] whole(String[] s) { String[] o = new String[s.length]; for (int i = 0; i < s.length; i++) o[i] = s[i].replaceAll("(?<=\\p{L})-(?=\\p{L})", "\u2011"); return o; }

    /** Its size and place in its parent, set only when they change, so a minute's redraw doesn't lay it all out again. */
    private static void place(View v, int w, int h, int l, int t, float weight) {
        ViewGroup.MarginLayoutParams p = (ViewGroup.MarginLayoutParams) v.getLayoutParams(); LinearLayout.LayoutParams q = p instanceof LinearLayout.LayoutParams ? (LinearLayout.LayoutParams) p : null;
        if (p.width == w && p.height == h && p.leftMargin == l && p.topMargin == t && (q == null || q.weight == weight)) return;
        p.width = w; p.height = h; p.leftMargin = l; p.topMargin = t; if (q != null) q.weight = weight;
        v.setLayoutParams(p);
    }
    private static void size(TextView t, float dp) { t.setTextSize(TypedValue.COMPLEX_UNIT_DIP, dp); }
    private static int px(float dp, float den) { return Math.round(dp * den); }

    private TextPaint paint(float dp, int weight, float spacing) { tp.setTypeface(Typeface.create(Typeface.DEFAULT, weight, false)); tp.setTextSize(dp * getResources().getDisplayMetrics().density); tp.setLetterSpacing(spacing); return tp; }
    /** How many lines words take across `in` dp. */
    private int lines(String t, float dp, int weight, float in) { return StaticLayout.Builder.obtain(t, 0, t.length(), paint(dp, weight, 0), Math.max(40, Math.round(in * getResources().getDisplayMetrics().density))).setIncludePad(false).build().getLineCount(); }
    /** The time's size, smaller only when its widest ("00:00", the digits are all as wide) won't fit across `room` dp. */
    private float fit(float dp, float room) { float cw = paint(dp, 600, -.025f).measureText("00:00") / getResources().getDisplayMetrics().density; return cw > room ? dp * room / cw : dp; }
}

package app.blackmoor.repairhq;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.graphics.text.LineBreaker;
import android.net.Uri;
import android.os.Build;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextPaint;
import android.util.DisplayMetrics;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Draws Fix of the Day for one size of the widget, as the Claude widget of the same name lays it out: the weather's heads-up
 * on top, the easy fix on its box in the color of its part of the house, the upkeep job under it, and at the foot how many
 * easy fixes are left with a mark for each. Text is measured the way the launcher will set it, so nothing is cut; what
 * does not fit is left out, from the least needed (the weather, the tip, the meta line) to the most.
 */
final class WidgetDraw {
    // the widget's own colors, {day, night}; the same as w_* in res/values*/colors.xml
    static final int[] INK = {0xFFF2F6F4, 0xFFE8F2EF}, SOFT = {0xFFBFD8D1, 0xFFA9C6BF}, ACCENT = {0xFFE9BC62, 0xFFE2B45E},
            ON_ACCENT = {0xFF2A1C04, 0xFF2A1C04}, UPBOX = {0xFF215F58, 0xFF173F3B};
    // a box's or line's plan, as the Claude widget numbers them: {kicker, most lines, meta line, a size of its own}
    private static final int[][] BOX = {{1, 3, 1, 0}, {1, 3, 0, 0}, {1, 2, 0, 0}, {1, 1, 0, 0}, {0, 3, 0, 0}, {0, 2, 0, 0}, {0, 3, 0, 13}, {0, 2, 0, 13}, {0, 1, 0, 0}},
            LINE = {{1, 2}, {1, 1}, {0, 2}, {0, 1}};
    private static final float[] SMALL_TYPE = {15, 13};

    private final Context c;
    private final String pkg;
    private final WidgetBook b;
    private final WidgetState w;
    private final WidgetState.Today t;
    private final WidgetState.Sky sky;
    private final Ink ink;
    private final boolean night, F;
    private final float W, H, E, iw, ih;
    private final String f;
    private final boolean big;
    private final Job fj, uj;

    WidgetDraw(Context c, WidgetBook b, WidgetState w, WidgetState.Today t, WidgetState.Sky sky, boolean F, float width, float height) {
        this.c = c; this.pkg = c.getPackageName(); this.b = b; this.w = w; this.t = t; this.sky = sky; this.F = F;
        this.ink = new Ink(c);
        this.night = (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        W = Math.max(100, width); H = Math.max(80, height);
        E = W < 150 || H < 130 ? 16 : 20;
        iw = W - 2 * E; ih = H - 2 * E - 2;   // 2 to spare: a launcher's cell can come out a hair smaller than it says
        f = W < 250 ? (H < 280 ? "small" : "tall") : (H < 280 ? "wide" : "large");
        big = f.equals("large");
        fj = t.fix == null ? null : new Job(t.fix);
        uj = t.up == null ? null : new Job(t.up);
    }

    RemoteViews draw() {
        if (t.fresh) return fresh();
        if (f.equals("small")) return small();
        if (f.equals("wide") && H < 160) return flat();
        if (f.equals("wide") && W >= 360) return pair();
        return stack();
    }

    // ---------- what a job says ----------

    /** Today's fix or upkeep job, in its colors. */
    private final class Job {
        final boolean fix;
        final String id, name, place, tickVerb, nextVerb, another, tip;
        final int[] box, ink, soft, band, onBand;
        final boolean done;
        final String[][] names;   // [name, short name], then a spare list for the narrowest widget
        final String[] kicks;
        final String meta;

        Job(WidgetBook.Fix x) {
            WidgetBook.Tone c = b.tone(x);
            fix = true; id = x.id; name = x.name; place = "repairs/" + x.id; tickVerb = "tick-fix"; nextVerb = "next-fix"; another = "Show another easy fix"; tip = x.tip;
            box = c.box; ink = c.ink; soft = c.soft; band = c.band; onBand = c.onBand; done = t.fixIsDone;
            names = new String[][]{{x.name, x.tag}};
            kicks = big ? new String[]{c.name + " · " + x.from, c.brief + " · " + x.from, c.name, c.brief} : new String[]{c.name + " · " + x.time, c.brief + " · " + x.time, c.brief};
            meta = big ? join(x.room, x.time, x.cost) : x.room;
        }

        Job(WidgetBook.Up u) {
            fix = false; id = u.id; name = u.name; place = "upkeep/" + u.id; tickVerb = "tick-up"; nextVerb = "next-up"; another = "Show another upkeep job"; tip = "";
            box = UPBOX; ink = INK; soft = SOFT; band = null; onBand = null; done = t.upIsDone;
            names = new String[][]{{u.name, u.tag}, u.mini.isEmpty() ? new String[0] : new String[]{u.mini}};
            String cad = b.cadence.containsKey(u.cad) ? b.cadence.get(u.cad) : "Regular";
            kicks = new String[]{cad + " upkeep · " + u.time, "Upkeep · " + u.time, "Upkeep"};
            meta = null;
        }
    }

    private static String join(String... parts) {
        StringBuilder s = new StringBuilder();
        for (String p : parts) if (p != null && !p.isEmpty()) s.append(s.length() > 0 ? " · " : "").append(p);
        return s.toString();
    }

    private Job jobOf(WidgetBook.Fix x) { return x == t.fix ? fj : new Job(x); }
    private Job jobOf(WidgetBook.Up u) { return u == t.up ? uj : new Job(u); }

    // ---------- text: what fits ----------

    static final class Word {
        final String t; final float s; final int n;
        Word(String t, float s, int n) { this.t = t; this.s = s; this.n = n; }
    }

    static final class Plan {
        String k, m; Word t; int mn; float w, h;
    }

    /** The first text, at the first size, that takes at most `most` lines. */
    private Word word(String[][] lists, float width, int most, float[] sizes) {
        for (String[] list : lists) for (float s : sizes) for (String x : list) { int n = ink.rows(x, width, s, true); if (n <= most) return new Word(x, s, n); }
        return null;
    }

    private Word word(String[] list, float width, int most, float[] sizes) { return word(new String[][]{list}, width, most, sizes); }

    /** The real names unless none fits at all; then the spare ones. */
    private String[][] pickTexts(String[][] texts, float width, int most) {
        if (texts.length < 2) return texts;
        return word(texts[0], width, most, SMALL_TYPE) != null || texts[1].length == 0 ? new String[][]{texts[0]} : new String[][]{texts[1]};
    }

    private String one(String[] texts, float width, float s, boolean bold) {
        for (String x : texts) if (x != null && ink.rows(x, width, s, bold) == 1) return x;
        return null;
    }

    private float lh(float s, boolean bold, int n) { return n * ink.lh(s, bold); }

    private Plan boxPlan(Job j, float width, float[] sizes, int[] level) {
        boolean band = j.band != null;
        String k = level[0] == 1 ? one(j.kicks, width, 13, true) : null;
        int mn = level[2] == 1 && j.meta != null ? ink.rows(j.meta, width, 13, false) : 9;
        Word x = word(pickTexts(j.names, width, 3), width, level[1], level[3] > 0 ? new float[]{level[3]} : sizes);
        if (x == null || (level[0] == 1 && k == null) || (level[2] == 1 && mn > 2)) return null;
        float text = Math.max(32, (k != null && !band ? lh(13, true, 1) + 6 : 0) + lh(x.s, true, x.n) + (level[2] == 1 ? 6 + lh(13, false, mn) : 0));
        Plan p = new Plan();
        p.k = k; p.t = x; p.m = level[2] == 1 ? j.meta : null; p.mn = mn; p.w = width;
        p.h = (k != null && band ? lh(13, true, 1) + 10 + 8 : 10) + text + 4 + 44 + 4 + 2;
        return p;
    }

    private Plan linePlan(Job j, float width, float[] sizes, int[] level) {
        String k = level[0] == 1 ? one(j.kicks, width, 13, true) : null;
        Word x = word(pickTexts(j.names, width, 2), width, level[1], sizes);
        if (x == null || (level[0] == 1 && k == null)) return null;
        Plan p = new Plan();
        p.k = k; p.t = x; p.w = width;
        p.h = 12 + Math.max(44, 8 + (k != null ? lh(13, true, 1) + 4 : 0) + lh(x.s, true, x.n)) + 2;
        return p;
    }

    /** Every job of a kind at every plan, so that a box keeps one height whichever job it shows: H[i] is the tallest at plan i. */
    private final class Plans {
        final List<Job> jobs;
        final Plan[][] all;
        final float[] H;

        Plans(List<Job> jobs, int levels, PlanMaker make) {
            this.jobs = jobs;
            all = new Plan[jobs.size()][levels];
            for (int r = 0; r < jobs.size(); r++) for (int i = 0; i < levels; i++) all[r][i] = make.plan(jobs.get(r), i);
            H = new float[levels];
            for (int i = 0; i < levels; i++) { float m = 0; for (int r = 0; r < all.length; r++) { Plan p = at(r, i); m = Math.max(m, p == null ? 999 : p.h); } H[i] = m; }
        }

        Plan at(int r, int i) { for (int k = i; k < all[r].length; k++) if (all[r][k] != null) return all[r][k]; return null; }

        /** The fullest plan of this job that fits its box. */
        Plan of(int r, int i, float cap) {
            for (Plan p : all[r]) if (p != null && p.h <= cap) return p;
            Plan p = at(r, i);
            if (p == null) p = at(r, 0);
            if (p != null) return p;
            String[] names = jobs.get(r).names[0];
            Plan q = new Plan();
            q.t = new Word(names[names.length - 1], 13, 2); q.w = 99; q.h = 99;
            return q;
        }

        int level(float room) { for (int i = 0; i < H.length; i++) if (H[i] <= room) return i; return H.length - 1; }
    }

    private interface PlanMaker { Plan plan(Job j, int level); }

    private List<Job> fixJobs() { List<Job> l = new ArrayList<>(); for (WidgetBook.Fix x : b.fixes) l.add(jobOf(x)); return l; }
    private List<Job> upJobs() { List<Job> l = new ArrayList<>(); for (WidgetBook.Up u : b.ups) l.add(jobOf(u)); return l; }

    /** {i, j} with A[i] + B[j] in the room, the fullest plans first. */
    private static int[] pick(float[] A, float[] B, float room, int ma, int mb) {
        int[] best = null;
        for (int i = 0; i < A.length; i++) for (int j = 0; j < B.length; j++)
            if (i <= ma && j <= mb && A[i] + B[j] <= room && (best == null || i + j < best[0] + best[1] || (i + j == best[0] + best[1] && i < best[0]))) best = new int[]{i, j};
        return best;
    }

    // ---------- the weather line ----------

    private static final class SkyPlan { String head, said; int hn, sn; float h; }

    private SkyPlan skyPlan() {
        if (sky == null) return null;
        float width = iw - 32;
        for (int most = 1; most <= 2; most++)
            for (String[] p : sky.ps) {
                int hn = ink.rows(p[0], width, 15, true), sn = ink.rows(p[1], width, 13, false);
                if (hn <= most && sn <= 2) {
                    SkyPlan s = new SkyPlan();
                    s.head = p[0]; s.said = p[1]; s.hn = hn; s.sn = sn;
                    s.h = Math.max(44, lh(15, true, hn) + 4 + lh(13, false, sn));
                    return s;
                }
            }
        return null;
    }

    private RemoteViews skyPart(SkyPlan sp) {
        RemoteViews v = rv(R.layout.w_sky);
        v.setImageViewResource(R.id.w_sky_icon, icon(sky.icon));
        paint(v, R.id.w_sky_icon, "setColorFilter", sky.calm ? SOFT : ACCENT);
        text(v, R.id.w_sky_head, sp.head, 15, sp.hn);
        paint(v, R.id.w_sky_head, "setTextColor", sky.calm ? INK : ACCENT);
        text(v, R.id.w_sky_said, sp.said, 13, sp.sn);
        if (sky.temp) v.setOnClickPendingIntent(R.id.w_sky, act("unit", null));
        v.setContentDescription(R.id.w_sky, (sky.temp ? (F ? "Show in Celsius. " : "Show in Fahrenheit. ") : "") + sp.head + ". " + sp.said);
        return v;
    }

    private static int icon(String name) {
        switch (name) {
            case "temp": return R.drawable.wi_temp;
            case "snow": return R.drawable.wi_snow;
            case "drop": return R.drawable.wi_drop;
            case "wind": return R.drawable.wi_wind;
            default: return R.drawable.wi_sun;
        }
    }

    // ---------- parts ----------

    /** A job on its box, of one height (cap) whichever job it shows. */
    private RemoteViews box(Job j, Plan p, float cap) {
        RemoteViews v = rv(R.layout.w_box_in);
        paint(v, R.id.w_box_bg, "setColorFilter", j.box);
        boolean band = p.k != null && j.band != null;
        if (band) {
            text(v, R.id.w_band_text, p.k, 13, 1);
            paint(v, R.id.w_band_bg, "setColorFilter", j.band);
            paint(v, R.id.w_band_text, "setTextColor", j.onBand);
        } else v.setViewVisibility(R.id.w_band, View.GONE);
        v.setViewPadding(R.id.w_body, px(12), px(band ? 8 : 10), px(4), px(4));
        if (p.k != null && !band) { text(v, R.id.w_kick, p.k, 13, 1); paint(v, R.id.w_kick, "setTextColor", j.soft); }
        else v.setViewVisibility(R.id.w_kick, View.GONE);
        text(v, R.id.w_title, p.t.t, p.t.s, p.t.n);
        paint(v, R.id.w_title, "setTextColor", j.ink);
        if (p.m != null) { text(v, R.id.w_meta, p.m, 13, p.mn); paint(v, R.id.w_meta, "setTextColor", j.soft); }
        else v.setViewVisibility(R.id.w_meta, View.GONE);
        int tn = j.tip.isEmpty() ? 9 : ink.rows(j.tip, p.w - 28, 13, false);
        if (tn <= 2 && cap - p.h >= 8 + Math.max(20, lh(13, false, tn))) {
            text(v, R.id.w_tip_text, j.tip, 13, tn);
            paint(v, R.id.w_tip_text, "setTextColor", j.soft);
            paint(v, R.id.w_tip_icon, "setColorFilter", j.soft);
        } else v.setViewVisibility(R.id.w_tip, View.GONE);
        v.setOnClickPendingIntent(R.id.w_text, open(j.place));
        String word = one(j.done ? new String[]{"Done today", "Done"} : new String[]{"Mark done"}, p.w - 68, 15, true);
        ring(v, j, j.ink, j.box);
        show(v, R.id.w_tick_text, word != null);
        if (word != null) { text(v, R.id.w_tick_text, word, 15, 1); paint(v, R.id.w_tick_text, "setTextColor", j.ink); }
        tickAndNext(v, j);
        return v;
    }

    /** A job on one line: its tick, what it is, another one. */
    private RemoteViews line(Job j, Plan p) {
        RemoteViews v = rv(R.layout.w_line_in);
        paint(v, R.id.w_box_bg, "setColorFilter", j.box);
        if (p.k != null) { text(v, R.id.w_kick, p.k, 13, 1); paint(v, R.id.w_kick, "setTextColor", j.soft); }
        else v.setViewVisibility(R.id.w_kick, View.GONE);
        text(v, R.id.w_title, p.t.t, p.t.s, p.t.n);
        paint(v, R.id.w_title, "setTextColor", j.ink);
        v.setOnClickPendingIntent(R.id.w_text, open(j.place));
        ring(v, j, j.ink, j.box);
        tickAndNext(v, j);
        return v;
    }

    private void ring(RemoteViews v, Job j, int[] edge, int[] mark) {
        v.setImageViewResource(R.id.w_ring, j.done ? R.drawable.w_dot : R.drawable.w_ring);
        paint(v, R.id.w_ring, "setColorFilter", edge);
        v.setViewVisibility(R.id.w_ring_check, j.done ? View.VISIBLE : View.GONE);
        if (j.done) paint(v, R.id.w_ring_check, "setColorFilter", mark);
    }

    private static void show(RemoteViews v, int id, boolean on) { v.setViewVisibility(id, on ? View.VISIBLE : View.GONE); }

    private void tickAndNext(RemoteViews v, Job j) {
        v.setOnClickPendingIntent(R.id.w_tick, act(j.tickVerb, j.id));
        v.setContentDescription(R.id.w_tick, (j.done ? "Done today: " : "Mark done: ") + j.name);
        paint(v, R.id.w_next_icon, "setColorFilter", j.ink);
        v.setOnClickPendingIntent(R.id.w_next, act(j.nextVerb, j.id));
        v.setContentDescription(R.id.w_next, j.another);
    }

    private Word doneText(float width) {
        Word x = word(new String[]{"Every easy fix is done", "All fixes done", "All done"}, width, 3, SMALL_TYPE);
        return x != null ? x : new Word("All done", 13, 1);
    }

    /** Every easy fix is done: the way to the rest of the repairs. On one line (flat) the button takes its own width, the words the rest. */
    private RemoteViews allDone(float width, boolean flat) {
        float inner = width - 32;
        String go = null;
        for (String g : new String[]{"See repairs", "Repairs"})
            if (ink.width(g, 15, true) + 24 <= (flat ? inner * 0.5f : inner) - 2) { go = g; break; }
        float room = flat ? inner - (go != null ? 8 + ink.width(go, 15, true) + 24 + 2 : 0) : inner;
        Word x = word(flat ? new String[]{"All fixes done", "All done"} : new String[]{"Every easy fix is done", "All fixes done", "All done"}, room, flat ? 2 : 3, SMALL_TYPE);
        if (x == null && flat && go != null) { go = null; room = inner; x = word(new String[]{"All fixes done", "All done"}, room, 2, SMALL_TYPE); }
        if (x == null) x = new Word("All done", 13, 2);
        RemoteViews v = rv(flat ? R.layout.w_done_flat_in : R.layout.w_done_in);
        text(v, R.id.w_done_text, x.t, x.s, x.n);
        show(v, R.id.w_done_go, go != null);
        if (go != null) { text(v, R.id.w_done_go_text, go, 15, 1); v.setOnClickPendingIntent(R.id.w_done_go, open("repairs")); }
        else v.setOnClickPendingIntent(R.id.w_done, open("repairs"));
        return v;
    }

    /** No upkeep job is due: said in the words that fit. */
    private RemoteViews upNone(float width) {
        RemoteViews v = rv(R.layout.w_upnone_in);
        Word x = word(new String[]{"Upkeep is caught up", "Upkeep done", "Caught up"}, width - 32, 2, SMALL_TYPE);
        if (x == null) x = new Word("Caught up", 13, 2);
        text(v, R.id.w_upnone_text, x.t, x.s, x.n);
        return v;
    }

    /** How many easy fixes are left, and refresh: as much as fits. */
    private RemoteViews head(String[] labels, boolean more) {
        int left = t.fixOpen.size();
        String cnt = left > 0 ? left + " left" : "All done";
        float cw = ink.width(cnt, 15, true);
        int[][] tries = {{1, 1, 1}, {0, 1, 1}, {1, 0, 1}, {0, 0, 1}, {1, 1, 0}, {0, 1, 0}, {1, 0, 0}, {0, 0, 0}};
        for (int[] o : tries) {
            boolean ic = o[0] == 1, cc = o[1] == 1, r = o[2] == 1;
            if (r && !more) continue;
            String l = null;
            for (String x : labels) if (ink.width(x, 15, false) + (ic ? 28 : 0) + (cc ? 8 + cw : 0) + (r ? 28 : 0) <= iw - 4) { l = x; break; }
            if (l == null && (ic || cc || r)) continue;
            RemoteViews v = rv(R.layout.w_foot);
            if (!ic) v.setViewVisibility(R.id.w_foot_icon, View.GONE);
            text(v, R.id.w_foot_label, l != null ? l : labels[labels.length - 1], 15, 1);
            if (cc) text(v, R.id.w_foot_count, cnt, 15, 1); else v.setViewVisibility(R.id.w_foot_count, View.GONE);
            if (r) { v.setOnClickPendingIntent(R.id.w_refresh, act("refresh", null)); v.setContentDescription(R.id.w_refresh, "Refresh the weather"); }
            else v.setViewVisibility(R.id.w_refresh, View.GONE);
            return v;
        }
        return rv(R.layout.w_gap4);
    }

    private RemoteViews strip() {
        RemoteViews s = rv(R.layout.w_strip);
        s.removeAllViews(R.id.w_strip);
        for (int i = 0; i < b.fixes.size(); i++) s.addView(R.id.w_strip, rv(i < t.done ? R.layout.w_seg_on : R.layout.w_seg_off));
        s.setContentDescription(R.id.w_strip, t.done + " of " + b.fixes.size() + " easy fixes done");
        return s;
    }

    // ---------- the sizes ----------

    /** Before the app has run once on this phone: the widget does not know what is done yet. As much as fits: the icon, the name, the long line or the short one. */
    private RemoteViews fresh() {
        RemoteViews v = rv(R.layout.w_fresh);
        int e = px(E);
        v.setViewPadding(R.id.w_col, e, e, e, e);
        String head = c.getString(R.string.widget_name), full = c.getString(R.string.widget_fresh), brief = c.getString(R.string.widget_fresh_short);
        int hn = Math.min(2, ink.rows(head, iw, 17, true)), fn = ink.rows(full, iw, 13, false), bn = ink.rows(brief, iw, 13, false);
        float hh = lh(17, true, hn) + 6;
        boolean icon = false, title = true;
        String said = full;
        int sn = fn;
        if (fn <= 4 && 28 + 10 + hh + lh(13, false, fn) <= ih) icon = true;
        else if (fn <= 4 && hh + lh(13, false, fn) <= ih) icon = false;
        else if (bn <= 2 && hh + lh(13, false, bn) <= ih) { said = brief; sn = bn; }
        else { title = false; said = brief; sn = Math.max(1, Math.min(bn, (int) Math.floor(ih / lh(13, false, 1)))); }
        show(v, R.id.w_fresh_icon, icon);
        show(v, R.id.w_fresh_head, title);
        if (title) v.setInt(R.id.w_fresh_head, "setMaxLines", hn);
        text(v, R.id.w_fresh_said, said, 13, sn);
        v.setOnClickPendingIntent(R.id.w_col, open("today"));
        return v;
    }

    /** small: the fix on its box under its part of the house, the upkeep job under it where there is room; the fix's tick and another one at the foot. */
    private RemoteViews small() {
        if (fj == null) {
            RemoteViews r = root(false);
            r.addView(R.id.w_col, slot(R.layout.w_slot_fill, allDone(iw, false)));
            return r;
        }
        WidgetBook.Fix fix = t.fix;
        WidgetBook.Tone ft = b.tone(fix);
        float bw = iw - 20, rest = ih - 46;
        String kf = one(new String[]{ft.brief + " · " + fix.time, ft.brief}, bw, 13, true);
        if (kf == null) kf = ft.brief;
        Word uc = null;
        if (uj != null) {
            uc = word(uj.names[0], iw - 28, 1, SMALL_TYPE);
            if (uc == null) uc = word(uj.names[0], iw - 28, 2, new float[]{13});
            if (uc == null && uj.names[1].length > 0) uc = word(uj.names[1], iw - 28, 1, SMALL_TYPE);
        }
        float uh = uc != null ? 6 + Math.max(20, lh(uc.s, true, uc.n)) : 0, tag = lh(13, true, 1) + 10;
        Word t1 = uh > 0 ? fitFix(fix, bw, rest - uh, tag) : null, tb = t1 != null ? t1 : fitFix(fix, bw, rest, tag), tt = tb != null ? tb : fitFix(fix, bw, rest, 0);
        float tg = tb != null ? tag : 0;
        if (tt == null) tt = new Word(fix.tag, 13, 2);
        String meta = one(new String[]{fix.time + " · " + fix.room, fix.time}, bw, 13, false);
        boolean metaOn = meta != null && rest - (t1 != null ? uh : 0) - (tg + 12 + lh(tt.s, true, tt.n) + 2) >= 4 + lh(13, false, 1);
        RemoteViews v = rv(R.layout.w_small);
        int e = px(E);
        v.setViewPadding(R.id.w_col, e, e, e, e);
        paint(v, R.id.w_box_bg, "setColorFilter", ft.box);
        show(v, R.id.w_band, tb != null);
        if (tb != null) { text(v, R.id.w_band_text, kf, 13, 1); paint(v, R.id.w_band_bg, "setColorFilter", ft.band); paint(v, R.id.w_band_text, "setTextColor", ft.onBand); }
        text(v, R.id.w_title, tt.t, tt.s, tt.n);
        paint(v, R.id.w_title, "setTextColor", ft.ink);
        show(v, R.id.w_meta, metaOn);
        if (metaOn) { text(v, R.id.w_meta, meta, 13, 1); paint(v, R.id.w_meta, "setTextColor", ft.soft); }
        v.setOnClickPendingIntent(R.id.w_text, open(fj.place));
        show(v, R.id.w_up, t1 != null);
        if (t1 != null) {
            text(v, R.id.w_up_text, uc.t, uc.s, uc.n);
            v.setOnClickPendingIntent(R.id.w_up, open(uj.place));
            v.setContentDescription(R.id.w_up, "Upkeep: " + uj.name);
        }
        String word = one(fj.done ? new String[]{"Done today", "Done"} : new String[]{"Mark done"}, iw - 94, 15, true);
        paint(v, R.id.w_pill_bg, "setColorFilter", fj.done ? ACCENT : ft.box);
        ring(v, fj, fj.done ? ON_ACCENT : ft.ink, ACCENT);
        show(v, R.id.w_tick_text, word != null);
        if (word != null) { text(v, R.id.w_tick_text, word, 15, 1); paint(v, R.id.w_tick_text, "setTextColor", fj.done ? ON_ACCENT : ft.ink); }
        v.setOnClickPendingIntent(R.id.w_tick, act(fj.tickVerb, fj.id));
        v.setContentDescription(R.id.w_tick, (fj.done ? "Done today: " : "Mark done: ") + fj.name);
        v.setOnClickPendingIntent(R.id.w_next, act(fj.nextVerb, fj.id));
        v.setContentDescription(R.id.w_next, fj.another);
        return v;
    }

    /** The fix's short name in up to 3 lines, the largest that fits its box under the band (tag: the band's height, or 0). */
    private Word fitFix(WidgetBook.Fix fix, float width, float room, float tag) {
        for (float sp : SMALL_TYPE) {
            int n = ink.rows(fix.tag, width, sp, true);
            if (n <= 3 && tag + 12 + lh(sp, true, n) + 2 <= room) return new Word(fix.tag, sp, n);
        }
        return null;
    }

    /** A phone on its side, one row high: the fix, and the upkeep job where there is room. */
    private RemoteViews flat() {
        boolean two = W >= 480 && uj != null, high = !two && uj != null && H - 24 >= 116;
        float rw = (W - 2 * (E - 4) - (two ? 8 : 0)) / (two ? 2 : 1), room = high ? (H - 24) / 2 : H - 16;
        RemoteViews r = high ? root(false) : root(true);
        int e = px(E - 4), v8 = px(8);
        r.setViewPadding(R.id.w_col, e, v8, e, v8);
        RemoteViews fixPart = fj != null ? line(fj, flatPlan(fj, rw, room, new float[][]{{20}, {17}, {15, 13}})) : allDone(rw, true);
        RemoteViews upPart = uj != null && (two || high) ? line(uj, flatPlan(uj, rw, room, new float[][]{SMALL_TYPE})) : null;
        int s = high ? R.layout.w_slot_fill : R.layout.w_slot_flat;
        r.addView(R.id.w_col, slot(s, fixPart));
        if (upPart != null) { r.addView(R.id.w_col, rv(high ? R.layout.w_gap8 : R.layout.w_hgap8)); r.addView(R.id.w_col, slot(s, upPart)); }
        return r;
    }

    private Plan flatPlan(Job j, float rw, float room, float[][] sizes) {
        for (float[] sz : sizes) for (int[] level : LINE) { Plan p = linePlan(j, rw - 96, sz, level); if (p != null && p.h <= room) return p; }
        Plan p = new Plan();
        p.t = new Word(j.names[0][j.names[0].length - 1], 13, 2); p.w = rw - 96; p.h = 58;
        return p;
    }

    /** wide, 360 and more: the weather on top, then the fix and the upkeep job side by side, each on its box, and the count at the foot. */
    private RemoteViews pair() {
        float fw = Math.round((iw - 8) * 0.575f);
        float[] fixSizes = {20, 17, 15, 13};
        Plans PF = new Plans(fixJobs(), BOX.length, (j, i) -> boxPlan(j, fw - 24, fixSizes, BOX[i]));
        Plans PU = new Plans(upJobs(), BOX.length, (j, i) -> boxPlan(j, iw - 8 - fw - 24, SMALL_TYPE, BOX[i]));
        SkyPlan sp = skyPlan();
        float rs = sp != null ? ih - 28 - sp.h - 8 : 0;
        boolean wx = sp != null && fitsAt(PF, rs) && fitsAt(PU, rs);
        float room = ih - 28 - (wx ? sp.h + 8 : 0);
        RemoteViews r = root(false);
        if (wx) { r.addView(R.id.w_col, skyPart(sp)); r.addView(R.id.w_col, rv(R.layout.w_gap8)); }
        RemoteViews two = rv(R.layout.w_pair);
        two.removeAllViews(R.id.w_pair_a);
        two.removeAllViews(R.id.w_pair_b);
        two.addView(R.id.w_pair_a, slot(R.layout.w_slot_match, fj != null ? box(fj, PF.of(b.fixes.indexOf(t.fix), PF.level(room), room), room) : allDone(fw, false)));
        two.addView(R.id.w_pair_b, slot(R.layout.w_slot_match, uj != null ? box(uj, PU.of(b.ups.indexOf(t.up), PU.level(room), room), room) : upNone(iw - 8 - fw)));
        r.addView(R.id.w_col, two);
        r.addView(R.id.w_col, rv(R.layout.w_gap8));
        r.addView(R.id.w_col, head(new String[]{"Easy fix of the day", "Easy fix"}, false));
        return r;
    }

    private static boolean fitsAt(Plans p, float room) {
        int i = -1;
        for (int k = 0; k < p.H.length; k++) if (p.H[k] <= room) { i = k; break; }
        return i >= 0 && i <= 3;
    }

    /** One over the other: the weather on top, the fix, then the upkeep job; at the foot the count and a strip of the easy fixes, with the next ones where tall and large have room. */
    private RemoteViews stack() {
        boolean fl = f.equals("wide"), ul = !f.equals("tall");
        float bw = iw - 24, lw = iw - 96, hh = fl ? 28 : 40;
        float[] sizes = big ? (W >= 320 ? new float[]{20, 17, 15, 13} : new float[]{17, 15, 13}) : f.equals("tall") ? new float[]{17, 15, 13} : SMALL_TYPE;
        Plans PF = fl ? new Plans(fixJobs(), LINE.length, (j, i) -> linePlan(j, lw, sizes, LINE[i])) : new Plans(fixJobs(), BOX.length, (j, i) -> boxPlan(j, bw, sizes, BOX[i]));
        Plans PU = ul ? new Plans(upJobs(), LINE.length, (j, i) -> linePlan(j, lw, SMALL_TYPE, LINE[i])) : new Plans(upJobs(), BOX.length, (j, i) -> boxPlan(j, bw, SMALL_TYPE, BOX[i]));
        float[] HF = fj != null ? PF.H : new float[]{64 + lh(doneText(iw - 32).s, true, doneText(iw - 32).n)};
        float[] HU = uj != null ? PU.H : new float[]{56};
        SkyPlan sp = skyPlan();
        int[] L = null;   // {i, j, head, sky}
        float rest = 0;
        int[][] tries = {{1, 1, 1}, {1, 0, 1}, {0, 0, 1}, {1, 0, 0}, {0, 0, 0}};
        for (int[] o : tries) {
            boolean hd = o[0] == 1, sk = o[1] == 1, fu = o[2] == 1;
            if ((sk && sp == null) || (!hd && big)) continue;
            float room = ih - (hd ? hh : 0) - (sk ? sp.h + 8 : 0) - 8;
            int[] p = pick(HF, HU, room, fu ? (fl ? 1 : 3) : 9, fu ? (ul ? 1 : 3) : 9);
            if (p != null) { L = new int[]{p[0], p[1], o[0], o[1]}; rest = room - HF[p[0]] - HU[p[1]]; break; }
        }
        if (L == null && fl) return flat();
        if (L == null) return small();   // too cramped for the boxes: the small layout fits any height
        float hf = Math.min(HF[L[0]], ih), hu = Math.min(HU[L[1]], ih);
        boolean st = !fl && rest >= 20, exact = Build.VERSION.SDK_INT >= 31;
        RemoteViews r = root(false);
        if (L[3] == 1) { r.addView(R.id.w_col, skyPart(sp)); r.addView(R.id.w_col, rv(R.layout.w_gap8)); }
        RemoteViews fixPart = fj != null ? (fl ? line(fj, PF.of(b.fixes.indexOf(t.fix), L[0], hf)) : box(fj, PF.of(b.fixes.indexOf(t.fix), L[0], hf), hf)) : allDone(iw, false);
        r.addView(R.id.w_col, fj != null ? sized(fixPart, hf, !fl) : slot(R.layout.w_slot_wrap, fixPart));
        r.addView(R.id.w_col, rv(R.layout.w_gap8));
        RemoteViews upPart = uj != null ? (ul ? line(uj, PU.of(b.ups.indexOf(t.up), L[1], hu)) : box(uj, PU.of(b.ups.indexOf(t.up), L[1], hu), hu)) : upNone(iw);
        r.addView(R.id.w_col, uj != null ? sized(upPart, hu, false) : slot(R.layout.w_slot_wrap, upPart));
        // what comes after today's fix in the rotation, where the widget is tall enough
        if (exact) {
            List<WidgetBook.Fix> q = after();
            float qw = iw - 22;
            float qs = 15;
            for (WidgetBook.Fix x : q) if (ink.rows(x.tag, qw, 15, true) > 2) { qs = 13; break; }
            int qn = 1;
            for (WidgetBook.Fix x : q) qn = Math.max(qn, ink.rows(x.tag, qw, qs, true));
            float pitch = lh(qs, true, qn) + 4 + lh(13, false, 1) + 10, headH = 8 + lh(15, true, 1) + 6, qRoom = rest - (st ? 20 : 0) - headH;
            int k = (int) Math.floor(qRoom / pitch);
            if (!fl && !q.isEmpty() && qn <= 3 && k >= 1) {
                RemoteViews h = rv(R.layout.w_next_head);
                text(h, R.id.w_next_head, "Up next · " + q.size(), 15, 1);
                r.addView(R.id.w_col, h);
                for (int i = 0; i < Math.min(k, q.size()); i++) r.addView(R.id.w_col, nextRow(q.get(i), qw, qs, qn));
            }
            r.addView(R.id.w_col, rv(R.layout.w_fill));
        } else if (fj == null || fl) r.addView(R.id.w_col, rv(R.layout.w_fill));
        if (L[2] == 1 || st) {
            r.addView(R.id.w_col, rv(st ? R.layout.w_gap12 : R.layout.w_gap8));
            if (L[2] == 1) r.addView(R.id.w_col, head(f.equals("tall") ? new String[]{"Easy fix"} : new String[]{"Easy fix of the day", "Easy fix"}, !fl));
            if (L[2] == 1 && st) r.addView(R.id.w_col, rv(R.layout.w_gap8));
            if (st) r.addView(R.id.w_col, strip());
        }
        return r;
    }

    private List<WidgetBook.Fix> after() {
        List<WidgetBook.Fix> o = t.fixOpen;
        int i = t.fix == null ? -1 : o.indexOf(t.fix);
        if (i < 0) return new ArrayList<>(o);
        List<WidgetBook.Fix> q = new ArrayList<>(o.subList(i + 1, o.size()));
        q.addAll(o.subList(0, i));
        return q;
    }

    private RemoteViews nextRow(WidgetBook.Fix x, float qw, float qs, int qn) {
        WidgetBook.Tone c = b.tone(x);
        RemoteViews v = rv(R.layout.w_next_row);
        paint(v, R.id.w_row_dot, "setColorFilter", new int[]{c.box[0], c.box[0]});
        text(v, R.id.w_row_title, x.tag, qs, qn);
        String said = one(new String[]{c.brief + " · " + x.time, c.brief}, qw, 13, false);
        text(v, R.id.w_row_said, said != null ? said : c.brief, 13, 1);
        v.setOnClickPendingIntent(R.id.w_row, open("repairs/" + x.id));
        return v;
    }

    // ---------- RemoteViews helpers ----------

    private RemoteViews rv(int layout) { return new RemoteViews(pkg, layout); }

    private RemoteViews root(boolean row) {
        RemoteViews r = rv(row ? R.layout.w_root_row : R.layout.w_root);
        int e = px(E);
        r.setViewPadding(R.id.w_col, e, e, e, e);
        r.removeAllViews(R.id.w_col);   // the launcher re-uses the views it drew last time: without this, parts would stack up
        return r;
    }

    private RemoteViews slot(int layout, RemoteViews content) {
        RemoteViews s = rv(layout);
        s.removeAllViews(R.id.w_slot);
        s.addView(R.id.w_slot, content);
        return s;
    }

    /** A part of one height whichever job it shows (Android 12 and newer); before that, the fix takes the room left and the rest is as high as it needs. */
    private RemoteViews sized(RemoteViews content, float h, boolean fillBefore12) {
        if (Build.VERSION.SDK_INT >= 31) {
            RemoteViews s = slot(R.layout.w_slot_wrap, content);
            s.setViewLayoutHeight(R.id.w_slot, h, TypedValue.COMPLEX_UNIT_DIP);
            return s;
        }
        return slot(fillBefore12 ? R.layout.w_slot_fill : R.layout.w_slot_wrap, content);
    }

    private void text(RemoteViews v, int id, String s, float sp, int lines) {
        v.setTextViewText(id, s);
        v.setTextViewTextSize(id, TypedValue.COMPLEX_UNIT_SP, sp);
        v.setInt(id, "setMaxLines", Math.max(1, lines));
    }

    /** A color for day and one for night: Android 12 and newer switch by themselves; before that, today's mode. */
    private void paint(RemoteViews v, int id, String method, int[] dayNight) {
        if (Build.VERSION.SDK_INT >= 31) v.setColorInt(id, method, dayNight[0], dayNight[1]);
        else v.setInt(id, method, night ? dayNight[1] : dayNight[0]);
    }

    private int px(float dp) { return Math.round(dp * ink.density); }

    /** Opens that repair or routine in the app itself: the explicit app, so no browser or question comes in between. */
    private PendingIntent open(String place) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(FixWidget.WEB + "#" + place)).setClass(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private PendingIntent act(String verb, String id) { return FixWidget.act(c, verb, id); }

    // ---------- measuring text as the launcher sets it ----------

    static final class Ink {
        final float density;
        private final DisplayMetrics dm;
        private final TextPaint regular = new TextPaint(Paint.ANTI_ALIAS_FLAG), bold = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        private final String scale;   // the screen's density and the person's text size: measurements are kept per both
        // kept between drawings: the widget is drawn often (each tap, each change in the app), and the same texts come back
        private static final Map<String, Integer> ROWS = new ConcurrentHashMap<>();
        private static final Map<String, Float> LINES = new ConcurrentHashMap<>();

        Ink(Context c) {
            dm = c.getResources().getDisplayMetrics();
            density = dm.density;
            scale = density + ":" + c.getResources().getConfiguration().fontScale + ":" + TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 13, dm) + ":";
            if (ROWS.size() > 6000) ROWS.clear();
            regular.setTypeface(Typeface.create("sans-serif", Typeface.NORMAL));
            bold.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        }

        private TextPaint paint(float sp, boolean b) {
            TextPaint p = b ? bold : regular;
            p.setTextSize(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, sp, dm));
            return p;
        }

        /** The height of one line, in dp (no font padding, as the widget's text is set). */
        float lh(float sp, boolean b) {
            String k = scale + sp + (b ? "b" : "r");
            Float v = LINES.get(k);
            if (v == null) { Paint.FontMetricsInt m = paint(sp, b).getFontMetricsInt(); v = (m.descent - m.ascent) / density; LINES.put(k, v); }
            return v;
        }

        float width(String s, float sp, boolean b) { return paint(sp, b).measureText(s) / density; }

        /** How many lines the text takes at that width; 9 if a word is wider than the line. */
        int rows(String s, float widthDp, float sp, boolean b) {
            if (s == null || s.isEmpty()) return 1;
            String k = scale + s + "|" + widthDp + "|" + sp + "|" + b;
            Integer v = ROWS.get(k);
            if (v != null) return v;
            TextPaint p = paint(sp, b);
            int width = (int) Math.floor((widthDp - 1.5f) * density);
            int n;
            if (width <= 0) n = 9;
            else {
                n = 0;
                for (String word : s.split(" ")) if (p.measureText(word) > width) { n = 9; break; }
                if (n == 0) n = StaticLayout.Builder.obtain(s, 0, s.length(), p, width).setIncludePad(false).setBreakStrategy(LineBreaker.BREAK_STRATEGY_SIMPLE)
                        .setHyphenationFrequency(Layout.HYPHENATION_FREQUENCY_NONE).setUseLineSpacingFromFallbacks(true).build().getLineCount();
            }
            ROWS.put(k, n);
            return n;
        }
    }
}

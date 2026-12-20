package app.blackmoor.repairhq;

import android.app.Activity;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.graphics.Rect;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.Layout;
import android.util.Log;
import android.util.SizeF;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.RemoteViews;
import android.widget.TextView;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

/**
 * Test build only. mode=host: the real Fix of the Day widget, through Android's own widget host, at the sizes asked
 * ("374x419,179x204"), for screenshots and real taps. mode=check: every job at every size, drawn and laid out here,
 * looking for text that is cut or squeezed and parts that stick out; the report goes to files/widget-check-TAG.txt.
 */
public class WidgetLab extends Activity {
    private static final String TAG = "WidgetLab";
    private static final int HOST = 4711;
    private AppWidgetHost host;
    private final List<Integer> ids = new ArrayList<>();
    private boolean direct;
    private final List<FrameLayout> spots = new ArrayList<>();
    private final List<float[]> spotSizes = new ArrayList<>();
    private final Handler redraw = new Handler(Looper.getMainLooper());
    private String drawn = "";
    private int padX, padY;
    private static WidgetLab current;   // the newest test screen: an older one closing must not stop the newer one's widget host

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        Intent i = getIntent();
        if ("check".equals(i.getStringExtra("mode"))) { check(i.getStringExtra("tag")); return; }
        String sizes = i.getStringExtra("sizes");
        if (sizes == null) sizes = "374x419";

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF8E9AA6);   // a plain wallpaper
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        root.addView(col, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        root.setOnApplyWindowInsetsListener((v, in) -> {
            Insets e = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            col.setPadding(e.left + dp(16), e.top + dp(12), e.right + dp(16), e.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(root);

        current = this;
        host = new AppWidgetHost(this, HOST);
        host.deleteHost();   // ids left from a test screen that was stopped without closing
        host.startListening();
        AppWidgetManager m = AppWidgetManager.getInstance(this);
        ComponentName cn = new ComponentName(this, FixWidget.class);
        LinearLayout row = null;
        int rowWidth = 0, screen = (int) (getResources().getDisplayMetrics().widthPixels / getResources().getDisplayMetrics().density) - 32;
        for (String s : sizes.split(",")) {
            String[] wh = s.trim().split("x");
            float w = Float.parseFloat(wh[0]), h = Float.parseFloat(wh[1]);
            View v = null;
            if (!direct) {
                int id = host.allocateAppWidgetId();
                if (m.bindAppWidgetIdIfAllowed(id, cn)) {
                    ids.add(id);
                    AppWidgetProviderInfo info = m.getAppWidgetInfo(id);
                    AppWidgetHostView hv = host.createView(this, id, info);
                    // the host takes its default padding off the sizes it tells the widget: give the view that padding around the size asked
                    Rect pad = AppWidgetHostView.getDefaultPaddingForWidget(this, cn, null);
                    hv.setPadding(pad.left, pad.top, pad.right, pad.bottom);
                    float d = getResources().getDisplayMetrics().density;
                    hv.updateAppWidgetSize(new Bundle(), Collections.singletonList(new SizeF(w + (pad.left + pad.right) / d, h + (pad.top + pad.bottom) / d)));
                    padX = pad.left + pad.right; padY = pad.top + pad.bottom;
                    v = hv;
                } else {
                    host.deleteAppWidgetId(id);
                    direct = true;   // this phone did not let the test screen hold widgets: the same drawing, applied here
                    Log.w(TAG, "not allowed to bind (adb shell appwidget grantbind --package " + getPackageName() + "): drawing the widget here");
                }
            }
            if (direct) { FrameLayout f = new FrameLayout(this); spots.add(f); spotSizes.add(new float[]{w, h}); v = f; }
            if (row == null || rowWidth + w + 12 > screen) {
                row = new LinearLayout(this);
                row.setOrientation(LinearLayout.HORIZONTAL);
                LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                rp.bottomMargin = dp(12);
                col.addView(row, rp);
                rowWidth = 0;
            }
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(w) + (direct ? 0 : padX), dp(h) + (direct ? 0 : padY));
            lp.rightMargin = dp(12);
            row.addView(v, lp);
            rowWidth += (int) w + 12;
        }
        int[] all = new int[ids.size()];
        for (int k = 0; k < all.length; k++) all[k] = ids.get(k);
        if (all.length > 0) sendBroadcast(new Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).setClass(this, FixWidget.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, all));
        if (direct) redraw.post(this::drawHere);
        Log.i(TAG, "WIDGETS " + (direct ? "drawn here: " + spots.size() : "in Android's widget host: " + ids.size()));
    }

    /** Without the widget host: draws the widget's RemoteViews here whenever what it knows changes. Taps send the same PendingIntents. */
    private void drawHere() {
        if (isFinishing() || isDestroyed()) return;
        String now = getSharedPreferences("widget", MODE_PRIVATE).getAll() + "|" + LocalDate.now() + "|" + (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK);
        if (!now.equals(drawn)) {
            drawn = now;
            WidgetBook b = FixWidget.book(this);
            WidgetState w = WidgetState.load(FixWidget.store(this));
            for (int k = 0; k < spots.size() && b != null; k++) {
                FrameLayout f = spots.get(k);
                float[] s = spotSizes.get(k);
                RemoteViews rv = FixWidget.draw(this, b, w, s[0], s[1]);
                f.removeAllViews();
                f.addView(rv.apply(this, f));
            }
        }
        redraw.postDelayed(this::drawHere, 500);
    }

    @Override
    protected void onDestroy() {
        redraw.removeCallbacksAndMessages(null);
        if (host != null) {
            for (int id : ids) host.deleteAppWidgetId(id);
            if (current == this) host.stopListening();   // the same host number: stopping here would stop a newer screen's updates
        }
        if (current == this) current = null;
        super.onDestroy();
    }

    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    // ---------- the check: every job at every size ----------

    private static final float[][] SIZES = {
            {130, 160}, {150, 180}, {179, 204}, {200, 240}, {240, 270},   // small
            {130, 280}, {179, 419}, {220, 520},   // tall
            {250, 99}, {300, 120}, {374, 110}, {480, 120}, {640, 150},   // one row high
            {250, 204}, {300, 230}, {350, 270}, {374, 204}, {420, 250}, {520, 275},   // wide
            {250, 280}, {300, 320}, {374, 310}, {374, 419}, {412, 600}, {700, 800}};   // large

    private void check(String tag) {
        String name = "widget-check-" + (tag == null ? "x" : tag.replaceAll("[^a-z0-9-]", "")) + ".txt";
        deleteFile(name);
        WidgetBook b = FixWidget.book(this);
        StringBuilder out = new StringBuilder();
        if (b == null) { write(name, "FAIL no catalog\n"); return; }
        Configuration conf = new Configuration(getResources().getConfiguration());
        Context day = createConfigurationContext(conf);
        ZoneId z = ZoneId.systemDefault();
        long today = LocalDate.now(z).toEpochDay(), now = System.currentTimeMillis();
        List<Runnable> work = new ArrayList<>();
        int[] seen = {0, 0};
        List<String> problems = new ArrayList<>();
        String[] weathers = {calm(today), freeze(today)};
        for (float[] s : SIZES)
            for (String wx : weathers) {
                for (int k = 0; k < b.fixes.size(); k++)
                    for (int done = 0; done < 2; done++) {
                        final int kk = k, dd = done;
                        work.add(() -> one(day, b, s, wx, b.fixes.get(kk).id, b.ups.get(kk % b.ups.size()).id, dd == 1, false, today, now, z, seen, problems));
                    }
                for (int u = 0; u < b.ups.size(); u++) {
                    final int uu = u;
                    work.add(() -> one(day, b, s, wx, b.fixes.get(uu % b.fixes.size()).id, b.ups.get(uu).id, false, uu % 2 == 0, today, now, z, seen, problems));
                }
            }
        for (float[] s : SIZES) work.add(() -> { allDone(day, b, s, today, now, z, seen, problems); });
        Handler h = new Handler(Looper.getMainLooper());
        Runnable step = new Runnable() {
            int at = 0;
            @Override public void run() {
                if (isDestroyed()) return;
                long until = System.currentTimeMillis() + 40;
                while (at < work.size() && System.currentTimeMillis() < until) work.get(at++).run();
                if (at < work.size()) { h.post(this); return; }
                out.append(String.format(Locale.ROOT, "checked %d drawings at %d sizes, text size %.2f; %d problems\n", seen[0], SIZES.length, getResources().getConfiguration().fontScale, problems.size()));
                java.util.Map<String, Integer> by = new java.util.TreeMap<>();
                for (String p : problems) { String[] w = p.split(" "); String key = w[0] + " " + (w.length > 1 ? w[1] : ""); by.put(key, by.getOrDefault(key, 0) + 1); }
                for (java.util.Map.Entry<String, Integer> e : by.entrySet()) out.append("  ").append(e.getValue()).append(" × ").append(e.getKey()).append('\n');
                int k = 0;
                for (String p : problems) { if (k++ < 150) out.append(p).append('\n'); }
                write(name, out.toString());
                Log.i(TAG, "WIDGET CHECK DONE " + name);
            }
        };
        h.post(step);
    }

    private String calm(long day) {
        return "{\"at\":" + System.currentTimeMillis() + ",\"days\":[" + wxDay(day, 9, 1, 0, 0, 20) + "," + wxDay(day + 1, 12, 3, 0, 0, 30) + "," + wxDay(day + 2, 8, 2, 0, 0, 25) + "]}";
    }

    private String freeze(long day) {
        long wed = day;   // the longest day name in 2 days or less, if Wednesday is one
        for (long d = day; d <= day + 2; d++) if (LocalDate.ofEpochDay(d).getDayOfWeek().getValue() == 3) wed = d;
        return "{\"at\":" + (System.currentTimeMillis() - 7 * WidgetState.HOUR) + ",\"days\":[" + wxDay(day, 2, -3, 0, 0, 20) + "," + wxDay(day + 1, 1, wed == day + 1 ? -21 : -2, 0, 0, 30) + "," + wxDay(day + 2, -9, wed == day + 2 || wed == day ? -21 : -12, 0, 0, 25) + "]}";
    }

    private static String wxDay(long day, double hi, double lo, double p, double s, double g) {
        return String.format(Locale.ROOT, "{\"d\":\"%s\",\"hi\":%.1f,\"lo\":%.1f,\"p\":%.1f,\"s\":%.1f,\"g\":%.1f}", LocalDate.ofEpochDay(day), hi, lo, p, s, g);
    }

    private void one(Context c, WidgetBook b, float[] s, String wx, String fix, String up, boolean fixDone, boolean upDone, long today, long now, ZoneId z, int[] seen, List<String> problems) {
        try {
            WidgetState w = new WidgetState();
            JSONObject snap = new JSONObject("{\"done\":{},\"up\":{}}");
            String iso = java.time.Instant.ofEpochMilli(now).toString();
            if (fixDone) snap.getJSONObject("done").put(fix, iso);
            if (upDone) snap.getJSONObject("up").put(up, iso);
            w.snap = snap;
            if (wx != null) w.wx = new JSONObject(wx);
            w.pinDay = today; w.pinFix = fix; w.pinUp = up;
            draw(c, b, w, s, today, now, z, seen, problems, fix + "/" + up + (fixDone ? " done" : "") + (upDone ? " up-done" : "") + (wx == null ? "" : wx.contains("\"lo\":-") ? " freeze" : " calm"));
        } catch (JSONException e) { problems.add("FAIL " + e); }
    }

    private void allDone(Context c, WidgetBook b, float[] s, long today, long now, ZoneId z, int[] seen, List<String> problems) {
        try {
            WidgetState w = new WidgetState();
            JSONObject done = new JSONObject(), up = new JSONObject();
            String iso = java.time.Instant.ofEpochMilli(now).toString();
            for (WidgetBook.Fix x : b.fixes) done.put(x.id, iso);
            for (WidgetBook.Up u : b.ups) up.put(u.id, iso);
            w.snap = new JSONObject().put("done", done).put("up", up);
            w.wx = new JSONObject(calm(today));
            draw(c, b, w, s, today, now, z, seen, problems, "all done");
            WidgetState fresh = new WidgetState();
            draw(c, b, fresh, s, today, now, z, seen, problems, "fresh");
        } catch (JSONException e) { problems.add("FAIL " + e); }
    }

    private void draw(Context c, WidgetBook b, WidgetState w, float[] s, long today, long now, ZoneId z, int[] seen, List<String> problems, String what) {
        String where = String.format(Locale.ROOT, "%.0fx%.0f %s", s[0], s[1], what);
        try {
            WidgetState.Today t = w.today(b, today, z);
            WidgetState.Sky sky = w.sky(today, now, z, Locale.US, false, true, true);
            RemoteViews rv = new WidgetDraw(c, b, w, t, sky, true, s[0], s[1]).draw();
            FrameLayout parent = new FrameLayout(c);
            View v = rv.apply(c, parent);
            int wp = dp(s[0]), hp = dp(s[1]);
            parent.addView(v, new FrameLayout.LayoutParams(wp, hp));
            parent.measure(View.MeasureSpec.makeMeasureSpec(wp, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(hp, View.MeasureSpec.EXACTLY));
            parent.layout(0, 0, wp, hp);
            seen[0]++;
            walk(v, v, problems, where);
        } catch (RuntimeException e) {
            problems.add("CRASH " + where + ": " + e);
            Log.w(TAG, where, e);
        }
    }

    private void walk(View v, View root, List<String> problems, String where) {
        if (v.getVisibility() != View.VISIBLE) return;
        boolean leaf = !(v instanceof ViewGroup) || ((ViewGroup) v).getChildCount() == 0;
        if (leaf && v.getWidth() > 0 && v.getHeight() > 0) {
            int x = 0, y = 0;
            for (View p = v; p != root && p != null; p = (View) p.getParent()) { x += p.getLeft(); y += p.getTop(); }
            if (x < -1 || y < -1 || x + v.getWidth() > root.getWidth() + 1 || y + v.getHeight() > root.getHeight() + 1)
                problems.add("OUT " + where + ": " + name(v) + " at " + x + "," + y + " " + v.getWidth() + "x" + v.getHeight() + " in " + root.getWidth() + "x" + root.getHeight());
            View parent = (View) v.getParent();
            if (parent != null && parent != root.getParent() && (v.getRight() > parent.getWidth() + 1 || v.getBottom() > parent.getHeight() + 1 || v.getLeft() < -1 || v.getTop() < -1))
                problems.add("CLIPPED " + where + ": " + name(v) + " " + v.getLeft() + "," + v.getTop() + "-" + v.getRight() + "," + v.getBottom() + " in " + parent.getWidth() + "x" + parent.getHeight());
        }
        if (v instanceof TextView) {
            TextView tv = (TextView) v;
            CharSequence s = tv.getText();
            Layout l = tv.getLayout();
            if (s != null && s.length() > 0 && l != null) {
                int n = l.getLineCount();
                if (n > 0 && l.getEllipsisCount(n - 1) > 0) problems.add("CUT " + where + ": \"" + s + "\"");
                int need = l.getHeight() + tv.getCompoundPaddingTop() + tv.getCompoundPaddingBottom();
                if (need > tv.getHeight() + 1) problems.add("SQUEEZED " + where + ": \"" + s + "\" needs " + need + " has " + tv.getHeight());
            }
            if (s != null && s.length() > 0 && tv.getWidth() <= 0) problems.add("NO ROOM " + where + ": \"" + s + "\"");
        }
        if (v instanceof ViewGroup) { ViewGroup g = (ViewGroup) v; for (int k = 0; k < g.getChildCount(); k++) walk(g.getChildAt(k), root, problems, where); }
    }

    private String name(View v) {
        if (v instanceof TextView) return "text \"" + ((TextView) v).getText() + "\"";
        String id = "";
        try { if (v.getId() != View.NO_ID) id = getResources().getResourceEntryName(v.getId()); } catch (RuntimeException ignored) { }
        return v.getClass().getSimpleName() + (id.isEmpty() ? "" : " " + id);
    }

    private void write(String name, String text) {
        try (FileOutputStream o = openFileOutput(name, MODE_PRIVATE)) { o.write(text.getBytes(StandardCharsets.UTF_8)); }
        catch (IOException e) { Log.w(TAG, "write", e); }
    }
}

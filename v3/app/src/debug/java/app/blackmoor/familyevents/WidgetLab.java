package app.blackmoor.familyevents;

import android.app.Activity;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Insets;
import android.graphics.Rect;
import android.os.Bundle;
import android.util.Log;
import android.util.SizeF;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Test build only: the real Family Events widget, through Android's own widget host, at the sizes asked ("374x419,179x204"),
 * on a plain wallpaper, for the phone test's screenshots and real taps.
 */
public class WidgetLab extends Activity {
    private static final String TAG = "WidgetLab";
    private static final int HOST = 4712;
    private AppWidgetHost host;
    // the newest test screen: a screen that is replaced closes after the new one opened, and the host number is shared,
    // so only the newest may stop listening (else the new screen's widgets never get their updates)
    private static WidgetLab live;
    private final List<Integer> ids = new ArrayList<>();

    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        String sizes = getIntent().getStringExtra("sizes");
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

        live = this;
        host = new AppWidgetHost(this, HOST);
        host.deleteHost();   // ids left from a test screen that was stopped without closing
        host.startListening();
        AppWidgetManager m = AppWidgetManager.getInstance(this);
        ComponentName cn = new ComponentName(this, EventsWidget.class);
        LinearLayout row = null;
        int rowWidth = 0, screen = (int) (getResources().getDisplayMetrics().widthPixels / getResources().getDisplayMetrics().density) - 32;
        java.util.Map<Class<?>, List<Integer>> byKind = new java.util.HashMap<>();
        for (String s : sizes.split(",")) {
            // 2.5: "next:179x204", "search:374x70" or "pick:179x70" hold the small widgets; a bare size, the big one
            String kind = s.contains(":") ? s.substring(0, s.indexOf(':')).trim() : "";
            Class<?> k = "next".equals(kind) ? SmallWidgets.Next.class : "search".equals(kind) ? SmallWidgets.Search.class : "pick".equals(kind) ? SmallWidgets.Pick.class : EventsWidget.class;
            ComponentName cn1 = new ComponentName(this, k);
            if (!kind.isEmpty()) s = s.substring(s.indexOf(':') + 1);
            String[] wh = s.trim().split("x");
            float w = Float.parseFloat(wh[0]), h = Float.parseFloat(wh[1]);
            int id = host.allocateAppWidgetId();
            if (!m.bindAppWidgetIdIfAllowed(id, cn1)) {
                host.deleteAppWidgetId(id);
                TextView t = new TextView(this);
                t.setText("Not allowed to hold widgets: adb shell appwidget grantbind --package " + getPackageName());
                col.addView(t);
                Log.w(TAG, "NOT ALLOWED TO BIND");
                break;
            }
            if (kind.matches("hill|line|dial")) EventsWidget.prefs(this).edit().putString("design:" + id, kind).apply();   // 3.2: "dial:374x419", the big one in that design
            ids.add(id); byKind.computeIfAbsent(k, x -> new ArrayList<>()).add(id);
            AppWidgetProviderInfo info = m.getAppWidgetInfo(id);
            AppWidgetHostView hv = host.createView(this, id, info);
            Rect pad = AppWidgetHostView.getDefaultPaddingForWidget(this, cn1, null);
            hv.setPadding(pad.left, pad.top, pad.right, pad.bottom);
            float d = getResources().getDisplayMetrics().density;
            hv.updateAppWidgetSize(new Bundle(), Collections.singletonList(new SizeF(w + (pad.left + pad.right) / d, h + (pad.top + pad.bottom) / d)));
            if (row == null || rowWidth + w + 12 > screen) {
                row = new LinearLayout(this);
                row.setOrientation(LinearLayout.HORIZONTAL);
                LinearLayout.LayoutParams rp = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                rp.bottomMargin = dp(12);
                col.addView(row, rp);
                rowWidth = 0;
            }
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(w) + pad.left + pad.right, dp(h) + pad.top + pad.bottom);
            lp.rightMargin = dp(12);
            row.addView(hv, lp);
            rowWidth += (int) w + 12;
        }
        int[] all = new int[ids.size()];
        for (int k = 0; k < all.length; k++) all[k] = ids.get(k);
        for (java.util.Map.Entry<Class<?>, List<Integer>> e : byKind.entrySet()) {
            int[] some = new int[e.getValue().size()]; for (int q = 0; q < some.length; q++) some[q] = e.getValue().get(q);
            sendBroadcast(new Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE).setClass(this, e.getKey()).putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, some));
        }
        Log.i(TAG, "WIDGETS in Android's widget host: " + ids.size());
    }

    @Override
    protected void onDestroy() {
        if (host != null) { if (live == this) { host.stopListening(); live = null; } for (int id : ids) host.deleteAppWidgetId(id); }
        super.onDestroy();
    }
}

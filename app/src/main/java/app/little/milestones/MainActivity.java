package app.little.milestones;

import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.print.PrintManager;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewTreeObserver;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Locale;

/**
 * Shows the app's screens, which lie inside the APK, and gives them what only the phone can do:
 * saving, haptics, the Back gesture, sharing, the edges of the screen, and the link of the home screen widget.
 * The app has no internet permission. Links to sources open in the browser.
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", PAGE = "https://" + HOST + "/index.html";

    private FrameLayout frame;
    private WebView web;
    private Store store;
    private String first = "";
    private boolean loaded;
    private volatile boolean ready;
    private volatile String room = "0,0,0";   // in dp: the bar at the top, the bar at the foot, 1 with the keyboard open
    private Object back;   // OnBackInvokedCallback, from Android 13 on
    private boolean backOn, deep;   // deep: the page shows something other than Today

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        store = Store.of(this);
        first = saved != null ? saved.getString("at", "") : place(getIntent());

        Window w = getWindow();
        w.setDecorFitsSystemWindows(false);
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        w.setNavigationBarContrastEnforced(false);

        frame = new FrameLayout(this);
        web = new WebView(this);
        frame.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(frame);
        boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        WindowInsetsController bars = w.getInsetsController();
        if (bars != null) bars.setSystemBarsAppearance(night ? 0 : WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS, WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);   // only in test builds
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setSupportZoom(false);
        s.setTextZoom(Math.round(100 * Math.min(1.2f, getResources().getConfiguration().fontScale)));
        if (Build.VERSION.SDK_INT >= 33) s.setAlgorithmicDarkeningAllowed(false);   // the app has its own dark colors
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setVerticalScrollBarEnabled(false);
        web.addJavascriptInterface(new Phone(), "Phone");
        web.setWebViewClient(new Client());

        // edge to edge: the page draws under the bars and gets told how high they are
        frame.setOnApplyWindowInsetsListener((v, i) -> {
            Insets edge = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()), keys = i.getInsets(WindowInsets.Type.ime());
            boolean typing = keys.bottom > edge.bottom;
            v.setPadding(edge.left, 0, edge.right, typing ? keys.bottom : 0);
            float d = getResources().getDisplayMetrics().density;
            begin(String.format(Locale.ROOT, "%.1f,%.1f,%d", edge.top / d, typing ? 0f : edge.bottom / d, typing ? 1 : 0));
            return WindowInsets.CONSUMED;
        });
        frame.postDelayed(() -> { if (!loaded) begin(room); }, 600);

        // the start picture stays until the first screen is there
        long since = SystemClock.uptimeMillis();
        frame.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override
            public boolean onPreDraw() {
                if (!ready && SystemClock.uptimeMillis() - since < 2500) return false;
                frame.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
    }

    private void begin(String now) {
        boolean other = !now.equals(room);
        room = now;
        if (!loaded) { loaded = true; web.loadUrl(PAGE + "#" + (first.isEmpty() ? "today" : first)); }
        else if (other) web.evaluateJavascript("window.onroom&&onroom('" + now + "')", null);
    }

    /** What stands behind the # of the widget's link or of a shortcut. Only plain signs get through. */
    private static String place(Intent i) {
        Uri u = i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0 ? null : i.getData();
        String f = u == null ? null : u.getEncodedFragment();
        return f != null && f.length() <= 600 && f.matches("[\\w.-]+") ? f : "";
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        String f = place(i);
        if (f.isEmpty()) return;
        if (loaded) web.evaluateJavascript("location.hash='" + f + "'", null); else first = f;
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        String u = web.getUrl();
        int i = u == null ? -1 : u.indexOf('#');
        b.putString("at", i < 0 ? first : u.substring(i + 1));
    }

    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onPause() { web.onPause(); store.flush(); super.onPause(); }
    @Override protected void onDestroy() { frame.removeView(web); web.destroy(); super.onDestroy(); }

    // BACK: on any page but Today, through the app's own Back, which knows where it came from. On Today, out of the app.
    // (WebView's own history isn't enough: Chrome's engine skips steps that a page added by itself, such as Today
    // under a page that the widget opened.)
    private void backState(boolean on) {
        deep = on;
        if (Build.VERSION.SDK_INT < 33 || on == backOn) return;
        backOn = on;
        Back.set(this, on);
    }

    private void pageBack() { web.evaluateJavascript("window.goBack&&goBack()", null); }

    /** Android 13 and newer. A class of its own, so that older phones never meet it. */
    @TargetApi(33)
    private static final class Back {
        static void set(MainActivity a, boolean on) {
            if (a.back == null) a.back = (OnBackInvokedCallback) a::pageBack;
            OnBackInvokedDispatcher d = a.getOnBackInvokedDispatcher();
            if (on) d.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, (OnBackInvokedCallback) a.back);
            else d.unregisterOnBackInvokedCallback((OnBackInvokedCallback) a.back);
        }
    }

    @SuppressWarnings("deprecation")
    @SuppressLint("GestureBackNavigation")   // Android 13 and newer go through Back above; this is for Android 11 and 12
    @Override
    public void onBackPressed() { if (deep) pageBack(); else super.onBackPressed(); }   // Android 11 and 12

    private void open(Uri u) {
        String s = u.getScheme();
        if (!"https".equals(s) && !"http".equals(s)) return;
        go(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
    }

    private void go(Intent i) {
        try { startActivity(i); }
        catch (ActivityNotFoundException e) { Toast.makeText(this, R.string.none, Toast.LENGTH_SHORT).show(); }
    }

    private final class Client extends WebViewClient {
        /** Each file of the page comes out of the APK. Nothing else is there to load. */
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            String p = r.getUrl().getPath();
            if (HOST.equals(r.getUrl().getHost()) && p != null) {
                String f = p.equals("/") ? "index.html" : p.substring(1);
                try { return new WebResourceResponse(f.endsWith(".html") ? "text/html" : f.endsWith(".woff2") ? "font/woff2" : "text/plain", f.endsWith(".woff2") ? null : "UTF-8", getAssets().open(f)); }
                catch (IOException ignored) { }
            }
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not here", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (HOST.equals(r.getUrl().getHost())) return false;
            open(r.getUrl());
            return true;
        }

        /** Android took the page's memory back while the app was away: start it again at the same place. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    }

    /** What the page can ask of the phone. Only the app's own page is ever shown, so nobody else can call this. */
    private final class Phone {
        @JavascriptInterface public String load() { return store.read(); }
        @JavascriptInterface public void save(String text) { if (text != null) store.write(text); }
        @JavascriptInterface public String room() { return room; }
        @JavascriptInterface public String version() { return getString(R.string.version); }
        @JavascriptInterface public void ready() { ready = true; frame.postInvalidate(); }
        @JavascriptInterface public void deep(boolean on) { runOnUiThread(() -> backState(on)); }
        @JavascriptInterface public void awake(boolean on) { runOnUiThread(() -> web.setKeepScreenOn(on)); }

        /** Dark or light signs in the status bar, as the color behind them needs it. */
        @JavascriptInterface
        public void bars(boolean light) {
            runOnUiThread(() -> {
                WindowInsetsController b = getWindow().getInsetsController();
                if (b != null) b.setSystemBarsAppearance(light ? 0 : WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
            });
        }

        @JavascriptInterface
        public void feel(String kind) {
            boolean fine = Build.VERSION.SDK_INT >= 34;
            runOnUiThread(() -> {
                switch (kind == null ? "" : kind) {
                    case "step": web.performHapticFeedback(fine ? HapticFeedbackConstants.SEGMENT_FREQUENT_TICK : HapticFeedbackConstants.CLOCK_TICK); break;
                    case "done": web.performHapticFeedback(HapticFeedbackConstants.CONFIRM); break;
                    case "time": for (int i = 0; i < 3; i++) web.postDelayed(() -> web.performHapticFeedback(HapticFeedbackConstants.CONFIRM), i * 240L); break;
                    default: web.performHapticFeedback(fine ? HapticFeedbackConstants.SEGMENT_TICK : HapticFeedbackConstants.CONTEXT_CLICK);
                }
            });
        }

        /** True if Android says by itself that something was copied. */
        @JavascriptInterface
        public boolean copy(String text) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText(getString(R.string.name), text)));
            return Build.VERSION.SDK_INT >= 33;
        }

        @JavascriptInterface
        public void share(String title, String text) {
            runOnUiThread(() -> go(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, title).putExtra(Intent.EXTRA_TEXT, text), null)));
        }

        @JavascriptInterface
        public void print() {
            runOnUiThread(() -> getSystemService(PrintManager.class).print(getString(R.string.name), web.createPrintDocumentAdapter(getString(R.string.name)), null));
        }
    }
}

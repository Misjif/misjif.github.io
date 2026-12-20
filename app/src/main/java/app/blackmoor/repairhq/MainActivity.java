package app.blackmoor.repairhq;

import android.Manifest;
import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.ViewTreeObserver;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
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
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Collections;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Shows the app's screens, which lie inside the APK, and gives them what only the phone can do:
 * the Back gesture, the edges of the screen, saving and opening a backup file, picking a photo, the camera,
 * calling a pro, and opening links in the browser. The internet is for sync with the other phone, and for the weather on the
 * Home screen widget (FixWidget), which shares its ticks with the page through the bridge below.
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", PAGE = "https://" + HOST + "/index.html";
    private static final int PICK = 1, SAVE = 2, CAMERA = 3;
    /** A place in the app: a tab, or a tab and one item in it ("repairs/p2"). Nothing else gets into the page from a link. */
    private static final Pattern PLACE = Pattern.compile("[a-z]{3,10}(/[a-z0-9]{1,12})?");

    private FrameLayout frame;
    private WebView web;
    private String first = "";
    private boolean loaded;
    private volatile boolean ready;
    private volatile String room = "0,0,0";   // in dp: the bar at the top, the bar at the foot, 1 with the keyboard open
    private Object back;   // OnBackInvokedCallback, from Android 13 on
    private boolean backOn, deep;   // deep: Back has something to do in the page (a sheet, the camera, a tab other than Today)
    private ValueCallback<Uri[]> picking;   // the page waits for a file
    private String saving;   // a backup waiting for a place
    private PermissionRequest asking;   // the page waits for the camera

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        String linked = placeOf(getIntent());
        first = saved != null ? saved.getString("at", "") : linked;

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
        bars(night);

        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);   // only in test builds
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setGeolocationEnabled(false);
        s.setSupportZoom(false);
        s.setSupportMultipleWindows(false);   // links that open a new tab come to shouldOverrideUrlLoading, and go to the browser
        s.setMediaPlaybackRequiresUserGesture(false);   // the camera's picture plays as soon as it is there
        s.setTextZoom(Math.round(100 * Math.min(1.2f, getResources().getConfiguration().fontScale)));
        if (Build.VERSION.SDK_INT >= 33) s.setAlgorithmicDarkeningAllowed(false);   // the app has its own dark colors
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setVerticalScrollBarEnabled(false);
        web.addJavascriptInterface(new Phone(), "RHQAndroid");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());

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
                if (!ready && SystemClock.uptimeMillis() - since < 4000) return false;
                frame.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
    }

    private void begin(String now) {
        boolean other = !now.equals(room);
        room = now;
        if (!loaded) { loaded = true; web.loadUrl(PAGE + "#" + (PLACE.matcher(first).matches() ? first : "today")); }
        else if (other) web.evaluateJavascript("window.onroom&&onroom('" + now + "')", null);
    }

    /**
     * LINKS INTO THE APP. The Home screen widget links to https://misjif.github.io/repair-hq/#repairs/p2 (a repair) or #upkeep/um1
     * (a routine). Android hands those links to this app (the site says so in .well-known/assetlinks.json), and the app opens that item.
     */
    private static String placeOf(Intent i) {
        Uri u = i == null || !Intent.ACTION_VIEW.equals(i.getAction()) ? null : i.getData();
        if (u == null || !"https".equals(u.getScheme()) || !"misjif.github.io".equals(u.getHost())) return "";
        String path = u.getPath(), at = u.getFragment();
        if (path == null || !path.startsWith("/repair-hq")) return "";
        return at != null && PLACE.matcher(at).matches() ? at : "today";
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        String at = placeOf(i);
        if (at.isEmpty()) return;
        if (!loaded) first = at;
        else if (ready) web.evaluateJavascript("window.rhqOpen&&rhqOpen('#" + at + "')", null);
        else web.loadUrl(PAGE + "#" + at);
    }

    /** Light signs in the status bar always (the app's top is dark green); the bar at the foot follows the app's theme. */
    private void bars(boolean dark) {
        WindowInsetsController b = getWindow().getInsetsController();
        if (b == null) return;
        b.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
        b.setSystemBarsAppearance(dark ? 0 : WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS, WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        String u = web.getUrl();
        int i = u == null ? -1 : u.indexOf('#');
        b.putString("at", i < 0 ? first : u.substring(i + 1));
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (ready) js("window.rhqWidgetSync&&rhqWidgetSync()");   // ticks made on the Home screen widget while the app was away
    }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { frame.removeView(web); web.destroy(); super.onDestroy(); }

    // BACK: the page's own Back closes the camera or a sheet, or goes to Today. On Today with nothing open: out of the app.
    private void backState(boolean on) {
        deep = on;
        if (Build.VERSION.SDK_INT < 33 || on == backOn) return;
        backOn = on;
        Back.set(this, on);
    }

    private void pageBack() { web.evaluateJavascript("window.rhqBack&&rhqBack()", null); }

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
    public void onBackPressed() { if (deep) pageBack(); else super.onBackPressed(); }

    /** Links leave the app: web pages to the browser, phone numbers to the dialer. */
    private void open(Uri u) {
        String s = u.getScheme();
        if ("tel".equals(s)) { go(new Intent(Intent.ACTION_DIAL, u)); return; }
        if (!"https".equals(s) && !"http".equals(s)) return;
        go(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
    }

    private boolean go(Intent i) {
        try { startActivity(i); return true; }
        catch (ActivityNotFoundException e) { Toast.makeText(this, R.string.none, Toast.LENGTH_SHORT).show(); return false; }
    }

    private void js(String code) { web.post(() -> web.evaluateJavascript(code, null)); }

    @SuppressWarnings("deprecation")
    @Override
    protected void onActivityResult(int req, int code, Intent data) {
        super.onActivityResult(req, code, data);
        if (req == PICK && picking != null) {
            picking.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(code, data));
            picking = null;
        } else if (req == SAVE) {
            String text = saving;
            saving = null;
            Uri to = code == RESULT_OK && data != null ? data.getData() : null;
            if (to == null || text == null) { js("window.rhqSaved&&rhqSaved(false)"); return; }
            new Thread(() -> {   // a backup with photos can be a few MB: written away from the screen's thread
                boolean ok = false;
                try (OutputStream o = getContentResolver().openOutputStream(to, "wt")) {
                    if (o != null) { o.write(text.getBytes(StandardCharsets.UTF_8)); ok = true; }
                } catch (IOException | SecurityException ignored) { }
                js("window.rhqSaved&&rhqSaved(" + ok + ")");
            }).start();
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] names, int[] results) {
        super.onRequestPermissionsResult(req, names, results);
        if (req != CAMERA || asking == null) return;
        boolean yes = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        if (yes) asking.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else asking.deny();
        asking = null;
    }

    private final class Client extends WebViewClient {
        /** The app's own files come out of the APK. Everything else (the sync database) goes to the internet as usual. */
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (!HOST.equals(r.getUrl().getHost())) return null;
            String p = r.getUrl().getPath();
            if (p != null && !p.contains("..")) {
                String f = p.equals("/") ? "index.html" : p.substring(1);
                try { return new WebResourceResponse(type(f), text(f) ? "UTF-8" : null, getAssets().open(f)); }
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

    private static String type(String f) {
        if (f.endsWith(".html")) return "text/html";
        if (f.endsWith(".css")) return "text/css";
        if (f.endsWith(".js")) return "text/javascript";
        if (f.endsWith(".woff2")) return "font/woff2";
        if (f.endsWith(".png")) return "image/png";
        if (f.endsWith(".json")) return "application/json";
        return "text/plain";
    }

    private static boolean text(String f) { return !(f.endsWith(".woff2") || f.endsWith(".png")); }

    private final class Chrome extends WebChromeClient {
        /** A photo for a box, or a backup to restore. */
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams how) {
            if (picking != null) picking.onReceiveValue(null);
            picking = done;
            boolean photo = Arrays.stream(how.getAcceptTypes()).anyMatch(t -> t != null && t.startsWith("image/"));
            Intent i = photo ? new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*")
                    : new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");   // backup files often have no exact type
            try { startActivityForResult(i, PICK); }
            catch (ActivityNotFoundException e) { picking = null; done.onReceiveValue(null); Toast.makeText(MainActivity.this, R.string.none, Toast.LENGTH_SHORT).show(); }
            return true;
        }

        /** The camera, for the app's own page only, and only after Android's own question. */
        @Override
        public void onPermissionRequest(PermissionRequest r) {
            runOnUiThread(() -> {
                boolean camera = Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE);
                if (!camera || !HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
                if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) { r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); return; }
                if (asking != null) asking.deny();
                asking = r;
                requestPermissions(new String[]{Manifest.permission.CAMERA}, CAMERA);
            });
        }

        @Override
        public void onPermissionRequestCanceled(PermissionRequest r) { if (asking == r) asking = null; }
    }

    /** What the page can ask of the phone. Only the app's own page is ever shown, so nobody else can call this. */
    private final class Phone {
        @JavascriptInterface public String room() { return room; }
        @JavascriptInterface public String version() { return getString(R.string.version); }
        @JavascriptInterface public void ready() { ready = true; frame.postInvalidate(); }
        @JavascriptInterface public void deep(boolean on) { runOnUiThread(() -> backState(on)); }
        @JavascriptInterface public void bars(boolean dark) { runOnUiThread(() -> MainActivity.this.bars(dark)); }

        /** The Home screen widget: the page's progress after each change, so the widget shows the same; and the widget's own ticks, for the page to take in. */
        @JavascriptInterface public void widgetState(String json) { FixWidget.fromApp(getApplicationContext(), json); }
        @JavascriptInterface public String widgetTicks() { return FixWidget.forApp(getApplicationContext()); }

        /** A backup: Android asks where to keep it (Downloads, Drive, …), then the page hears whether it worked. */
        @JavascriptInterface
        public void saveFile(String name, String text) {
            runOnUiThread(() -> {
                saving = text;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, SAVE); }
                catch (ActivityNotFoundException e) { saving = null; js("window.rhqSaved&&rhqSaved(false)"); }
            });
        }
    }
}

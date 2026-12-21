package app.blackmoor.familyevents;

import android.Manifest;
import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentUris;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.CalendarContract;
import android.provider.Settings;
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

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Shows the app's screens, which lie inside the APK, and does what only the phone can: fetch the event sites, the library's
 * calendar, the forecast and Wikipedia (those sites allow no requests from a web page), read the phone's calendar after
 * Android's own question, put an event into the calendar, share, open links and maps, the Back gesture and the screen's edges.
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", PAGE = "https://" + HOST + "/index.html";
    /** The only sites the app talks to. */
    private static final Set<String> SITES = Set.of("lexfun4kids.com", "lexpublib.libnet.info", "api.open-meteo.com", "en.wikipedia.org");
    private static final int CALENDAR = 1, MOST = 3 << 20;   // 3 MB a reply at most
    /** Test builds only: a stand-in for the sites on the test machine (http://127.0.0.1:port), from the test's start. */
    private static volatile String testBase;

    private final ExecutorService net = Executors.newFixedThreadPool(4);
    private FrameLayout frame;
    private WebView web;
    private SharedPreferences prefs;
    private String agent = "", tab = "today";
    private boolean loaded;
    private volatile boolean ready;
    private volatile String room = "0,0,0";   // in dp: the bar at the top, the bar at the foot, 1 with the keyboard open
    private Object back;   // OnBackInvokedCallback, from Android 13 on
    private boolean backOn, deep;   // deep: Back has something to do in the page (an event open, another tab or day)

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        prefs = getSharedPreferences("app", MODE_PRIVATE);
        boolean test = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (test && getIntent() != null && getIntent().hasExtra("testBase")) testBase = getIntent().getStringExtra("testBase");
        if (saved != null) tab = saved.getString("tab", "today");

        Window w = getWindow();
        w.setDecorFitsSystemWindows(false);
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        w.setNavigationBarContrastEnforced(false);

        frame = new FrameLayout(this);
        web = new WebView(this);
        frame.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(frame);
        WindowInsetsController bars = w.getInsetsController();   // only there once the window has its content
        if (bars != null) bars.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);   // light signs: the app is always dark

        if (test) WebView.setWebContentsDebuggingEnabled(true);   // only in test builds
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setSupportZoom(false);
        s.setSupportMultipleWindows(false);
        s.setTextZoom(Math.round(100 * Math.min(1.2f, getResources().getConfiguration().fontScale)));
        if (Build.VERSION.SDK_INT >= 33) s.setAlgorithmicDarkeningAllowed(false);
        agent = WebSettings.getDefaultUserAgent(this) + " LexFamilyEvents/" + getString(R.string.version);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setVerticalScrollBarEnabled(false);
        web.addJavascriptInterface(new Phone(), "FamilyAndroid");
        web.setWebViewClient(new Client());

        // edge to edge: the page draws under the bars and is told how high they are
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
        if (!loaded) { loaded = true; web.loadUrl(PAGE + "#" + (tab.matches("today|explore|saved") ? tab : "today")); }
        else if (other) js("window.FEnative&&FEnative.room('" + now + "')");
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        String u = web.getUrl();
        int i = u == null ? -1 : u.indexOf('#');
        b.putString("tab", i < 0 ? tab : u.substring(i + 1));
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (ready) js("window.FEnative&&FEnative.resume()");   // the day may have changed, or his calendar
    }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { net.shutdownNow(); frame.removeView(web); web.destroy(); super.onDestroy(); }

    // BACK: the page's own Back closes an event, goes back to Today, or back to today's date. With nothing to close: out of the app.
    private void backState(boolean on) {
        deep = on;
        if (Build.VERSION.SDK_INT < 33 || on == backOn) return;
        backOn = on;
        Back.set(this, on);
    }

    private void pageBack() { web.evaluateJavascript("window.FEnative&&FEnative.back()", null); }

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

    private boolean go(Intent i) {
        try { startActivity(i); return true; }
        catch (ActivityNotFoundException e) { Toast.makeText(this, R.string.none, Toast.LENGTH_SHORT).show(); return false; }
    }

    private void js(String code) { web.post(() -> web.evaluateJavascript(code, null)); }

    /** A reply for the page: its number, the HTTP status (0: none came) and the text. */
    private void answer(int id, int status, String body) {
        String code = "window.FEnative&&FEnative.net(" + id + "," + status + "," + JSONObject.quote(body == null ? "" : body) + ")";
        web.post(() -> web.evaluateJavascript(code, null));
    }

    private static String read(InputStream in) throws IOException {
        try (InputStream s = in; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[16384];
            for (int n; (n = s.read(b)) > 0; ) { out.write(b, 0, n); if (out.size() > MOST) throw new IOException("too long"); }
            return out.toString(StandardCharsets.UTF_8.name());
        }
    }

    /** A site's reply: https, one of the app's sites only, also after a redirect. */
    private void fetch(int id, String address) {
        int status = 0;
        String body;
        HttpURLConnection c = null;
        try {
            URL u = new URL(address);
            if (!"https".equals(u.getProtocol()) || !SITES.contains(u.getHost())) throw new IOException("not one of the app's sites");
            String base = testBase;
            URL to = base == null ? u : new URL(base + "/" + u.getHost() + u.getFile());
            c = (HttpURLConnection) to.openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(25000);
            c.setRequestProperty("User-Agent", agent);
            c.setRequestProperty("Accept-Language", "en-US,en;q=0.9");
            int code = c.getResponseCode();
            URL end = c.getURL();
            if (base == null && (!"https".equals(end.getProtocol()) || !SITES.contains(end.getHost()))) throw new IOException("sent to another site");
            InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
            body = in == null ? "" : read(in);
            status = code;
        } catch (Exception e) {
            body = e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage());
        } finally {
            if (c != null) c.disconnect();
        }
        answer(id, status, body);
    }

    private boolean calendarOk() { return checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED; }

    /** His calendar from one moment to another: busy times and their names, never sent anywhere. */
    private String instances(long from, long to) throws JSONException {
        Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon();
        ContentUris.appendId(b, from);
        ContentUris.appendId(b, to);
        String[] cols = {CalendarContract.Instances.BEGIN, CalendarContract.Instances.END, CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.TITLE,
                CalendarContract.Instances.AVAILABILITY, CalendarContract.Instances.SELF_ATTENDEE_STATUS, CalendarContract.Instances.STATUS};
        JSONArray out = new JSONArray();
        try (Cursor c = getContentResolver().query(b.build(), cols, CalendarContract.Instances.VISIBLE + "=1", null, CalendarContract.Instances.BEGIN + " ASC")) {
            while (c != null && c.moveToNext() && out.length() < 3000) {
                if (c.getInt(5) == CalendarContract.Attendees.ATTENDEE_STATUS_DECLINED || c.getInt(6) == CalendarContract.Events.STATUS_CANCELED) continue;
                JSONObject o = new JSONObject();
                o.put("begin", c.getLong(0));
                o.put("end", c.isNull(1) ? 0 : c.getLong(1));
                o.put("allDay", c.getInt(2) == 1);
                o.put("title", c.isNull(3) ? "" : c.getString(3));
                o.put("avail", c.getInt(4));
                out.put(o);
            }
        }
        return out.toString();
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] names, int[] results) {
        super.onRequestPermissionsResult(req, names, results);
        if (req != CALENDAR) return;
        boolean yes = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        js("window.FEnative&&FEnative.access(" + yes + ")");
    }

    private final class Client extends WebViewClient {
        /** The app's own files come out of the APK. Pictures (Wikipedia, the event sites) come from the internet as usual. */
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            if (!HOST.equals(r.getUrl().getHost())) return null;
            String p = r.getUrl().getPath();
            if (p != null && !p.contains("..")) {
                String f = p.equals("/") ? "index.html" : p.substring(1);
                try { return new WebResourceResponse(type(f), "UTF-8", getAssets().open(f)); }
                catch (IOException ignored) { }
            }
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not here", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (HOST.equals(r.getUrl().getHost())) return false;
            Uri u = r.getUrl();
            if ("https".equals(u.getScheme())) go(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
            return true;
        }

        /** Android took the page's memory back while the app was away: start it again. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    }

    private static String type(String f) {
        if (f.endsWith(".html")) return "text/html";
        if (f.endsWith(".css")) return "text/css";
        if (f.endsWith(".js")) return "text/javascript";
        if (f.endsWith(".svg")) return "image/svg+xml";
        return "text/plain";
    }

    /** What the page can ask of the phone. Only the app's own page is ever shown, so nobody else can call this. */
    private final class Phone {
        @JavascriptInterface public String room() { return room; }
        @JavascriptInterface public String version() { return getString(R.string.version); }
        @JavascriptInterface public void ready() { ready = true; frame.postInvalidate(); }
        @JavascriptInterface public void deep(boolean on) { runOnUiThread(() -> backState(on)); }

        @JavascriptInterface public void fetch(int id, String url) { net.execute(() -> MainActivity.this.fetch(id, url)); }

        /** granted, ask (never asked), denied (asked; may ask again) or blocked (only the app's settings can allow it now) */
        @JavascriptInterface
        public String calendarState() {
            if (calendarOk()) return "granted";
            if (!prefs.getBoolean("calAsked", false)) return "ask";
            return shouldShowRequestPermissionRationale(Manifest.permission.READ_CALENDAR) ? "denied" : "blocked";
        }

        @JavascriptInterface
        public void askCalendar() {
            runOnUiThread(() -> {
                if (calendarOk()) { js("window.FEnative&&FEnative.access(true)"); return; }
                prefs.edit().putBoolean("calAsked", true).apply();
                requestPermissions(new String[]{Manifest.permission.READ_CALENDAR}, CALENDAR);
            });
        }

        @JavascriptInterface
        public void calendar(int id, double from, double to) {
            net.execute(() -> {
                if (!calendarOk()) { answer(id, 403, "no permission"); return; }
                try { answer(id, 200, instances((long) from, (long) to)); }
                catch (Exception e) { answer(id, 500, String.valueOf(e)); }
            });
        }

        /** The calendar app's own new-event screen, filled in: he saves it there, or doesn't. */
        @JavascriptInterface
        public void addEvent(String json) {
            runOnUiThread(() -> {
                try {
                    JSONObject o = new JSONObject(json);
                    go(new Intent(Intent.ACTION_INSERT).setData(CalendarContract.Events.CONTENT_URI)
                            .putExtra(CalendarContract.Events.TITLE, o.optString("title"))
                            .putExtra(CalendarContract.Events.EVENT_LOCATION, o.optString("where"))
                            .putExtra(CalendarContract.Events.DESCRIPTION, o.optString("about"))
                            .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, o.optLong("begin"))
                            .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, o.optLong("end"))
                            .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, o.optBoolean("allDay")));
                } catch (JSONException e) { Toast.makeText(MainActivity.this, R.string.none, Toast.LENGTH_SHORT).show(); }
            });
        }

        @JavascriptInterface
        public void share(String subject, String text) {
            runOnUiThread(() -> go(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, subject).putExtra(Intent.EXTRA_TEXT, text), null)));
        }

        /** Web pages to the browser; Google Maps links to the Maps app when it is there. */
        @JavascriptInterface
        public void open(String url) {
            runOnUiThread(() -> {
                Uri u = Uri.parse(url);
                if ("https".equals(u.getScheme())) go(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
            });
        }

        @JavascriptInterface
        public void settings() {
            runOnUiThread(() -> go(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))));
        }
    }
}

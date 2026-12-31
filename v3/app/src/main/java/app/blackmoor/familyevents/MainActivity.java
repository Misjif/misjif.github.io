package app.blackmoor.familyevents;

import android.Manifest;
import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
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
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.Locale;

/**
 * Shows the app's screens, which lie inside the APK, and does what only the phone can: fetch the event sites, the library's
 * calendar, the forecast and Wikipedia (those sites allow no requests from a web page), read the phone's calendar after
 * Android's own question, put an event into the calendar, share, open links and maps, the Back gesture and the screen's edges.
 */
public class MainActivity extends Activity {
    private static final String HOST = Sites.HOST, PAGE = Sites.PAGE;
    private static final int CALENDAR = 1, CAMERA = 2, NOTIFY = 3, CALWRITE = 4, LOC = 5, LOCBG = 6, TIXCAM = 7;
    private PermissionRequest camWant;   // the page's ask for the camera (pairing), while Android asks the person
    /** On the screen now: the widget's refresh in the background waits for another time. */
    static volatile boolean visible;
    /** When a dead page last started the screen again (kept across the new screen it makes; 0: never) */
    private static long restartAt;
    /** 3.8: when the page now starting began (the time since the phone started; 0: none is starting). The widget's refresh starts no page of
     *  its own meanwhile and ends one it's running (RefreshJob.giveWay), so the two never share the renderer while the app starts */
    private static volatile long startingUp;
    static boolean starting() { long t = startingUp; return t > 0 && SystemClock.uptimeMillis() - t < 120_000; }
    // 3.8: HOW IT STARTED (Starts.java): this page's start, by the phone's clock (its record) and since the phone started (the watchdog); the
    // start picture let go whatever the page says (after 20 s); its renderer not answering; the trouble message; a renderer ended on purpose
    private volatile long madeAt, madeUp;
    private boolean letGo, ended;
    private volatile boolean stuck;
    private volatile String startTest;   // test builds: the phone test's hook, taken once by the page (startTest())
    private android.app.AlertDialog trouble;
    private final android.os.Handler watch = new android.os.Handler(android.os.Looper.getMainLooper());
    private final Runnable late = this::late, slow = this::slow;

    private FrameLayout frame;
    private WebView web;
    private SharedPreferences prefs;
    private String agent = "", tab = "today";
    private volatile String target = "";   // where a tap on the Home screen widget asked to go, for the page to take
    private boolean loaded;
    private volatile boolean ready;
    private volatile String room = "0,0,0";   // in dp: the bar at the top, the bar at the foot, 1 with the keyboard open
    private Object back;   // OnBackInvokedCallback, from Android 13 on
    private boolean backOn, deep;   // deep: Back has something to do in the page (an event open, another tab or day)

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        Starts.watch(this);   // 3.8: the app's own crashes are written down before Android shows them
        begun(saved != null ? "back" : fromOf(getIntent()));
        prefs = getSharedPreferences("app", MODE_PRIVATE);
        boolean test = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (test && getIntent() != null && getIntent().hasExtra("testBase")) { Sites.testBase = getIntent().getStringExtra("testBase"); prefs.edit().putString("testBase", Sites.testBase).apply(); }
        if (test && saved == null && getIntent() != null) startTest = getIntent().getStringExtra("startTest");   // 3.8: the phone test's hook for this start (boot.js)
        if (saved == null) target = targetOf(getIntent());
        if (saved == null) sharedTicket(getIntent());   // 2.12: a ticket shared to the app while it was closed
        if (saved == null) pageIn(getIntent());   // 3.5: a Family Events link, or "Open in Family Events" from his calendar
        GmailSync.listener = s -> js("window.FEnative&&FEnative.gmail&&FEnative.gmail(" + s + ")");   // 2.13: Gmail's sign-in and checks, heard by the page
        if (saved == null) Sites.NET.execute(() -> Sites.pruneTiles(getApplicationContext()));   // 2.3: the map's old pictures out
        if (saved != null) { tab = saved.getString("tab", "today"); photoFor = saved.getString("photoFor"); tixFor = saved.getString("tixFor"); tixCam = saved.getBoolean("tixCam"); }   // a picker open when Android let the app go: its answer still finds its plan

        Window w = getWindow();
        w.setDecorFitsSystemWindows(false);
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        w.setNavigationBarContrastEnforced(false);

        frame = new FrameLayout(this);
        web = new WebView(this);
        frame.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(frame);
        lookBars(prefs.getString("look", "dark"));   // 2.0: the look's own color and status bar signs, before the page paints

        if (test) WebView.setWebContentsDebuggingEnabled(true);   // only in test builds
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setSupportZoom(false);
        s.setSupportMultipleWindows(false);
        s.setMediaPlaybackRequiresUserGesture(false);   // the pairing camera's picture plays at once
        s.setTextZoom(Math.round(100 * Math.min(1.2f, getResources().getConfiguration().fontScale)));
        if (Build.VERSION.SDK_INT >= 33) s.setAlgorithmicDarkeningAllowed(false);
        agent = Sites.agent(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        web.setVerticalScrollBarEnabled(false);
        web.addJavascriptInterface(new Phone(), "FamilyAndroid");
        web.setWebViewClient(new Client());
        // 3.8: a page that stops answering (a step that never ends) is written down, and Start again ends its renderer
        web.setWebViewRenderProcessClient(new android.webkit.WebViewRenderProcessClient() {
            @Override public void onRenderProcessUnresponsive(WebView v, android.webkit.WebViewRenderProcess r) { if (!stuck) { stuck = true; Starts.mark(MainActivity.this, madeAt, "unresp", SystemClock.uptimeMillis() - madeUp); } }
            @Override public void onRenderProcessResponsive(WebView v, android.webkit.WebViewRenderProcess r) { stuck = false; }
        });
        // the camera, only for the app's own page (scanning the other phone's pairing code), after Android's own ask
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest r) {
                runOnUiThread(() -> {
                    boolean video = java.util.Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE);
                    if (!video || r.getOrigin() == null || !Sites.HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
                    if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    else { if (camWant != null) camWant.deny(); camWant = r; requestPermissions(new String[]{Manifest.permission.CAMERA}, CAMERA); }
                });
            }
        });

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

        // the start picture stays until the first screen is there (4 s at most; 3.8: and never past the watchdog's 20 s)
        long since = SystemClock.uptimeMillis();
        frame.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override
            public boolean onPreDraw() {
                if (!ready && !letGo && SystemClock.uptimeMillis() - since < 4000) return false;
                frame.getViewTreeObserver().removeOnPreDrawListener(this);
                return true;
            }
        });
    }

    // 3.8: HOW IT STARTED. A page starts (the screen made, or Start again): written down (Starts), the widget's refresh gives way, and the
    // watchdog is set. Not ready after 20 s: written down, and the start picture goes, so the page shows as it is. Still not at 40 s: a
    // message over it, Wait or Start again. His data is never touched
    private void begun(String from) {
        madeAt = System.currentTimeMillis(); madeUp = SystemClock.uptimeMillis(); startingUp = madeUp;
        Starts.screen(this, madeAt, from);
        RefreshJob.giveWay();
        watch.removeCallbacks(late); watch.removeCallbacks(slow);
        watch.postDelayed(late, 20_000); watch.postDelayed(slow, 40_000);
    }
    private static String fromOf(Intent i) {
        String a = i == null ? null : i.getAction(), host = i == null || i.getData() == null ? "" : String.valueOf(i.getData().getHost());
        if (Intent.ACTION_MAIN.equals(a)) return "icon";
        if (EventsWidget.OPEN.equals(a)) return "nudge".equals(host) ? "notification" : "countdown".equals(host) ? "countdown" : "widget";
        if ("app.blackmoor.familyevents.SHORTCUT".equals(a)) return "shortcut";
        if (Intent.ACTION_SEND.equals(a)) return "share";
        if (Intent.ACTION_VIEW.equals(a)) return "link";
        if (CalendarContract.ACTION_HANDLE_CUSTOM_EVENT.equals(a)) return "calendar";
        return "other";
    }
    private void late() {
        if (ready || isFinishing()) return;
        letGo = true; frame.invalidate();
        Starts.mark(this, madeAt, "late", SystemClock.uptimeMillis() - madeUp);
    }
    private void slow() {
        if (ready || isFinishing() || isDestroyed()) return;
        Starts.mark(this, madeAt, "box", SystemClock.uptimeMillis() - madeUp);
        if (trouble != null && trouble.isShowing()) return;
        trouble = new android.app.AlertDialog.Builder(this).setMessage(R.string.start_trouble)
                .setNegativeButton(R.string.start_wait, (d, w) -> watch.postDelayed(slow, 40_000))   // asked again in 40 s, if it's still not ready
                .setPositiveButton(R.string.start_again, (d, w) -> startAgain())
                .setOnCancelListener(d -> watch.postDelayed(slow, 40_000))
                .show();
    }
    /** Start again: the page loads again. One whose renderer stopped answering has it ended first, and the screen is made again */
    private void startAgain() {
        trouble = null;
        // a page that never said it's ready may be busy for good (a step that never ends): Android flags it as not answering only after a
        // touch goes unanswered, so loading it again would wait behind it for ever. Its renderer is ended, and the screen made again
        android.webkit.WebViewRenderProcess r = stuck || !ready ? web.getWebViewRenderProcess() : null;
        if (r != null && r.terminate()) { ended = true; return; }   // onRenderProcessGone makes the screen again
        begun("again");
        web.loadUrl(PAGE + "#today");
    }

    private void begin(String now) {
        boolean other = !now.equals(room);
        room = now;
        if (!loaded) { loaded = true; web.loadUrl(PAGE + "#" + (tab.matches("today|explore|plan|plans|ideas|saved") ? tab : "today")); }
        else if (other) js("window.FEnative&&FEnative.room('" + now + "')");
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        String u = web.getUrl();
        int i = u == null ? -1 : u.indexOf('#');
        b.putString("tab", i < 0 ? tab : u.substring(i + 1));
        b.putString("photoFor", photoFor); b.putString("tixFor", tixFor); b.putBoolean("tixCam", tixCam);   // a picker open now: Android may close the app behind it
    }

    @Override
    protected void onResume() {
        super.onResume();
        visible = true;
        web.onResume(); watchCalendar(); if (!tixCam) Sites.NET.execute(() -> Files.tidy(getApplicationContext(), 600_000L));   // 3.16: a ticket on its way to Google Wallet doesn't stay behind in the open
        if (ready) js("window.FEnative&&FEnative.resume()");   // the day may have changed, or his calendar
        // 2.12.3: the widget's email on and allowed but Android not running its listener (after an update, or the app stopped): ask again
        if (MailListener.on(this) && MailListener.allowed(this) && !MailListener.listening()) web.postDelayed(() -> { if (!MailListener.listening()) MailListener.relisten(this, false); }, 3000);
        GmailSync.freshen(this);   // 2.13: signed in to Gmail, a check when the app opens (if the last was over two minutes ago)
        // 3.2: with the swipe shutter the widget can't tell when he looked, so opening the app counts: its "new mail" light goes out
        Context a = getApplicationContext();
        Sites.NET.execute(() -> {
            try {
                EventsWidget.Mail m = EventsWidget.mailOf(a);
                if (m != null && m.swipe() && m.fresh > 0) { MailListener.prefs(a).edit().putLong("seenAt", System.currentTimeMillis()).apply(); EventsWidget.updateAll(a); }
            } catch (RuntimeException e) { android.util.Log.w("FEMail", "seen: " + e); }
        });
    }
    @Override protected void onPause() { visible = false; web.onPause(); super.onPause(); }
    /** 3.16: his calendar changed (in Google's app, on another phone, or by a sync) while this one is open: the page hears it at once, where it
     *  looked again only every five minutes, or when he came back to it. A sync makes many small changes, so it's told once they pause */
    private final Runnable calTold = () -> { if (ready && visible) js("window.FEnative&&FEnative.calChanged&&FEnative.calChanged()"); };
    private final android.database.ContentObserver calWatch = new android.database.ContentObserver(new android.os.Handler(android.os.Looper.getMainLooper())) {
        private long first = 0;
        @Override public void onChange(boolean self) { long t = SystemClock.uptimeMillis(); if (t - first > 3000) first = t; watch.removeCallbacks(calTold); watch.postDelayed(calTold, t - first > 2000 ? 0 : 500); }
    };
    private boolean calWatching = false;
    private void watchCalendar() {
        if (calWatching || !Sites.calendarOk(this)) return;
        try { getContentResolver().registerContentObserver(CalendarContract.CONTENT_URI, true, calWatch); calWatching = true; } catch (RuntimeException e) { android.util.Log.w("FECal", "not watched: " + e); }
    }

    @Override protected void onDestroy() {
        if (calWatching) { getContentResolver().unregisterContentObserver(calWatch); calWatching = false; }
        watch.removeCallbacksAndMessages(null); if (trouble != null) { trouble.dismiss(); trouble = null; } if (startingUp == madeUp) startingUp = 0;   // 3.8
        GmailSync.listener = null; frame.removeView(web); web.destroy(); super.onDestroy();
    }

    /** A tap on the Home screen widget: one event, a place, or a day (with a section to open). Nothing else comes in this way. */
    private static String targetOf(Intent i) {
        if (i != null && (Intent.ACTION_SEND.equals(i.getAction()) || Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) && i.getType() != null && !i.getType().startsWith("text/")) return "";   // 2.12: a ticket (taken in onCreate and onNewIntent)
        if (i != null && Intent.ACTION_SEND.equals(i.getAction())) return linkOf(i);   // 2.3: a link shared to the app
        if (i != null && "app.blackmoor.familyevents.SHORTCUT".equals(i.getAction())) {   // 2.4: long-press the app icon
            String page = i.getStringExtra("page");
            try { return page != null && page.matches("pick|outing|checkin|link") ? new JSONObject().put("page", page).toString() : ""; } catch (JSONException e) { return ""; }
        }
        if (i == null || !EventsWidget.OPEN.equals(i.getAction())) return "";
        try {
            JSONObject o = new JSONObject();
            String open = i.getStringExtra("open"), fold = i.getStringExtra("fold"), idea = i.getStringExtra("idea");
            long day = i.getLongExtra("day", -1);
            if (open != null && open.matches("[KLGHU]:[\\w:.-]{1,200}")) o.put("open", open);   // 2.4: the light shows (G) and his links (U) too; 2.6: his sources (H)
            if (day > 0 && day < 100000) o.put("day", day);
            if (fold != null && fold.matches("clash|trips|risk|out|big")) o.put("fold", fold);
            if (idea != null && idea.matches("[a-z0-9-]{1,40}")) o.put("idea", idea);   // a place, from the week's picks
            String plan = i.getStringExtra("plan");   // 3.0: one of his plans, from the widget
            if (plan != null && plan.matches("[\\w|: .'’&-]{1,200}")) o.put("plan", plan);
            String page = i.getStringExtra("page");
            if (page != null && page.matches("checkin|weekend|outing|rate|offdays|pick|search|map|mail|week|kid|nodrive|wtaps")) o.put("page", page); if (i.getIntExtra("wid", 0) > 0) o.put("wid", i.getIntExtra("wid", 0));   // 3.2: the nap's page, nowhere to drive to, one widget's settings   // 2.12: mail, the widget's email settings   // a nudge; 2.4: the small widgets
            return o.length() > 0 ? o.toString() : "";
        } catch (JSONException e) { return ""; }
    }

    /** 2.3: the first web address in what was shared (a page's link, often with its title before it), for "Add from a link" */
    private static String linkOf(Intent i) {
        CharSequence t = i.getCharSequenceExtra(Intent.EXTRA_TEXT);
        String text = t == null ? "" : t.toString();
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("https://[^\\s<>\"]{4,2000}").matcher(text);
        if (!m.find()) return "";
        // 2.4: the title the sharing app sends along (Chrome's subject, or the words beside the link), for pages that hide theirs
        CharSequence sub = i.getCharSequenceExtra(Intent.EXTRA_SUBJECT);
        if (sub == null) sub = i.getCharSequenceExtra(Intent.EXTRA_TITLE);
        String hint = (sub != null ? sub.toString() : text.replace(m.group(), " ")).replaceAll("\\s+", " ").trim();
        if (hint.length() > 160) hint = hint.substring(0, 160);
        try {
            JSONObject o = new JSONObject().put("link", m.group().replaceAll("[).,;!?]+$", ""));
            if (hint.length() >= 3) o.put("hint", hint);
            return o.toString();
        } catch (JSONException e) { return ""; }
    }

    /** 2.12: tickets shared to the app (a screenshot, a photo, a PDF; 3.16: several at once): kept sealed first, so nothing that happens next
     *  can lose one, then the page asks which plan they're for */
    private void sharedTicket(Intent i) {
        boolean many = i != null && Intent.ACTION_SEND_MULTIPLE.equals(i.getAction());
        if (i == null || !(many || Intent.ACTION_SEND.equals(i.getAction())) || i.getType() == null || i.getType().startsWith("text/")) return;
        java.util.List<Uri> L = new java.util.ArrayList<>();
        if (many) { java.util.ArrayList<Uri> a = Build.VERSION.SDK_INT >= 33 ? i.getParcelableArrayListExtra(Intent.EXTRA_STREAM, Uri.class) : i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (a != null) L.addAll(a); }
        else L.add(Build.VERSION.SDK_INT >= 33 ? i.getParcelableExtra(Intent.EXTRA_STREAM, Uri.class) : (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM));
        keepTickets(L, "tixShared", null);
    }

    /** 3.16: each file kept in turn, off the screen's thread; the page hears how many are coming, then each one as it's kept (or why it wasn't) */
    private void keepTickets(java.util.List<Uri> L, String fn, String plan) {
        java.util.List<Uri> ok = new java.util.ArrayList<>(); for (Uri u : L) if (content(u) != null && ok.size() < 20) ok.add(u);
        String to = plan == null ? "" : JSONObject.quote(plan) + ", ";
        if (ok.isEmpty()) { whenReady("window.FEnative&&FEnative." + fn + "(" + to + "{\"err\":\"read\"}, 0, 1)"); return; }
        int n = ok.size();
        whenReady("window.FEnative&&FEnative.tixBusy&&FEnative.tixBusy(" + n + ", " + (plan == null) + ")");
        TICKETS.execute(() -> { for (int k = 0; k < n; k++) { Uri u = ok.get(k); String type = null; try { type = getContentResolver().getType(u); } catch (RuntimeException ignored) { } String got = Tix.keep(getApplicationContext(), u, type); if (Files.AUTH.equals(u.getAuthority())) Files.tidy(getApplicationContext(), 0); whenReady("window.FEnative&&FEnative." + fn + "(" + to + got + ", " + k + ", " + n + ")"); } });
    }
    private static final java.util.concurrent.ExecutorService TICKETS = java.util.concurrent.Executors.newSingleThreadExecutor();

    /** 3.5: what only the page can answer, once it's ready: a Family Events link opened on this phone (…/family-events/e/…, the event after
     *  the #: one of the app's own opens its page, anything else is ready to add; sendIn in send.js), and "Open in Family Events" in his
     *  calendar app (the plan its entry was made for, from the address the entry carries; calIn in after.js says so if it's gone) */
    private void pageIn(Intent i) {
        if (i == null) return;
        Uri u = i.getData();
        if (Intent.ACTION_VIEW.equals(i.getAction()) && ownLink(u)) {
            String s = u.toString();
            whenReady("typeof sendIn==='function'&&sendIn(" + JSONObject.quote(s.length() <= 8200 ? s : "") + ")");
            return;
        }
        if (!CalendarContract.ACTION_HANDLE_CUSTOM_EVENT.equals(i.getAction())) return;
        String plan = CalWrite.planIn(i.getStringExtra(CalendarContract.EXTRA_CUSTOM_APP_URI));
        if (plan.isEmpty() && u != null) { try { plan = CalWrite.planOf(getApplicationContext(), android.content.ContentUris.parseId(u)); } catch (RuntimeException e) { plan = ""; } }   // a calendar that sends only the entry
        if (!plan.isEmpty()) whenReady("typeof calIn==='function'&&calIn(" + JSONObject.quote(plan) + ")");
    }

    /** 3.5: the app's own links, which it answers (the intent filter with autoVerify; the site's assetlinks.json names this app):
     *  https://misjif.github.io/family-events/e/ and each painting's copy of that page under it (e/party/) */
    static boolean ownLink(Uri u) {
        if (u == null || !"https".equals(u.getScheme()) || !"misjif.github.io".equalsIgnoreCase(u.getHost()) || u.getPort() != -1) return false;
        String p = u.getPath();
        return p != null && p.matches("/family-events/e/([a-z]{2,20}/)?(index\\.html)?");
    }

    /** A web page, in the browser. 3.5: the app answers its own e/ links, so one opened from inside the app goes to the browser by name (or
     *  to a choice without this app), else Android would hand it straight back to the app */
    @SuppressWarnings("deprecation")
    private Intent browse(Uri u) {
        Intent i = new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE);
        if (!ownLink(u)) return i;
        android.content.pm.ResolveInfo r = getPackageManager().resolveActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://example.com/")).addCategory(Intent.CATEGORY_BROWSABLE), PackageManager.MATCH_DEFAULT_ONLY);
        String pkg = r == null || r.activityInfo == null ? null : r.activityInfo.packageName;
        if (pkg != null && !"android".equals(pkg) && !getPackageName().equals(pkg)) return i.setPackage(pkg);
        return Intent.createChooser(i, null).putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, new android.content.ComponentName[]{new android.content.ComponentName(this, MainActivity.class)});
    }

    /** Only what another app hands over through Android (content://): never a file:// path, which could point at the app's own private files */
    private static Uri content(Uri u) { return u != null && android.content.ContentResolver.SCHEME_CONTENT.equals(u.getScheme()) ? u : null; }

    /** Calls for the page from before it was ready (a ticket shared as the app starts, a picker's answer after Android closed the app):
     *  kept in order, and all run once the page says it's ready; after that, at once */
    private final java.util.List<String> pendingJs = new java.util.ArrayList<>();
    private void whenReady(String call) { synchronized (pendingJs) { if (ready) js(call); else pendingJs.add(call); } }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        sharedTicket(i);
        pageIn(i);   // 3.5
        String to = targetOf(i);
        if (to.isEmpty()) return;
        if (ready) js("window.FEnative&&FEnative.go(" + to + ")"); else target = to;
    }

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

    // 2.5: Our year: a photo picked for an outing (Photos.java). The page hears back with FEnative.photo(key, id or null)
    private static final int PHOTO = 41, TIX = 42;
    private String photoFor = null, tixFor = null;
    private boolean tixCam = false;   // 3.16: the answer that's waited for is the camera's
    private void tixCamera() {   // 3.16: a picture of a paper ticket, taken now, in the phone's own camera
        String plan = tixFor;
        try { Uri u = Files.camera(this); tixCam = true; startActivityForResult(new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE).putExtra(android.provider.MediaStore.EXTRA_OUTPUT, u).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION), TIX); }
        catch (java.io.IOException | RuntimeException e) { tixCam = false; tixFor = null; js("FEnative.tix(" + JSONObject.quote(String.valueOf(plan)) + ", {\"err\":\"camera\"}, 0, 1)"); }
    }
    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == GmailSync.SIGNIN) { GmailSync.onResult(this, data); return; }   // 2.13: Google's sign-in sheet closed
        // the answers wait for the page: after Android closed the app behind the picker, it's only starting again now
        if (req == TIX && tixFor != null) {   // 2.12: a ticket picked for a plan: kept sealed; the page hears back with FEnative.tix(plan, it or null)
            String plan = tixFor; boolean cam = tixCam; tixFor = null; tixCam = false;
            if (cam && res == RESULT_OK) { keepTickets(java.util.Collections.singletonList(new Uri.Builder().scheme("content").authority(Files.AUTH).appendPath(Files.CAM).build()), "tix", plan); return; }
            if (res != RESULT_OK || data == null) { whenReady("FEnative.tix(" + JSONObject.quote(plan) + ", null, 0, 0)"); return; }   // he picked nothing: that's no mistake, so nothing's said
            java.util.List<Uri> L = new java.util.ArrayList<>(); android.content.ClipData cd = data.getClipData();
            if (cd != null) for (int k = 0; k < cd.getItemCount(); k++) L.add(cd.getItemAt(k).getUri());
            if (L.isEmpty()) L.add(data.getData());
            keepTickets(L, "tix", plan);
            return;
        }
        if (req != PHOTO || photoFor == null) return;
        String key = photoFor; photoFor = null;
        Uri u = content(res == RESULT_OK && data != null ? data.getData() : null);
        if (u == null) { whenReady("FEnative.photo(" + JSONObject.quote(key) + ", null)"); return; }
        Sites.NET.execute(() -> { String id = Photos.keep(getApplicationContext(), u); whenReady("FEnative.photo(" + JSONObject.quote(key) + ", " + (id == null ? "null" : JSONObject.quote(id)) + ")"); });
    }

    private boolean calendarOk() { return Sites.calendarOk(this); }

    @Override
    public void onRequestPermissionsResult(int req, String[] names, int[] results) {
        super.onRequestPermissionsResult(req, names, results);
        if (req == LOC || req == LOCBG) { js("window.FEnative&&FEnative.loc&&FEnative.loc()"); return; }   // 1.17
        if (req == CALWRITE) { js("window.FEnative&&FEnative.calWrite&&FEnative.calWrite()"); return; }   // 1.16
        if (req == TIXCAM) {   // 3.16
            if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) tixCamera();
            else { String plan = tixFor; tixFor = null; js("FEnative.tix(" + JSONObject.quote(String.valueOf(plan)) + ", {\"err\":\"camera\"}, 0, 1)"); }
            return;
        }
        if (req == NOTIFY) { js("window.FEnative&&FEnative.notify&&FEnative.notify()"); return; }   // the nudges' question, answered
        if (req == CAMERA) {
            PermissionRequest w = camWant; camWant = null;
            if (w != null) { if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) w.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else w.deny(); }
            return;
        }
        if (req != CALENDAR) return;
        boolean yes = results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED;
        js("window.FEnative&&FEnative.access(" + yes + ")");
    }

    /** 2.0: Dark has light signs on the status and navigation bars; Light and Phone colors have dark ones. The window's color is the look's
     *  paper, so a start never flashes the wrong color before the page paints. */
    private void lookBars(String look) {
        boolean dark = "dark".equals(look);
        frame.setBackgroundColor(dark ? 0xFF04111C : 0xFFF2F7FB);   // 3.0: the new pages' own
        WindowInsetsController bars = getWindow().getInsetsController();   // only there once the window has its content
        int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        if (bars != null) bars.setSystemBarsAppearance(dark ? 0 : light, light);
    }

    private final class Client extends WebViewClient {
        /** The app's own files come out of the APK. Pictures (Wikipedia, the event sites) come from the internet as usual. */
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return Sites.asset(MainActivity.this, r); }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (HOST.equals(r.getUrl().getHost())) return false;
            Uri u = r.getUrl();
            if ("https".equals(u.getScheme())) go(browse(u));   // 3.5: its own e/ links too, in the browser
            return true;
        }

        /** Android took the page's memory back while the app was away (or the page crashed): start it again, once a minute at most. A page
         *  that crashes as it opens would otherwise start again for ever: the second time within the minute, the app closes instead. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            long now = SystemClock.elapsedRealtime();
            Starts.gone(MainActivity.this, madeAt, SystemClock.uptimeMillis() - madeUp, d.didCrash(), d.rendererPriorityAtExit());   // 3.8: and the phone's memory then
            if (ended) { recreate(); return true; }   // 3.8: Start again ended it: that isn't a crash
            if (restartAt > 0 && now - restartAt < 60_000) { Starts.mark(MainActivity.this, madeAt, "closed", 1); finish(); return true; }
            restartAt = now;
            recreate();
            return true;
        }
    }

    /** What the page can ask of the phone. Only the app's own page is ever shown, so nobody else can call this. */
    private final class Phone {
        @JavascriptInterface public String room() { return room; }
        @JavascriptInterface public String version() { return getString(R.string.version); }
        // 2.4: the child's details, sealed on this phone and never backed up (Vault.java). Only the page asks; nothing sends them anywhere
        @JavascriptInterface public String vaultGet() { return Vault.read(getApplicationContext()); }
        @JavascriptInterface public boolean vaultSet(String json) { return Vault.write(getApplicationContext(), json); }
        @JavascriptInterface public void vaultForget() { Vault.forget(getApplicationContext()); }
        // 2.4: Settings, What the app knows, Clear everything: the sealed details and their key, then all the app's data (it closes, like Android's Clear storage)
        @JavascriptInterface public void forgetAll() {
            Runnable wipe = () -> { Vault.forget(getApplicationContext()); Sealed.forget(getApplicationContext()); ((android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE)).clearApplicationUserData(); };
            if (!GmailSync.giveBack(getApplicationContext(), wipe)) wipe.run();   // 3.0.1: signed in to Gmail, that access is taken back at Google first
        }
        // 2.4: what each spot on the widget opens (Taps.java): the apps to pick from, the picks, and a new pick
        @JavascriptInterface public String apps(String spot) { return Taps.apps(getApplicationContext(), spot); }
        @JavascriptInterface public String widgetTaps() { return Taps.all(getApplicationContext()); }
        @JavascriptInterface public boolean widgetTap(String spot, String pick) { return Taps.set(getApplicationContext(), spot, pick); }
        @JavascriptInterface public void pickPhoto(String key) {   // 2.5: Our year: one photo from his phone's own picker (no permission needed)
            if (key == null || key.length() > 300) return;
            runOnUiThread(() -> {
                photoFor = key;
                Intent i = android.os.Build.VERSION.SDK_INT >= 33 ? new Intent(android.provider.MediaStore.ACTION_PICK_IMAGES) : new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);
                try { startActivityForResult(i, PHOTO); } catch (android.content.ActivityNotFoundException e) { photoFor = null; js("FEnative.photo(" + JSONObject.quote(key) + ", null)"); }
            });
        }
        @JavascriptInterface public boolean dropPhoto(String id) { return Photos.drop(getApplicationContext(), id); }
        // 2.12: TICKETS AND RESERVATIONS, sealed on the phone (Sealed, Tix): their list, and their pictures
        @JavascriptInterface public String sealRead(String name) { return "tix".equals(name) ? Sealed.read(getApplicationContext(), name) : ""; }
        @JavascriptInterface public boolean sealWrite(String name, String text) { return "tix".equals(name) && Sealed.write(getApplicationContext(), name, text); }
        @JavascriptInterface public void tixPick(String kind, String plan) {   // a screenshot or photo (the phone's own picker, no permission needed), or a file (a PDF)
            if (plan == null || plan.length() > 300) return;
            runOnUiThread(() -> {
                tixFor = plan; tixCam = false;
                if ("cam".equals(kind)) { if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) tixCamera(); else requestPermissions(new String[]{Manifest.permission.CAMERA}, TIXCAM); return; }
                Intent i = "file".equals(kind) ? new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/pdf", "image/*"}).putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                        : Build.VERSION.SDK_INT >= 33 ? new Intent(android.provider.MediaStore.ACTION_PICK_IMAGES).putExtra(android.provider.MediaStore.EXTRA_PICK_IMAGES_MAX, Math.min(20, android.provider.MediaStore.getPickImagesMaxLimit())) : new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);   // 3.16: everyone's at once
                try { startActivityForResult(i, TIX); } catch (ActivityNotFoundException e) { tixFor = null; js("FEnative.tix(" + JSONObject.quote(plan) + ", {\"err\":\"picker\"}, 0, 1)"); }
            });
        }
        @JavascriptInterface public String tixFiles() { return Tix.all(getApplicationContext()); }   // 3.16: every ticket's pictures there are, to find one no plan has
        @JavascriptInterface public String sealState(String name) { return "tix".equals(name) ? Sealed.state(getApplicationContext(), name) : ""; }
        @JavascriptInterface public boolean sealAside(String name) { return "tix".equals(name) && Sealed.aside(getApplicationContext(), name); }
        /** 3.16: what's still locked the slow way, locked again the new way, once the page is up and has read its list; how many, when done */
        @JavascriptInterface public void sealUpgrade() { Thread t = new Thread(() -> { int n = Sealed.upgrade(getApplicationContext()); js("window.FEnative&&FEnative.tixUp&&FEnative.tixUp(" + n + ")"); }, "tickets-lock"); t.setPriority(Thread.MIN_PRIORITY); t.start(); }
        /** Test builds only: a list, or a ticket's picture, locked the way 3.15 did it */
        @JavascriptInterface public boolean sealOldTest(String name) {
            if (!testBuild()) return false; android.content.Context c = getApplicationContext(); java.io.File f = name.matches("[0-9a-f]{16}-\\d") ? Tix.file(c, name.substring(0, 16), name.charAt(17) - '0') : new java.io.File(Sealed.dir(c), name + ".sealed");
            byte[] b = f == null ? null : Sealed.open(c, f); return b != null && Sealed.sealOld(c, f, b);
        }
        @JavascriptInterface public boolean tixDrop(String id) { return Tix.drop(getApplicationContext(), id); }
        /** Full brightness and the screen kept on while a ticket shows (scanners read a bright screen better), and back after */
        @JavascriptInterface public void bright(boolean on) {
            runOnUiThread(() -> {
                Window w = getWindow(); android.view.WindowManager.LayoutParams lp = w.getAttributes();
                lp.screenBrightness = on ? 1f : android.view.WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE; w.setAttributes(lp);
                if (on) w.addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else w.clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
        @JavascriptInterface public boolean isBright() { return getWindow().getAttributes().screenBrightness == 1f; }
        /** 3.16: whether Google Wallet is here and takes a picture (Google has let it since the summer of 2025, phone by phone) */
        private static final String WALLET = "com.google.android.apps.walletnfcrel";
        @JavascriptInterface public boolean walletCan() { try { return getPackageManager().resolveActivity(new Intent(Intent.ACTION_SEND).setType("image/png").setPackage(WALLET), 0) != null; } catch (RuntimeException e) { return false; } }
        /** A saved ticket's picture, handed to Google Wallet on his tap: Wallet makes a pass of it, and asks him before it keeps it */
        @JavascriptInterface public boolean tixWallet(String id, int page) {
            byte[] b = Tix.page(getApplicationContext(), id, page); if (b == null) return false; String type = Tix.typeOf(b); if (!type.startsWith("image/")) return false;
            try {
                Uri u = Files.ticket(getApplicationContext(), b, type.endsWith("png") ? ".png" : type.endsWith("webp") ? ".webp" : ".jpg");
                Intent i = new Intent(Intent.ACTION_SEND).setType(type).setPackage(WALLET).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(android.content.ClipData.newRawUri("Ticket", u));
                runOnUiThread(() -> go(i)); return true;
            } catch (java.io.IOException | RuntimeException e) { return false; }
        }
        /** A ticket that lives in its own app (Ticketmaster, a wallet): that app, opened */
        @JavascriptInterface public boolean openApp(String pkg) {
            if (pkg == null || !pkg.matches("[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)+")) return false;
            Intent i = getPackageManager().getLaunchIntentForPackage(pkg);
            if (i == null) return false;
            runOnUiThread(() -> go(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)));
            return true;
        }
        /** 2.12: directions in his app (Settings, Your apps): {q, ll: [lat, lon] or null, label}. False with no pick (the page opens Google Maps) */
        @JavascriptInterface public boolean nav(String json) {
            try {
                JSONObject o = new JSONObject(json); org.json.JSONArray ll = o.optJSONArray("ll");
                boolean pt = ll != null && ll.length() == 2;
                Intent i = Nav.intent(getApplicationContext(), o.optString("q"), pt ? ll.optDouble(0) : 0, pt ? ll.optDouble(1) : 0, pt, o.optString("label"));
                if (i == null) return false;
                runOnUiThread(() -> go(i));
                return true;
            } catch (JSONException e) { return false; }
        }
        // 2.12: THE WIDGET'S EMAIL (MailListener): its settings and state; what's kept stays sealed in Java, only a count comes here
        @JavascriptInterface public String mailState() {
            try {
                android.content.SharedPreferences mp = MailListener.prefs(MainActivity.this);
                JSONObject st = MailListener.state(MainActivity.this);
                org.json.JSONArray items = st.optJSONArray("items");
                return new JSONObject().put("on", mp.getBoolean("on", false)).put("access", MailListener.allowed(MainActivity.this)).put("app", MailListener.app(MainActivity.this))
                        .put("appName", String.valueOf(Taps.label(MainActivity.this, "mail") == null ? "Gmail" : Taps.label(MainActivity.this, "mail")))
                        .put("acct", mp.getString("acct", "")).put("n", mp.getInt("n", 3)).put("how", mp.getString("how", "tap")).put("auto", mp.getInt("auto", 1)).put("who", mp.getBoolean("who", false))
                        .put("accts", st.optJSONArray("accts") == null ? new org.json.JSONArray() : st.optJSONArray("accts")).put("count", items == null ? 0 : items.length())
                        .put("listening", MailListener.listening()).put("gmail", GmailSync.state(MainActivity.this)).toString();   // 2.13
            } catch (JSONException e) { return "{}"; }
        }
        @JavascriptInterface public void mailSet(String json) {
            try {
                JSONObject o = new JSONObject(json);
                android.content.SharedPreferences mp = MailListener.prefs(MainActivity.this);
                android.content.SharedPreferences.Editor e = mp.edit();
                if (o.has("on")) { boolean on = o.optBoolean("on"); e.putBoolean("on", on); if (!on) MailListener.forget(MainActivity.this); }
                boolean again = false;
                if (o.has("acct")) { String a = o.optString("acct"); if (a.length() <= 80 && !a.equals(mp.getString("acct", ""))) { e.putString("acct", a); again = true; } }
                if (o.has("n")) e.putInt("n", Math.max(1, Math.min(3, o.optInt("n", 3))));
                if (o.has("how") && o.optString("how").matches("tap|corner|swipe")) e.putString("how", o.optString("how"));
                if (o.has("auto") && o.optInt("auto", -1) >= 0 && o.optInt("auto") <= 60) e.putInt("auto", o.optInt("auto"));
                if (o.has("who")) e.putBoolean("who", o.optBoolean("who"));   // 3.2: just who they're from
                e.putLong("openAt", 0).apply();
                if (again) MailListener.restart(MainActivity.this);   // another account: only its emails, from the alerts showing now
                else if (o.optBoolean("on", false) && MailListener.allowed(MainActivity.this)) { MailListener.reseed(); android.service.notification.NotificationListenerService.requestRebind(new android.content.ComponentName(MainActivity.this, MailListener.class)); }
                EventsWidget.updateAll(MainActivity.this);
            } catch (JSONException ignored) { }
        }
        /** Android's Notification access page for this app (Android may first ask him to "Allow restricted settings" in App info) */
        @JavascriptInterface public void mailAccess() {
            runOnUiThread(() -> {
                Intent i = new Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS).putExtra(android.provider.Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, new android.content.ComponentName(MainActivity.this, MailListener.class).flattenToString());
                try { startActivity(i); } catch (ActivityNotFoundException e) { go(new Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)); }
            });
        }
        @JavascriptInterface public void appInfo() { runOnUiThread(() -> go(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())))); }
        /** 2.12.3: THE EMAIL CHECK (MailListener.check): what Android and his email app are doing, and a test alert end to end */
        @JavascriptInterface public String mailCheck() {
            JSONObject o = MailListener.check(MainActivity.this);
            try { CharSequence n = Taps.label(MainActivity.this, "mail"); o.put("appName", n == null ? "Gmail" : n.toString()); } catch (JSONException ignored) { }
            return o.toString();
        }
        // 2.13: THE WIDGET'S EMAIL FROM GMAIL ITSELF (GmailSync): sign in on Google's own sheet, check now, Primary or the whole inbox,
        // sign out. The page hears each change through FEnative.gmail(state); never an email or a token
        @JavascriptInterface public String gmailState() { return GmailSync.state(MainActivity.this).toString(); }
        @JavascriptInterface public void gmailSignIn() { runOnUiThread(() -> GmailSync.signIn(MainActivity.this)); }
        @JavascriptInterface public void gmailSync() { Context a = getApplicationContext(); new Thread(() -> GmailSync.sync(a), "gmail-now").start(); }
        @JavascriptInterface public void gmailWhich(String w) { GmailSync.which(MainActivity.this, w); }
        @JavascriptInterface public void gmailSignOut() { GmailSync.signOut(MainActivity.this); }
        /** The phone test only (test builds): Gmail's replies made up, through the same steps; a release build says so and does nothing */
        @JavascriptInterface public String gmailFake(String json) { return (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) == 0 ? "{\"ran\":\"release\"}" : GmailSync.fake(MainActivity.this, json); }
        @JavascriptInterface public String mailTest() { return MailListener.test(MainActivity.this); }
        @JavascriptInterface public void mailTestClear() { MailListener.testClear(MainActivity.this); }
        @JavascriptInterface public void mailRelisten() { MailListener.relisten(MainActivity.this, true); }
        @JavascriptInterface public void mailUnbind() { if (testBuild()) MailListener.unbind(); }   // the phone test only (test builds): Android stopping it
        /** 2.12.3: Android's notification page for his email app (whether it may alert at all, and how) */
        @JavascriptInterface public void mailAppAlerts() {
            runOnUiThread(() -> { try { startActivity(new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, MailListener.app(MainActivity.this))); } catch (ActivityNotFoundException e) { go(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + MailListener.app(MainActivity.this)))); } });
        }
        @JavascriptInterface public void showKeys() {   // 2.4: the search bar widget opens Find with the keyboard up
            runOnUiThread(() -> { web.requestFocus(); android.view.inputmethod.InputMethodManager im = (android.view.inputmethod.InputMethodManager) getSystemService(INPUT_METHOD_SERVICE); if (im != null) im.showSoftInput(web, 0); });
        }
        @JavascriptInterface public String paste() {   // 2.4: Add from a link reads a copied link (Android lets only the app in front read it)
            android.content.ClipboardManager cb = (android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            android.content.ClipData d = cb == null ? null : cb.getPrimaryClip();
            return d == null || d.getItemCount() == 0 ? "" : String.valueOf(d.getItemAt(0).coerceToText(MainActivity.this));
        }
        @JavascriptInterface public void ready() {
            synchronized (pendingJs) { ready = true; for (String p : pendingJs) js(p); pendingJs.clear(); }   // all that came before, in order
            frame.postInvalidate();
            // 3.8: written down, the watchdog stood down, and the widget's refresh may run again
            long at = madeAt, up = madeUp;
            if (startingUp == up) startingUp = 0;
            Starts.mark(getApplicationContext(), at, "ready", SystemClock.uptimeMillis() - up);
            runOnUiThread(() -> { watch.removeCallbacks(late); watch.removeCallbacks(slow); if (trouble != null) { trouble.dismiss(); trouble = null; } });
        }
        // 3.8: HOW IT STARTED, what the phone saw (Starts), for Settings, About; and Clear these
        @JavascriptInterface public String startInfo() { return Starts.info(getApplicationContext()); }
        @JavascriptInterface public void startInfoClear() { Starts.clear(getApplicationContext()); }
        /** The phone test's hook for this start (test builds, from the start's own intent), once: 'throw:<a step>' or 'noready'. A value the
         *  page keeps itself wouldn't do: the WebView writes its storage to disk late, so one set just before Android stops the app is lost */
        @JavascriptInterface public String startTest() { String t = startTest; startTest = null; return t == null ? "" : t; }
        @JavascriptInterface public void deep(boolean on) { runOnUiThread(() -> backState(on)); }

        @JavascriptInterface public void fetch(int id, String url) { Sites.NET.execute(() -> { Sites.Reply r = Sites.fetch(url, agent); js(Sites.answer(id, r.status, r.body)); }); }
        /** 3.6: "I'm here now", for his own parking spot: where the phone is, once, and only with location allowed (askLoc() asks, as for
         *  How was it). The place goes back to the page, which keeps it on the phone; it's never sent anywhere */
        @JavascriptInterface public void here(int id) {
            if (!Leave.where(MainActivity.this)) { js(Sites.answer(id, 403, "not allowed")); return; }
            Leave.locate(getApplicationContext(), l -> js(Sites.answer(id, l == null ? 0 : 200, l == null ? "no fix" : String.format(Locale.US, "[%.6f,%.6f]", l.getLatitude(), l.getLongitude()))));
        }
        @JavascriptInterface public void geocode(int id, String q) {   // 2.3: a place's address as a point on the map; only the address goes
            if (q == null || q.trim().isEmpty() || q.length() > 300) { js(Sites.answer(id, 400, "")); return; }
            Sites.NET.execute(() -> { String at = Sites.geocode(MainActivity.this, q); js(Sites.answer(id, at == null ? 0 : at.isEmpty() ? 404 : 200, at == null ? "no answer" : at)); });
        }
        // 2.3: a page he shared, and only that. 2.13: the answer says what happened, always as a 200 to the page: {s: the status (0: no
        // answer), u: where it ended, b: the page (when it came), why: route (a Google Maps route, not fetched), login (sent to a
        // sign-in page), http, loop, big, net, e: the error, n: redirects}
        @JavascriptInterface public void readLink(int id, String url) { Sites.NET.execute(() -> js(Sites.answer(id, 200, Sites.fetchLinkInfo(url, agent).toString()))); }
        @JavascriptInterface public void readSource(int id, String url) { Sites.NET.execute(() -> { Sites.Reply r = Sites.fetchSource(url, agent); js(Sites.answer(id, r.status, r.body)); }); }   // 2.6: his own event sources

        /** The Home screen widget's news, worked out by the page. */
        @JavascriptInterface public void widget(String json) { EventsWidget.fromApp(getApplicationContext(), json); }
        /** The week's picks he turned down on the widget. */
        @JavascriptInterface public String weekSkips() { return EventsWidget.weekSkips(getApplicationContext()); }
        @JavascriptInterface public String widgetStars() { return EventsWidget.takeStars(getApplicationContext()); }   // stars set on the widget, for Saved
        /** Where a tap on the widget asked to go, once, when the page starts. */
        @JavascriptInterface public String first() { String t = target; target = ""; return t; }
        // 1.12: the nudges (the app works them out; Android sets and posts them), their permission, and "Keep it empty" from a notification
        @JavascriptInterface public void nudges(String json) { Nudge.set(getApplicationContext(), json); }
        @JavascriptInterface public String notifyState() {
            if (Nudge.allowed(MainActivity.this)) return "granted";
            boolean asked = getSharedPreferences("app", MODE_PRIVATE).getBoolean("askedNotify", false);
            return !asked || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS) ? "ask" : "blocked";
        }
        @JavascriptInterface public void askNotify() {
            runOnUiThread(() -> {
                if (Nudge.allowed(MainActivity.this)) return;   // always true below Android 13, where there's nothing to ask
                if ("blocked".equals(notifyState())) { try { startActivity(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); } catch (ActivityNotFoundException ignored) { } return; }
                getSharedPreferences("app", MODE_PRIVATE).edit().putBoolean("askedNotify", true).apply();
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFY);
            });
        }
        // 3.2: THE WIDGET'S DESIGN: the ones on the Home screen, how each design looks right now, his pick, and putting one there
        @JavascriptInterface public String widgetList() { return EventsWidget.list(MainActivity.this); }
        @JavascriptInterface public boolean widgetDesign(int id, String d) { return EventsWidget.setDesign(MainActivity.this, id, String.valueOf(d)); }
        @JavascriptInterface public String widgetPic(String d, int w, int h) {
            if (w < 110 || h < 60 || w > 900 || h > 1100) return "{}";
            final String[] out = { "{}" }; java.util.concurrent.CountDownLatch done = new java.util.concurrent.CountDownLatch(1);
            runOnUiThread(() -> { try { out[0] = EventsWidget.picture(MainActivity.this, d, w, h); } catch (Exception e) { android.util.Log.w("FEWidget", "its picture: " + e); } finally { done.countDown(); } });
            try { done.await(5, java.util.concurrent.TimeUnit.SECONDS); } catch (InterruptedException ignored) { }
            return out[0];
        }
        @JavascriptInterface public boolean widgetPin(String d) {
            android.appwidget.AppWidgetManager m = android.appwidget.AppWidgetManager.getInstance(MainActivity.this);
            EventsWidget.setDesign(MainActivity.this, 0, String.valueOf(d));
            return m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new android.content.ComponentName(MainActivity.this, EventsWidget.class), null, null);
        }
        @JavascriptInterface public int placed() {   // 3.1: how many of its widgets are on the Home screen, of any kind. -1: this phone can't say
            try { android.appwidget.AppWidgetManager m = android.appwidget.AppWidgetManager.getInstance(getApplicationContext()); if (m == null) return -1; int n = 0; for (android.appwidget.AppWidgetProviderInfo p : m.getInstalledProvidersForPackage(getPackageName(), null)) n += m.getAppWidgetIds(p.provider).length; return n; } catch (RuntimeException e) { return -1; }
        }
        // 3.1: Settings, Notifications: whether one of the app's two channels ("plans", "leave") was turned off in Android, and Android's own page for it;
        // the quiet hours, for what comes with the app closed (the question after an outing); and the small buzz when a held thing opens
        @JavascriptInterface public String channel(String id) {
            android.app.NotificationManager nm = getSystemService(android.app.NotificationManager.class);
            android.app.NotificationChannel ch = nm == null || !(Nudge.CHANNEL.equals(id) || Countdown.CHANNEL.equals(id)) ? null : nm.getNotificationChannel(id);
            return ch != null && ch.getImportance() == android.app.NotificationManager.IMPORTANCE_NONE ? "off" : "on";
        }
        @JavascriptInterface public void channelOpen(String id) {
            if (!(Nudge.CHANNEL.equals(id) || Countdown.CHANNEL.equals(id))) return;
            runOnUiThread(() -> go(new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()).putExtra(Settings.EXTRA_CHANNEL_ID, id)));
        }
        @JavascriptInterface public void quiet(int from, int to) { Nudge.quiet(getApplicationContext(), from, to); }
        @JavascriptInterface public void buzz() { runOnUiThread(() -> web.performHapticFeedback(android.view.HapticFeedbackConstants.LONG_PRESS)); }
        @JavascriptInterface public String takeRest() { return Nudge.takeRest(getApplicationContext()); }
        @JavascriptInterface public String takeRates() { return Nudge.takeRates(getApplicationContext()); }
        // 1.16: plans into his own calendar: granted, ask (Android grants it without asking where reading is allowed), or blocked
        @JavascriptInterface public String calWrite() { if (CalWrite.allowed(MainActivity.this)) return "granted"; return !prefs.getBoolean("calWriteAsked", false) || shouldShowRequestPermissionRationale(Manifest.permission.WRITE_CALENDAR) ? "ask" : "blocked"; }
        @JavascriptInterface public void askCalWrite() { runOnUiThread(() -> { if (CalWrite.allowed(MainActivity.this)) { js("window.FEnative&&FEnative.calWrite&&FEnative.calWrite()"); return; } prefs.edit().putBoolean("calWriteAsked", true).apply(); requestPermissions(new String[]{Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR}, CALWRITE); }); }
        @JavascriptInterface public String calAdd(String json) { try { long id = CalWrite.add(getApplicationContext(), new JSONObject(json)); return id > 0 ? String.valueOf(id) : ""; } catch (JSONException e) { return ""; } }
        @JavascriptInterface public boolean calDrop(String id) { try { return CalWrite.drop(getApplicationContext(), Long.parseLong(id)); } catch (NumberFormatException e) { return false; } }
        @JavascriptInterface public String calName() { return CalWrite.name(getApplicationContext()); }
        // 2.12: a moved plan changes its own entry; where an entry is (sent to Google, or waiting on the phone); which calendar plans go into
        @JavascriptInterface public boolean calSet(String id, String json) { try { return CalWrite.update(getApplicationContext(), Long.parseLong(id), new JSONObject(json)); } catch (NumberFormatException | JSONException e) { return false; } }
        @JavascriptInterface public String calLook(String ask) { return CalWrite.look(getApplicationContext(), ask); }   // 3.16: its own entries, as they are in his calendar now
        @JavascriptInterface public void calSyncNow() { Sites.CAL.execute(() -> CalWrite.syncNow(getApplicationContext())); }
        @JavascriptInterface public String calState(String id) { try { return CalWrite.state(getApplicationContext(), Long.parseLong(id)); } catch (NumberFormatException e) { return ""; } }
        @JavascriptInterface public String calList() { return CalWrite.allowed(MainActivity.this) ? CalWrite.list(getApplicationContext()) : "[]"; }
        @JavascriptInterface public boolean calPick(String id) { try { return CalWrite.allowed(MainActivity.this) && CalWrite.pick(getApplicationContext(), Long.parseLong(id)); } catch (NumberFormatException e) { return false; } }
        @JavascriptInterface public boolean calSyncOff() { return CalWrite.allowed(MainActivity.this) && CalWrite.syncOff(getApplicationContext()); }
        /** 1.18: "On your calendar" opens the plan's entry in the calendar app. 2.10.1: or its day, until the entry has reached Google;
         *  says how ("event", "day", "gone" or ""), so the app can put back one that was deleted in the calendar */
        @JavascriptInterface public String calOpen(String id) {
            long n; try { n = Long.parseLong(id); } catch (NumberFormatException e) { return ""; }
            CalWrite.Shown s = CalWrite.view(getApplicationContext(), n);
            if (s.intent != null) runOnUiThread(() -> { try { startActivity(s.intent); } catch (ActivityNotFoundException ignored) { } });
            return s.how;
        }
        // 1.17: where he is, during a planned outing only, to ask how it was once he has left
        @JavascriptInterface public void leave(String json) { Leave.set(getApplicationContext(), json); }
        @JavascriptInterface public String takeLeft() { return Leave.takeLeft(getApplicationContext()); }
        @JavascriptInterface public void countdown(String json) { Countdown.set(getApplicationContext(), json); }   // 2.2: the countdown to leaving
        @JavascriptInterface public String takeLate() { return Countdown.takeLate(getApplicationContext()); }   // its "+10 min", tapped with the app closed
        /** 2.2: the moving wallpaper, in Android's own preview (with its Set wallpaper button); else the wallpaper picker */
        @JavascriptInterface public void setWallpaper() {
            runOnUiThread(() -> {
                Intent i = new Intent(android.app.WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).putExtra(android.app.WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT, new android.content.ComponentName(MainActivity.this, SkyWallpaper.class));
                try { startActivity(i); } catch (ActivityNotFoundException e) { go(new Intent(android.app.WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER)); }
            });
        }
        @JavascriptInterface public String locState() {
            if (Leave.allowed(MainActivity.this)) return "granted";
            if (Leave.where(MainActivity.this)) return "fg";
            return !prefs.getBoolean("locAsked", false) || shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_FINE_LOCATION) ? "ask" : "blocked";
        }
        @JavascriptInterface public void askLoc() {
            runOnUiThread(() -> {
                String st = locState();
                if ("granted".equals(st)) return;
                if ("blocked".equals(st)) { go(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))); return; }
                prefs.edit().putBoolean("locAsked", true).apply();
                if ("fg".equals(st)) requestPermissions(new String[]{Manifest.permission.ACCESS_BACKGROUND_LOCATION}, LOCBG);   // Android shows its own page: "Allow all the time"
                else requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, LOC);
            });
        }
        // the test build only: one look, as if the phone were at a given place; and what the looks found so far
        private boolean testBuild() { return (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0; }
        @JavascriptInterface public void leaveCheckAt(double lat, double lng) { if (!testBuild()) return; android.location.Location l = new android.location.Location("test"); l.setLatitude(lat); l.setLongitude(lng); l.setAccuracy(20); l.setTime(System.currentTimeMillis()); Leave.check(getApplicationContext(), l); }
        @JavascriptInterface public String leaveState() { return testBuild() ? Leave.state(getApplicationContext()) : "{}"; }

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
                requestPermissions(new String[]{Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR}, CALENDAR);   // 1.16: plans go into it too
            });
        }

        @JavascriptInterface
        public void calendar(int id, double from, double to) {
            Sites.CAL.execute(() -> {
                if (!calendarOk()) { js(Sites.answer(id, 403, "no permission")); return; }
                try { js(Sites.answer(id, 200, Sites.calendar(MainActivity.this, (long) from, (long) to))); }
                catch (Exception e) { js(Sites.answer(id, 500, String.valueOf(e))); }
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

        /** 2.1: a Share or an Invite with its calendar file. Any app can be picked (the type is "any"): mail and chat apps take the file
         *  beside the words; the file is the app's own, read only, granted only to the app picked (Files.java) */
        @JavascriptInterface
        public void shareFile(String subject, String text, String name, String body) {
            runOnUiThread(() -> {
                try {
                    Uri u = Files.write(getApplicationContext(), name, body);
                    Intent s = new Intent(Intent.ACTION_SEND).setType("*/*").putExtra(Intent.EXTRA_SUBJECT, subject).putExtra(Intent.EXTRA_TEXT, text).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    s.setClipData(ClipData.newUri(getContentResolver(), name, u));
                    go(Intent.createChooser(s, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
                } catch (java.io.IOException e) { share(subject, text); }
            });
        }

        /** 2.1: Copy, in the send sheet: the words and the link to the clipboard */
        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> { ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE); if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Family Events", text)); });
        }

        /** Web pages to the browser; Google Maps links to the Maps app when it is there. */
        @JavascriptInterface
        public void open(String url) {
            runOnUiThread(() -> {
                Uri u = Uri.parse(url);
                if ("https".equals(u.getScheme())) go(browse(u));   // 3.5: its own e/ links too, in the browser (never back into the app)
            });
        }

        // 2.0: THE LOOKS AND THE TIME SETTING
        /** His wallpaper's colors (Android 12 and later, for the look "Phone colors"): Material You's tonal palettes, as
         *  {"a1": {"0": "#RRGGBB", "10": …, "1000": …}, "a2", "a3", "n1", "n2"}. Before Android 12 there are none, and the page uses its own. */
        @JavascriptInterface
        public String palette() {
            if (Build.VERSION.SDK_INT < 31) return "null";
            final String[] keys = {"a1", "a2", "a3", "n1", "n2"};
            final int[] tones = {0, 10, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000};
            final int[][] ids = {
            {android.R.color.system_accent1_0, android.R.color.system_accent1_10, android.R.color.system_accent1_50, android.R.color.system_accent1_100, android.R.color.system_accent1_200, android.R.color.system_accent1_300, android.R.color.system_accent1_400, android.R.color.system_accent1_500, android.R.color.system_accent1_600, android.R.color.system_accent1_700, android.R.color.system_accent1_800, android.R.color.system_accent1_900, android.R.color.system_accent1_1000},
            {android.R.color.system_accent2_0, android.R.color.system_accent2_10, android.R.color.system_accent2_50, android.R.color.system_accent2_100, android.R.color.system_accent2_200, android.R.color.system_accent2_300, android.R.color.system_accent2_400, android.R.color.system_accent2_500, android.R.color.system_accent2_600, android.R.color.system_accent2_700, android.R.color.system_accent2_800, android.R.color.system_accent2_900, android.R.color.system_accent2_1000},
            {android.R.color.system_accent3_0, android.R.color.system_accent3_10, android.R.color.system_accent3_50, android.R.color.system_accent3_100, android.R.color.system_accent3_200, android.R.color.system_accent3_300, android.R.color.system_accent3_400, android.R.color.system_accent3_500, android.R.color.system_accent3_600, android.R.color.system_accent3_700, android.R.color.system_accent3_800, android.R.color.system_accent3_900, android.R.color.system_accent3_1000},
            {android.R.color.system_neutral1_0, android.R.color.system_neutral1_10, android.R.color.system_neutral1_50, android.R.color.system_neutral1_100, android.R.color.system_neutral1_200, android.R.color.system_neutral1_300, android.R.color.system_neutral1_400, android.R.color.system_neutral1_500, android.R.color.system_neutral1_600, android.R.color.system_neutral1_700, android.R.color.system_neutral1_800, android.R.color.system_neutral1_900, android.R.color.system_neutral1_1000},
            {android.R.color.system_neutral2_0, android.R.color.system_neutral2_10, android.R.color.system_neutral2_50, android.R.color.system_neutral2_100, android.R.color.system_neutral2_200, android.R.color.system_neutral2_300, android.R.color.system_neutral2_400, android.R.color.system_neutral2_500, android.R.color.system_neutral2_600, android.R.color.system_neutral2_700, android.R.color.system_neutral2_800, android.R.color.system_neutral2_900, android.R.color.system_neutral2_1000}
            };
            StringBuilder b = new StringBuilder("{");
            for (int i = 0; i < keys.length; i++) {
                b.append(i > 0 ? "," : "").append('"').append(keys[i]).append("\":{");
                for (int j = 0; j < tones.length; j++) b.append(j > 0 ? "," : "").append('"').append(tones[j]).append("\":\"").append(String.format("#%06X", 0xFFFFFF & getColor(ids[i][j]))).append('"');
                b.append('}');
            }
            return b.append('}').toString();
        }

        /** Whether the phone shows 24-hour times: the Time setting's "Like your phone". */
        @JavascriptInterface public boolean is24() { return android.text.format.DateFormat.is24HourFormat(MainActivity.this); }

        /** The look he picked: the status bar's signs follow it (light on Dark, dark on Light and Phone colors), and the window's color
         *  before the page paints, next time the app starts. */
        @JavascriptInterface
        public void look(String k) {
            String v = "light".equals(k) || "phone".equals(k) ? k : "dark";
            prefs.edit().putString("look", v).apply();
            runOnUiThread(() -> lookBars(v));
        }

        /** 3.0: the clock and the signs at the very top: white over a painting, also in Light; the page says as it opens and scrolls. */
        @JavascriptInterface public void tone(boolean white) {
            runOnUiThread(() -> { WindowInsetsController b = getWindow().getInsetsController(); int s = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS; if (b != null) b.setSystemBarsAppearance(white ? 0 : s, s); });
        }

        /** Settings' "Lock screen clock": Wallpaper & style, where a Pixel keeps the lock screen's clock; else the date and time settings. */
        @JavascriptInterface
        public void system(String which) {
            runOnUiThread(() -> {
                boolean dream = "dream".equals(which);   // 3.4: Look's "On the counter": Android's Screen saver settings, where he picks Family Events
                try { startActivity("wallpaper".equals(which) ? new Intent(Intent.ACTION_SET_WALLPAPER) : dream ? new Intent(Settings.ACTION_DREAM_SETTINGS) : new Intent(Settings.ACTION_DATE_SETTINGS)); }
                catch (RuntimeException e) { try { startActivity(new Intent(dream ? Settings.ACTION_DISPLAY_SETTINGS : Settings.ACTION_DATE_SETTINGS)); } catch (RuntimeException ignored) { } }
            });
        }

        @JavascriptInterface
        public void settings() {
            runOnUiThread(() -> go(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))));
        }
    }
}

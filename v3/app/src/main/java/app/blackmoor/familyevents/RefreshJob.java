package app.blackmoor.familyevents;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.os.Handler;
import android.os.Looper;
import android.os.PersistableBundle;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONException;
import org.json.JSONObject;

/**
 * The widget's refresh in the background, every few hours while it is on the Home screen: the app's own page, with no screen,
 * fetches the sites and reads the calendar by the same rules as the app, keeps what it found for the app, and hands the
 * widget its news. It doesn't run while the app is on the screen (the app does it there).
 */
public class RefreshJob extends JobService {
    private static final String TAG = "RefreshJob";
    private static final int EVERY = 1, NOW = 2, WX = 3, CALW = 4;   // WX: the weather now alone, between refreshes
    private static final long HOUR = 3_600_000L, MOST = 100_000L;
    private final Handler main = new Handler(Looper.getMainLooper());
    private WebView web;
    private JobParameters params;
    private String agent = "";
    /** 3.8: the refresh whose page is running now, if any */
    private static volatile RefreshJob running;

    /** 3.8: the app's screen is starting: a page this refresh is running ends now, so the two never share the renderer while the app
     *  starts (his 3.6 that wouldn't open). The app keeps the widget up to date itself once it's ready */
    static void giveWay() { RefreshJob r = running; if (r != null) r.done(); }

    /** Every 4 hours or so, with any network. Kept as it is when it is already there. */
    static void keep(Context c) {
        watchCalendar(c, false);
        try {
            JobScheduler s = c.getSystemService(JobScheduler.class);
            if (s == null || s.getPendingJob(EVERY) != null) return;
            s.schedule(new JobInfo.Builder(EVERY, new ComponentName(c, RefreshJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(4 * HOUR, HOUR).build());
        } catch (RuntimeException e) { Log.w(TAG, "not kept: " + e); }   // the widget draws all the same
    }

    /** 3.16: Android wakes this a few seconds after anything changes in his calendar, so the widget and its reminders follow while the app is
     *  closed. Such a job runs once, so it's set again each time */
    static void watchCalendar(Context c, boolean again) {
        try {
            JobScheduler s = c.getSystemService(JobScheduler.class);
            if (s == null || !Sites.calendarOk(c) || (!again && s.getPendingJob(CALW) != null)) return;
            s.schedule(new JobInfo.Builder(CALW, new ComponentName(c, RefreshJob.class)).addTriggerContentUri(new JobInfo.TriggerContentUri(android.provider.CalendarContract.CONTENT_URI, JobInfo.TriggerContentUri.FLAG_NOTIFY_FOR_DESCENDANTS)).setTriggerContentUpdateDelay(4000).setTriggerContentMaxDelay(20000).build());
        } catch (RuntimeException e) { Log.w(TAG, "calendar not watched: " + e); }
    }

    /** As soon as there is a network. Forced (the widget's refresh button): new events and weather whatever their age. Else as needed:
     *  old news, a new day, or a change in his calendar. A forced one asked for is never made unforced. */
    /** The weather now, alone: one small request (no page), so the widget's temperature now stays within the hour. */
    static void weatherNow(Context c) {
        try {
            JobScheduler s = c.getSystemService(JobScheduler.class);
            if (s == null || s.getPendingJob(WX) != null) return;
            s.schedule(new JobInfo.Builder(WX, new ComponentName(c, RefreshJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
        } catch (RuntimeException e) { Log.w(TAG, "weather now not asked: " + e); }
    }

    static final String WX_NOW = "https://api.open-meteo.com/v1/forecast?latitude=38.04&longitude=-84.5&current=temperature_2m,weather_code,is_day&timezone=America%2FNew_York";
    static String skyOf(int c) { return c < 0 ? "cloud" : c == 0 ? "clear" : c <= 2 ? "partly" : c == 3 ? "cloud" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : c <= 67 || (c >= 80 && c <= 82) ? "rain" : c <= 77 || c == 85 || c == 86 ? "snow" : c >= 95 ? "storm" : "cloud"; }   // as data.js skyOf

    private void weatherNow() {
        Sites.Reply r = Sites.fetch(WX_NOW, "Mozilla/5.0 (Linux; Android) LexFamilyEvents/" + getString(R.string.version));
        if (r.status != 200) { Log.w(TAG, "weather now: " + r.status + " " + r.body); return; }
        try {
            JSONObject cur = new JSONObject(r.body).optJSONObject("current");
            if (cur != null && cur.has("temperature_2m")) EventsWidget.setNow(this, cur.optDouble("temperature_2m"), skyOf(cur.optInt("weather_code", -1)), cur.optInt("is_day", 1) == 1);
        } catch (JSONException e) { Log.w(TAG, "weather now: " + e); }
    }

    static void now(Context c, boolean force) { now(c, force, true); }

    /** 3.16: net false: what changed is in his calendar, here on the phone, so it doesn't wait for a signal (a page with no network keeps its old events) */
    static void calendarNow(Context c) { now(c, false, false); }

    private static void now(Context c, boolean force, boolean net) {
        try {
            JobScheduler s = c.getSystemService(JobScheduler.class);
            if (s == null) return;
            JobInfo pending = s.getPendingJob(NOW);
            if (!force && pending != null && pending.getExtras().getInt("force", 0) == 1) return;
            PersistableBundle x = new PersistableBundle();
            x.putInt("force", force ? 1 : 0);
            JobInfo.Builder b = new JobInfo.Builder(NOW, new ComponentName(c, RefreshJob.class)).setRequiredNetworkType(net ? JobInfo.NETWORK_TYPE_ANY : JobInfo.NETWORK_TYPE_NONE).setExtras(x);
            if (!net) b.setMinimumLatency(0);   // Android wants each job to have some condition
            if (force) {   // 3.16: he pressed it: at once, ahead of the phone's own order of things (a plain job can wait minutes), and Google is asked for his calendar's newest
                Sites.CAL.execute(() -> CalWrite.syncNow(c.getApplicationContext()));
                if (android.os.Build.VERSION.SDK_INT >= 31) try { if (s.schedule(b.setExpedited(true).build()) == JobScheduler.RESULT_SUCCESS) return; } catch (RuntimeException e) { Log.w(TAG, "not at once: " + e); }
                if (android.os.Build.VERSION.SDK_INT >= 31) b.setExpedited(false);
            }
            s.schedule(b.build());
        } catch (RuntimeException e) { Log.w(TAG, "not now: " + e); }
    }

    static void stop(Context c) {
        try {
            JobScheduler s = c.getSystemService(JobScheduler.class);
            if (s != null) { s.cancel(EVERY); s.cancel(NOW); s.cancel(WX); s.cancel(CALW); }
        } catch (RuntimeException e) { Log.w(TAG, "not stopped: " + e); }
    }

    @Override
    public boolean onStartJob(JobParameters p) {
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0 && Sites.testBase == null) Sites.testBase = getSharedPreferences("app", MODE_PRIVATE).getString("testBase", null);   // test builds: the stand-in
        if (p.getJobId() == WX) { new Thread(() -> { try { weatherNow(); } finally { jobFinished(p, false); } }).start(); return true; }   // the weather now: no page
        if (p.getJobId() == CALW) {   // 3.16: something changed in his calendar. A page only if it matters here; then it's set again, in place of jobFinished (Android's way to go on watching)
            Context a = getApplicationContext();
            Sites.CAL.execute(() -> {
                try { if (!MainActivity.visible && !MainActivity.starting()) { boolean own = CalWrite.moved(a), other = Sites.calendarChanged(a, EventsWidget.dayStart()); if (own || other) calendarNow(a); } }
                catch (RuntimeException e) { Log.w(TAG, "calendar: " + e); }
                finally { watchCalendar(a, true); }
            });
            return true;
        }
        if (MainActivity.visible || MainActivity.starting()) { EventsWidget.idle(this); return false; }   // the app is on the screen (3.8: or starting), and keeps the widget up to date itself
        if (params != null) return false;   // the every-4-hours one and a now one can start together: one page does the work of both, and this one ends at once
        Starts.watch(this);   // 3.8: the app's own crashes, written down here too
        params = p; running = this;
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0 && Sites.testBase == null) Sites.testBase = getSharedPreferences("app", MODE_PRIVATE).getString("testBase", null);   // test builds: the test's stand-in sites
        main.post(() -> {
            try {
                agent = Sites.agent(this);
                web = new WebView(getApplicationContext());
                WebSettings s = web.getSettings();
                s.setJavaScriptEnabled(true);
                s.setDomStorageEnabled(true);
                s.setAllowFileAccess(false);
                s.setAllowContentAccess(false);
                s.setBlockNetworkImage(true);   // no pictures: nobody is looking
                web.addJavascriptInterface(new Phone(), "FamilyAndroid");
                web.setWebViewClient(new WebViewClient() {
                    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return Sites.asset(RefreshJob.this, r); }
                    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
                    // the page's renderer died (or Android took it back): this refresh ends, not the whole app with it (Android's way when
                    // nobody answers), and the widget's refresh button lights again. A WebView can't be used after this: it goes
                    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                        Starts.gone(RefreshJob.this, 0, 0, d.didCrash(), d.rendererPriorityAtExit());   // 3.8: for How it started
                        if (web == v) web = null;
                        v.destroy();
                        RefreshJob.this.done();
                        return true;
                    }
                });
                web.loadUrl(Sites.PAGE + (p.getExtras().getInt("force", 0) == 1 ? "#bg!" : "#bg"));
            } catch (Exception e) {
                Log.w(TAG, "no page: " + e);
                done();
            }
        });
        main.postDelayed(this::done, MOST);
        return true;
    }

    /** Android stops a job: the page goes only if it's that job's (the weather job has none), and a later refresh can start again. */
    @Override
    public boolean onStopJob(JobParameters p) {
        main.post(() -> { if (params != null && params.getJobId() == p.getJobId()) { params = null; tearDown(); } });
        return true;
    }

    private void tearDown() {
        if (running == this) running = null;
        main.removeCallbacksAndMessages(null);
        if (web != null) { web.stopLoading(); web.destroy(); web = null; }
    }

    private void done() {
        main.post(() -> {
            if (params == null) return;
            JobParameters p = params;
            params = null;
            tearDown();
            EventsWidget.idle(this);   // its refresh button lights again, news or not
            jobFinished(p, false);
        });
    }

    private void js(String code) { main.post(() -> { if (web != null) web.evaluateJavascript(code, null); }); }

    /** What the page can ask of the phone here: the sites (and his own event sources), the calendar, and handing over the widget's news. */
    private final class Phone {
        @JavascriptInterface public String room() { return "0,0,0"; }
        @JavascriptInterface public String version() { return getString(R.string.version); }
        @JavascriptInterface public void ready() { }
        @JavascriptInterface public void deep(boolean on) { }
        @JavascriptInterface public String first() { return ""; }
        @JavascriptInterface public String vaultGet() { return Vault.read(getApplicationContext()); }   // 2.4: the child's details, sealed on this phone (read only here)
        @JavascriptInterface public void vaultSet(String json) { }
        @JavascriptInterface public boolean is24() { return android.text.format.DateFormat.is24HourFormat(RefreshJob.this); }   // 2.0: the Time setting's "Like your phone", for the widget's lines
        @JavascriptInterface public void fetch(int id, String url) { Sites.NET.execute(() -> { Sites.Reply r = Sites.fetch(url, agent); js(Sites.answer(id, r.status, r.body)); }); }
        @JavascriptInterface public void readSource(int id, String url) { Sites.NET.execute(() -> { Sites.Reply r = Sites.fetchSource(url, agent); js(Sites.answer(id, r.status, r.body)); }); }   // 2.6: his own event sources, also in the background
        @JavascriptInterface public String calendarState() { return Sites.calendarOk(RefreshJob.this) ? "granted" : "denied"; }
        @JavascriptInterface public String calLook(String ask) { return CalWrite.look(getApplicationContext(), ask); }   // 3.16: a plan he took out of his calendar isn't on the widget, or in its reminders
        @JavascriptInterface public void calendar(int id, double from, double to) {
            Sites.CAL.execute(() -> {
                if (!Sites.calendarOk(RefreshJob.this)) { js(Sites.answer(id, 403, "no permission")); return; }
                try { js(Sites.answer(id, 200, Sites.calendar(RefreshJob.this, (long) from, (long) to))); }
                catch (Exception e) { js(Sites.answer(id, 500, String.valueOf(e))); }
            });
        }
        @JavascriptInterface public void widget(String json) { EventsWidget.fromApp(getApplicationContext(), json); }
        @JavascriptInterface public void nudges(String json) { Nudge.set(getApplicationContext(), json); }
        @JavascriptInterface public void leave(String json) { Leave.set(getApplicationContext(), json); }   // 1.17
        @JavascriptInterface public void countdown(String json) { Countdown.set(getApplicationContext(), json); }   // 2.2
        @JavascriptInterface public void done() { RefreshJob.this.done(); }
    }
}

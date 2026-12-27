package app.blackmoor.familyevents;

import android.accounts.Account;
import android.app.Activity;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentSender;
import android.content.SharedPreferences;
import android.util.Log;

import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.ClearTokenRequest;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.auth.api.identity.RevokeAccessRequest;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;
import com.google.android.gms.tasks.Tasks;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

/**
 * 2.13: THE WIDGET'S EMAIL, STRAIGHT FROM GMAIL (23 Dec 20:02: "I just go to settings and sign into my Gmail from there, with
 * no other steps?"). The alerts (MailListener) depend on Gmail alerting, which it
 * often doesn't; this asks Gmail itself, the way email apps do.
 * - SIGN IN: Google's own sheet over the app (the Google account already on the phone, then Allow), for Gmail's narrowest read
 *   access, gmail.metadata: labels and headers, never an email's words. No password ever passes through the app, and nothing in the
 *   app is secret: Google knows the app by its package name and signing certificate, registered once in a Google Cloud project
 *   (PLAN.md). Until that's done, Google answers DEVELOPER_ERROR and Settings says so.
 * - READ: the newest emails in the inbox (Primary unless he picks the whole inbox), read or not: who each is from, the subject and
 *   when, nothing else, sealed on the phone in the same place as the alerts' emails (MailListener's "mail"), so the widget draws them
 *   the same way. The phone talks to Gmail and nothing else: no server.
 * - WHEN: every 15 minutes or so (a job Android runs when there's a network, kept across restarts), when the app opens, at Check now,
 *   and at once when Gmail posts an alert (if Notification access is on, MailListener sees it and calls soon()).
 * - IF GOOGLE WANTS HIM AGAIN (access taken back, a new password): the widget says "Sign in to Gmail again" and a tap opens Settings.
 * Sign out takes the access back at Google and forgets what was kept.
 */
public class GmailSync extends JobService {
    private static final String TAG = "GmailSync";
    static final String SCOPE = "https://www.googleapis.com/auth/gmail.metadata";
    private static final String API = "https://gmail.googleapis.com/gmail/v1/users/me/";
    static final int SIGNIN = 43;   // MainActivity's request code for Google's sheet
    private static final int EVERY = 11, NOW = 12;   // RefreshJob has 1 to 3
    private static final long MIN = 60_000L;
    private static final int KEEP = 3, LOOK = 15;   // the newest three that show, out of the newest fifteen in the inbox
    private static final String[] OTHER = { "CATEGORY_SOCIAL", "CATEGORY_PROMOTIONS", "CATEGORY_UPDATES", "CATEGORY_FORUMS" };

    /** The page, while the app is open: it hears the new state after a sign-in, a check or a sign-out */
    static volatile Consumer<String> listener;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("gmail", Context.MODE_PRIVATE); }
    static boolean signedIn(Context c) { return prefs(c).getBoolean("in", false); }
    static boolean needsSignIn(Context c) { return signedIn(c) && prefs(c).getBoolean("need", false); }

    /** What Settings and the check show: never an email, never a token */
    static JSONObject state(Context c) {
        SharedPreferences p = prefs(c);
        JSONObject o = new JSONObject();
        try {
            o.put("in", p.getBoolean("in", false)).put("email", p.getString("email", "")).put("need", p.getBoolean("need", false)).put("at", p.getLong("at", 0))
                    .put("tryAt", p.getLong("try", 0)).put("err", p.getString("err", "")).put("msg", p.getString("msg", "")).put("which", p.getString("which", "primary"))
                    .put("n", p.getInt("n", 0)).put("busy", busy);
        } catch (JSONException ignored) { }
        return o;
    }
    private static volatile boolean busy;

    private static void tell(Context c) { Consumer<String> l = listener; if (l != null) try { l.accept(state(c).toString()); } catch (RuntimeException ignored) { } }

    private static AuthorizationRequest request(String email) {
        AuthorizationRequest.Builder b = AuthorizationRequest.builder().setRequestedScopes(Collections.singletonList(new Scope(SCOPE)));
        if (email != null && !email.isEmpty()) b.setAccount(new Account(email, "com.google"));   // the account he picked, so a check in the background asks nothing
        return b.build();
    }

    /** What went wrong, in a word the page turns into words */
    private static String why(Throwable e) {
        if (e instanceof ExecutionException && e.getCause() != null) e = e.getCause();
        if (e instanceof ApiException) {
            int s = ((ApiException) e).getStatusCode();
            if (s == 10) return "unregistered";   // DEVELOPER_ERROR: Google doesn't know this app (its one-time registration), or not this signing key
            if (s == 16 || s == 12501) return "cancel";   // CANCELED
            if (s == 7 || s == 15) return "net";   // NETWORK_ERROR, TIMEOUT
            if (s == 4 || s == 5) return "again";   // SIGN_IN_REQUIRED, INVALID_ACCOUNT
            if (s == 1 || s == 2 || s == 3 || s == 9 || s == 17) return "gms";   // Google Play services missing, old, off or unreachable
            return "code" + s;
        }
        if (e instanceof java.util.concurrent.TimeoutException || e instanceof IOException) return "net";
        return "error";
    }
    private static String msgOf(Throwable e) { if (e instanceof ExecutionException && e.getCause() != null) e = e.getCause(); String m = e.getMessage(); return e.getClass().getSimpleName() + (m == null ? "" : ": " + (m.length() > 160 ? m.substring(0, 160) : m)); }

    private static void failed(Context c, String err, String msg) {
        busy = false;
        prefs(c).edit().putString("err", err).putString("msg", msg == null ? "" : msg).putLong("try", System.currentTimeMillis()).apply();
        Log.w(TAG, "sign-in: " + err + " " + msg);
        tell(c);
    }

    /** SIGN IN (Settings, The widget's email): Google's sheet over the app. The answer comes to onResult, then the first check runs. */
    static void signIn(Activity a) {
        busy = true;
        SharedPreferences p = prefs(a);
        p.edit().putString("err", "").putString("msg", "").putLong("try", System.currentTimeMillis()).apply();
        tell(a);
        String again = p.getBoolean("need", false) ? p.getString("email", "") : "";   // signing in again: the same account
        try {
            Identity.getAuthorizationClient(a).authorize(request(again))
                    .addOnSuccessListener(r -> {
                        if (r.hasResolution() && r.getPendingIntent() != null) {
                            try { a.startIntentSenderForResult(r.getPendingIntent().getIntentSender(), SIGNIN, null, 0, 0, 0); }
                            catch (IntentSender.SendIntentException e) { failed(a, "start", msgOf(e)); }
                        } else granted(a, r);
                    })
                    .addOnFailureListener(e -> failed(a, why(e), msgOf(e)));
        } catch (RuntimeException e) { failed(a, "gms", msgOf(e)); }
    }

    /** Google's sheet closed: allowed, or not */
    static void onResult(Activity a, Intent data) {
        if (data == null) { failed(a, "cancel", ""); return; }
        try { granted(a, Identity.getAuthorizationClient(a).getAuthorizationResultFromIntent(data)); }
        catch (ApiException e) { failed(a, why(e), msgOf(e)); }
        catch (RuntimeException e) { failed(a, "error", msgOf(e)); }
    }

    private static void granted(Context c, AuthorizationResult r) {
        List<String> g = r.getGrantedScopes();
        String token = r.getAccessToken();
        if (g == null || !g.contains(SCOPE) || token == null) { failed(c, "denied", ""); return; }   // he unticked Gmail on Google's sheet
        Context app = c.getApplicationContext();
        new Thread(() -> {
            String email = prefs(app).getString("email", "");
            Sites.Reply pr = get(API + "profile", token);   // which account he picked (only to show it, and to check again without asking)
            if (pr.status == 200) try { email = new JSONObject(pr.body).optString("emailAddress", email); } catch (JSONException ignored) { }
            prefs(app).edit().putBoolean("in", true).putBoolean("need", false).putString("email", email.length() > 120 ? email.substring(0, 120) : email).apply();
            MailListener.prefs(app).edit().putBoolean("on", true).apply();   // signing in is asking for the widget's emails
            keep(app);
            if (pr.status != 200) fail(app, pr); else run(app, url -> get(url, token), email);
            busy = false;
            EventsWidget.updateAll(app);
            tell(app);
        }, "gmail-first").start();
    }

    /** A check, in the background (the job, the app opening, Check now): asks Google for access quietly; never shows anything */
    static void sync(Context c) {
        if (!signedIn(c)) return;
        if (!MailListener.on(c)) { stop(c); return; }   // the widget's email turned off: no checking (signing in again isn't needed to turn it back on)
        busy = true; tell(c);
        try {
            String token = quietToken(c);
            if (token == null) { need(c); return; }
            String err = run(c, url -> get(url, token), prefs(c).getString("email", ""));
            if ("401".equals(err)) {   // the token Google had kept is stale: forget it, ask again, try once more
                clear(c, token);
                String t2 = quietToken(c);
                if (t2 == null) { need(c); return; }
                if ("401".equals(run(c, url -> get(url, t2), prefs(c).getString("email", "")))) need(c);
            }
        } catch (Exception e) {
            String w = why(e);
            if ("again".equals(w)) need(c);
            else prefs(c).edit().putString("err", w).putString("msg", msgOf(e)).putLong("try", System.currentTimeMillis()).apply();
        } finally {
            busy = false;
            EventsWidget.updateAll(c);
            tell(c);
        }
    }

    private static String quietToken(Context c) throws Exception {
        AuthorizationResult r = Tasks.await(Identity.getAuthorizationClient(c).authorize(request(prefs(c).getString("email", ""))), 30, TimeUnit.SECONDS);
        return r.hasResolution() ? null : r.getAccessToken();
    }
    private static void clear(Context c, String token) {
        try { Tasks.await(Identity.getAuthorizationClient(c).clearToken(ClearTokenRequest.builder().setToken(token).build()), 10, TimeUnit.SECONDS); }
        catch (Exception e) { Log.w(TAG, "token not cleared: " + e); }
    }
    private static void need(Context c) {
        prefs(c).edit().putBoolean("need", true).putString("err", "again").putString("msg", "").putLong("try", System.currentTimeMillis()).apply();
        stop(c);   // nothing to check until he signs in again
    }

    interface Get { Sites.Reply get(String url); }

    /** THE CHECK ITSELF: the inbox's newest fifteen, then who each is from, its subject and when (metadata only, Primary first), the
     *  newest three kept. Already-read ones aren't asked for again. "" when it worked, "401" when the token was refused, else the
     *  reason it didn't (also kept for Settings). 3.3: which are still unread is asked at every check (one list), so an email read in
     *  Gmail puts the widget's light out; and each keeps "got", when the app first saw it. */
    static synchronized String run(Context c, Get net, String email) {
        if (!signedIn(c) || !MailListener.on(c)) return "off";   // 3.3: signed out, or the widget's emails turned off, while this waited its turn
        SharedPreferences p = prefs(c);
        long t = System.currentTimeMillis();
        p.edit().putLong("try", t).apply();
        boolean primary = !"inbox".equals(p.getString("which", "primary"));
        Sites.Reply r = net.get(API + "messages?labelIds=INBOX&maxResults=" + LOOK);
        if (r.status == 401) return "401";
        if (r.status != 200) return fail(c, r);
        try {
            JSONArray ids = new JSONObject(r.body).optJSONArray("messages");
            // 3.3: the inbox's unread ones now (Gmail gives those with both labels). Not with q=is:unread: headers-only access can't search.
            // Any of the newest fifteen that's unread is among these fifteen. If it can't be had, each email keeps its mark from before.
            Set<String> unread = null;
            Sites.Reply ur = net.get(API + "messages?labelIds=INBOX&labelIds=UNREAD&maxResults=" + LOOK);
            if (ur.status == 401) return "401";
            if (ur.status == 200) try {
                JSONArray ua = new JSONObject(ur.body).optJSONArray("messages");   // none unread: no list at all
                unread = new HashSet<>();
                for (int i = 0; ua != null && i < ua.length(); i++) { JSONObject x = ua.optJSONObject(i); if (x != null) unread.add(x.optString("id")); }
            } catch (JSONException e) { unread = null; }
            JSONObject was, now = new JSONObject();
            try { String s = Sealed.read(c, "gmcache"); was = s == null || s.isEmpty() || "!".equals(s) ? new JSONObject() : new JSONObject(s); } catch (JSONException e) { was = new JSONObject(); }
            JSONArray items = new JSONArray();
            for (int i = 0; ids != null && i < ids.length() && items.length() < KEEP; i++) {
                JSONObject x = ids.optJSONObject(i);
                String id = x == null ? "" : x.optString("id");
                if (!id.matches("[A-Za-z0-9]{1,64}")) continue;
                JSONObject m = was.optJSONObject(id);
                if (m == null) {
                    Sites.Reply mr = net.get(API + "messages/" + id + "?format=metadata&metadataHeaders=From&metadataHeaders=Subject");
                    if (mr.status == 404) continue;   // gone since the list
                    if (mr.status == 401) return "401";
                    if (mr.status != 200) return fail(c, mr);
                    m = parse(new JSONObject(mr.body)).put("got", System.currentTimeMillis());   // 3.3: first seen now, so one that came before he last looked still lights the shutter
                } else if (!m.has("got")) m.put("got", m.optLong("at"));   // kept before 3.3: as if seen when it came
                if (unread != null) m.put("u", unread.contains(id));
                now.put(id, m);
                if (primary && m.optBoolean("other")) continue;
                items.put(new JSONObject().put("k", "gm:" + id).put("f", m.optString("f")).put("s", m.optString("s")).put("a", email).put("at", m.optLong("at")).put("got", m.optLong("got")).put("u", m.optBoolean("u")).put("g", true));
            }
            // 3.3: the rest of the newest fifteen stay as kept, so one that shows again later keeps when it was first seen
            for (int i = 0; ids != null && i < ids.length(); i++) { JSONObject x = ids.optJSONObject(i); String id = x == null ? "" : x.optString("id"); if (!id.isEmpty() && !now.has(id) && was.optJSONObject(id) != null) now.put(id, was.optJSONObject(id)); }
            synchronized (MailListener.class) {   // 3.3: none of it kept if the widget's emails were turned off while it asked (MailListener.forget)
                if (!MailListener.on(c)) return "off";
                Sealed.write(c, "gmcache", now.toString());
                MailListener.putGmail(c, items);
            }
            p.edit().putLong("at", t).putString("err", "").putString("msg", "").putBoolean("need", false).putInt("n", items.length()).apply();
            keep(c);
            return "";
        } catch (JSONException e) {
            p.edit().putString("err", "shape").putString("msg", msgOf(e)).apply();
            return "shape";
        }
    }

    /** One email's headers: who from (the name, else the address), the subject, when, unread, and whether Gmail sorted it out of Primary */
    static JSONObject parse(JSONObject m) throws JSONException {
        String from = "", subj = "";
        JSONObject pl = m.optJSONObject("payload");
        JSONArray hs = pl == null ? null : pl.optJSONArray("headers");
        for (int i = 0; hs != null && i < hs.length(); i++) {
            JSONObject h = hs.optJSONObject(i); if (h == null) continue;
            String n = h.optString("name");
            if ("From".equalsIgnoreCase(n) && from.isEmpty()) from = h.optString("value");
            else if ("Subject".equalsIgnoreCase(n) && subj.isEmpty()) subj = h.optString("value");
        }
        boolean other = false, unread = false;
        JSONArray L = m.optJSONArray("labelIds");
        for (int i = 0; L != null && i < L.length(); i++) { String l = L.optString(i); if ("UNREAD".equals(l)) unread = true; for (String o : OTHER) if (o.equals(l)) other = true; }
        String s = subj.replaceAll("\\s+", " ").trim();
        return new JSONObject().put("f", clip(nameOf(from), 60)).put("s", s.isEmpty() ? "(no subject)" : clip(s, 120)).put("at", m.optLong("internalDate")).put("u", unread).put("other", other);
    }

    /** "Jane Doe" <jane@example.com> → Jane Doe; <jane@example.com> → jane@example.com */
    static String nameOf(String from) {
        String f = from == null ? "" : from.replaceAll("\\s+", " ").trim();
        int lt = f.lastIndexOf('<');
        String name = lt > 0 ? f.substring(0, lt).trim() : lt < 0 && !f.contains("@") ? f : "";
        if (name.length() >= 2 && name.startsWith("\"") && name.endsWith("\"")) name = name.substring(1, name.length() - 1).replace("\\\"", "\"").trim();
        if (!name.isEmpty()) return name;
        String addr = lt >= 0 ? f.substring(lt + 1).replace(">", "").trim() : f;
        return addr.isEmpty() ? "Unknown sender" : addr;
    }

    private static String fail(Context c, Sites.Reply r) {
        String b = r.body == null ? "" : r.body, err;
        if (r.status == 0) err = "net";
        else if (r.status == 403 && b.matches("(?s).*(SERVICE_DISABLED|accessNotConfigured|has not been used in project|is disabled).*")) err = "apioff";   // the Gmail API isn't turned on in the Google project
        else if (r.status == 403 && b.matches("(?s).*(insufficientPermissions|ACCESS_TOKEN_SCOPE_INSUFFICIENT).*")) { need(c); return "again"; }   // the access no longer covers Gmail
        else if (r.status == 429 || b.contains("RateLimitExceeded") || b.contains("rateLimitExceeded")) err = "busy";
        else if (r.status >= 500) err = "google";
        else err = "http" + r.status;
        String why = "";
        try { JSONObject e = new JSONObject(b).optJSONObject("error"); if (e != null) why = e.optString("status", "") + " " + e.optString("message", ""); } catch (JSONException ignored) { }
        String msg = (r.status + " " + (why.isEmpty() ? b : why)).replaceAll("\\s+", " ").trim();
        prefs(c).edit().putString("err", err).putString("msg", msg.length() > 200 ? msg.substring(0, 200) : msg).putLong("try", System.currentTimeMillis()).apply();
        return err;
    }

    static Sites.Reply get(String url, String token) {
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(url).openConnection();
            h.setConnectTimeout(15000); h.setReadTimeout(20000);
            h.setRequestProperty("Authorization", "Bearer " + token);
            h.setRequestProperty("Accept", "application/json");
            int code = h.getResponseCode();
            InputStream in = code >= 400 ? h.getErrorStream() : h.getInputStream();
            return new Sites.Reply(code, in == null ? "" : read(in));
        } catch (Exception e) {
            return new Sites.Reply(0, e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage()));
        } finally { if (h != null) h.disconnect(); }
    }
    private static String read(InputStream in) throws IOException {
        try (InputStream s = in; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] b = new byte[8192];
            for (int n; (n = s.read(b)) > 0; ) { out.write(b, 0, n); if (out.size() > (1 << 20)) throw new IOException("too long"); }
            return out.toString(StandardCharsets.UTF_8.name());
        }
    }

    /** SIGN OUT: the access taken back at Google, and everything kept from Gmail forgotten */
    static void signOut(Context c) {
        Context app = c.getApplicationContext();
        String email = prefs(app).getString("email", "");
        busy = true; tell(app);
        new Thread(() -> {
            if (!email.isEmpty()) try {
                Tasks.await(Identity.getAuthorizationClient(app).revokeAccess(RevokeAccessRequest.builder().setAccount(new Account(email, "com.google")).setScopes(Collections.singletonList(new Scope(SCOPE))).build()), 20, TimeUnit.SECONDS);
            } catch (Exception e) { Log.w(TAG, "not revoked at Google: " + e); }   // forgotten here all the same; Google's own page can take it back too
            synchronized (GmailSync.class) {   // 3.3: after a check that's running (run() holds this), so it can't bring emails back; any later one finds him signed out
                stop(app);
                prefs(app).edit().clear().apply();
                Sealed.write(app, "gmcache", "");
                MailListener.dropGmail(app);
            }
            busy = false;
            EventsWidget.updateAll(app);
            tell(app);
        }, "gmail-out").start();
    }

    /** 3.0.1: CLEAR EVERYTHING, signed in: the access taken back at Google (8 seconds at most, so a phone with no connection still clears), then the rest. False when not signed in. */
    static boolean giveBack(Context c, Runnable then) {
        Context app = c.getApplicationContext();
        String email = prefs(app).getString("email", "");
        if (email.isEmpty()) return false;
        new Thread(() -> {
            try { Tasks.await(Identity.getAuthorizationClient(app).revokeAccess(RevokeAccessRequest.builder().setAccount(new Account(email, "com.google")).setScopes(Collections.singletonList(new Scope(SCOPE))).build()), 8, TimeUnit.SECONDS); }
            catch (Exception e) { Log.w(TAG, "not revoked at Google: " + e); }
            then.run();
        }, "gmail-back").start();
        return true;
    }

    /** Primary only, or everything in the inbox: kept, then checked again (what was already read isn't asked for again) */
    static void which(Context c, String w) { prefs(c).edit().putString("which", "inbox".equals(w) ? "inbox" : "primary").apply(); soon(c); }

    /** THE TIMES IT CHECKS. 3.3: none while the widget's emails are off, or while Google wants him to sign in again (need() stopped them) */
    static void keep(Context c) {
        if (!signedIn(c) || !MailListener.on(c) || needsSignIn(c)) return;
        try {
            JobScheduler s = c.getSystemService(JobScheduler.class);
            if (s == null || s.getPendingJob(EVERY) != null) return;
            s.schedule(new JobInfo.Builder(EVERY, new ComponentName(c, GmailSync.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(15 * MIN, 5 * MIN).setPersisted(true).build());
        } catch (RuntimeException e) { Log.w(TAG, "not kept: " + e); }
    }
    /** As soon as there's a network: a Gmail alert came, Check now, the app opened, or the choice of emails changed */
    static void soon(Context c) {
        if (!signedIn(c) || needsSignIn(c)) return;
        try {
            JobScheduler s = c.getSystemService(JobScheduler.class);
            if (s != null) s.schedule(new JobInfo.Builder(NOW, new ComponentName(c, GmailSync.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
        } catch (RuntimeException e) { Log.w(TAG, "not now: " + e); }
    }
    /** The app came to the front: a check if the last was more than two minutes ago */
    static void freshen(Context c) { if (signedIn(c) && MailListener.on(c) && System.currentTimeMillis() - prefs(c).getLong("try", 0) > 2 * MIN) soon(c); }
    static void stop(Context c) {
        try { JobScheduler s = c.getSystemService(JobScheduler.class); if (s != null) { s.cancel(EVERY); s.cancel(NOW); } } catch (RuntimeException ignored) { }
    }

    @Override public boolean onStartJob(JobParameters p) {
        new Thread(() -> { try { sync(getApplicationContext()); } finally { jobFinished(p, false); } }, "gmail-check").start();
        return true;
    }
    @Override public boolean onStopJob(JobParameters p) { return true; }

    /** The phone test (test builds only): Gmail's replies made up, run through the same steps to the widget. The addresses it asked
     *  for come back too, so the test can see it asks for headers only. 3.3: the unread list holds those of the list whose made-up
     *  labels have UNREAD (take UNREAD off one to read it in "Gmail"); unreadStatus makes that list fail. */
    static String fake(Context c, String json) {
        JSONArray asked = new JSONArray();
        try {
            JSONObject f = new JSONObject(json);
            String email = f.optString("email", "test@example.com");
            prefs(c).edit().putBoolean("in", true).putBoolean("need", false).putString("email", email).apply();
            MailListener.prefs(c).edit().putBoolean("on", true).apply();
            if (f.optBoolean("fresh")) Sealed.write(c, "gmcache", "");
            if (f.has("which")) prefs(c).edit().putString("which", "inbox".equals(f.optString("which")) ? "inbox" : "primary").apply();
            String out = run(c, url -> {
                asked.put(url);
                if (url.contains("/messages?") && url.contains("labelIds=UNREAD") && f.optJSONObject("list") != null) {
                    JSONArray all = f.optJSONObject("list").optJSONArray("messages"), un = new JSONArray();
                    JSONObject ms = f.optJSONObject("msgs");
                    for (int i = 0; all != null && i < all.length(); i++) {
                        JSONObject x = all.optJSONObject(i), m = x == null || ms == null ? null : ms.optJSONObject(x.optString("id"));
                        JSONArray L = m == null ? null : m.optJSONArray("labelIds");
                        for (int j = 0; L != null && j < L.length(); j++) if ("UNREAD".equals(L.optString(j))) { un.put(x); break; }
                    }
                    try { return new Sites.Reply(f.optInt("unreadStatus", f.optInt("status", 200)), un.length() == 0 ? "{\"resultSizeEstimate\":0}" : new JSONObject().put("messages", un).put("resultSizeEstimate", un.length()).toString()); }
                    catch (JSONException e) { return new Sites.Reply(500, ""); }
                }
                if (url.contains("/messages?")) return new Sites.Reply(f.optInt("status", 200), f.optJSONObject("list") == null ? f.optString("body", "") : f.optJSONObject("list").toString());
                String id = url.replaceAll(".*/messages/([^?]+).*", "$1");
                JSONObject m = f.optJSONObject("msgs") == null ? null : f.optJSONObject("msgs").optJSONObject(id);
                return m == null ? new Sites.Reply(404, "") : new Sites.Reply(200, m.toString());
            }, email);
            EventsWidget.updateAll(c);
            return state(c).put("ran", out).put("asked", asked).toString();
        } catch (JSONException e) { return "{\"ran\":\"bad test\"}"; }
    }

    private static String clip(String s, int n) { s = s.replaceAll("\\s+", " ").trim(); return s.length() > n ? s.substring(0, n - 1) + "…" : s; }
}

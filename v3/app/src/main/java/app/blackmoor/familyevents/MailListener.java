package app.blackmoor.familyevents;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Parcelable;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 2.12: THE WIDGET'S EMAIL (23 Dec 08:29: "the most recent 1-3 emails ... on the widget", with a privacy shutter). No sign-in:
 * with Notification access turned on for this app, it reads the new-mail alerts of the one email app he picks (Gmail unless he picks
 * another), and of the one account he picks if he has more than one. It keeps only who it's from, the subject and when, for the
 * newest three, sealed on the phone (Sealed, "mail"); never the email's words, never sent anywhere. Every other app's alerts are
 * ignored. A tap on an email on the widget opens that email through the alert's own link while the phone still has it (MailOpen),
 * else the email app. Turning it off in Settings forgets what was kept.
 *
 * 2.12.3 (23 Dec 15:44: "the email on the widget STILL does not work, I've gotten multiple emails and they never show"):
 * every step that could fail did so without a word, so there was no way to tell from his phone which one did. Now:
 * - THE CHECK (Settings, The widget's email, Check it; `check`): whether Android has it listening and since when, how many alerts
 *   from any app it has seen since (a count only), and for each of his email app's alerts its shape and what became of it (kept, or
 *   why not). Never who an email is from, its subject or its words. With a test alert from this app (`test`) shaped like an email
 *   app's, run through the same steps to the widget.
 * - LISTENING AGAIN (`relisten`): Android can stop a listener (an update, the app stopped) and not start it again; the app asks it to
 *   when it opens and finds it not listening, and the check's Restart turns it off and on if asking isn't enough.
 * - MORE SHAPES: the sender from the title, else the big title or the conversation's; the subject from the text, else the long
 *   text's first line, a list's first line or the last message; a group's summary taken only when it stands alone.
 * - KEPT IN MEMORY TOO (`mem`): if this phone can't save them sealed, the widget still shows them while the app runs, and the check
 *   says saving failed and why.
 */
public class MailListener extends NotificationListenerService {
    static final String GMAIL = "com.google.android.gm";
    private static final int KEEP = 3, LOG = 10, TESTID = 7731;
    /** 2.12.3: marks the check's test alert, the one alert of this app's own it takes */
    static final String TEST = "app.blackmoor.familyevents.MAILTEST", TESTCH = "mailcheck";
    /** The alerts' own links (opening that one email), while the app is running; never written anywhere */
    static final Map<String, PendingIntent> LINKS = new LinkedHashMap<String, PendingIntent>(16, .75f, true) {
        @Override protected boolean removeEldestEntry(Map.Entry<String, PendingIntent> e) { return size() > 12; }
    };

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("mail", Context.MODE_PRIVATE); }
    /** 2.12.3: what the check shows of the past: when it began and stopped listening, and the last alerts of his email app (their
     *  shape and what became of them, never their words) */
    static SharedPreferences diag(Context c) { return c.getSharedPreferences("maildiag", Context.MODE_PRIVATE); }
    static boolean on(Context c) { return prefs(c).getBoolean("on", false); }
    static String app(Context c) { String p = Taps.get(c, "mail"); return p.isEmpty() || "app".equals(p) ? GMAIL : p; }

    /** Whether Android lets this app read alerts (Settings, Notification access) */
    static boolean allowed(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        return nm != null && nm.isNotificationListenerAccessGranted(new ComponentName(c, MailListener.class));
    }

    /** The running listener, so a change in Settings (another account) can read what's showing again; null while Android has it
     *  stopped, which the check shows */
    private static volatile MailListener live;
    static boolean listening() { return live != null; }
    /** 2.12.3: alerts from every app since it began listening, and the last one's time: counts only, for the check */
    private static volatile int any;
    private static volatile long anyAt;
    /** 2.12.3: the newest three as last kept, in memory too (see above) */
    private static volatile String mem;

    @Override public void onListenerConnected() {
        live = this; any = 0; anyAt = 0;
        diag(this).edit().putLong("conn", System.currentTimeMillis()).apply();
        seed();
    }
    @Override public void onListenerDisconnected() { if (live == this) live = null; diag(this).edit().putLong("disc", System.currentTimeMillis()).apply(); }
    @Override public void onDestroy() { if (live == this) live = null; super.onDestroy(); }

    private void seed() {
        if (!on(this) || GmailSync.signedIn(this)) return;   // 2.13: signed in to Gmail, its own list is the widget's
        try { StatusBarNotification[] all = getActiveNotifications(); if (all != null) for (StatusBarNotification n : all) take(this, n, false); }
        catch (RuntimeException ignored) { }
        EventsWidget.updateAll(this);
    }

    /** 2.12.1: an email's own link, from its alert while the phone still shows it (the kept links go when the app is closed) */
    static PendingIntent linkOf(String key) {
        MailListener m = live; if (m == null) return null;
        try {
            StatusBarNotification[] a = m.getActiveNotifications(new String[]{ key });
            return a != null && a.length > 0 && a[0] != null && a[0].getNotification() != null ? a[0].getNotification().contentIntent : null;
        } catch (RuntimeException e) { return null; }
    }

    /** 3.3: an email from Gmail itself on the widget (GmailSync, "gm:<id>"): the link of Gmail's own alert for it (the same sender and
     *  subject) while the phone still shows one, which opens that email; else null. Gmail's app has no documented link to one email, and
     *  hands mail.google.com links to its inbox, so this is the one way to open it there. Needs Notification access, as the alerts do. */
    static PendingIntent gmailLink(Context c, String key) {
        MailListener m = live; if (m == null || key == null || !key.startsWith("gm:")) return null;
        JSONObject it = null; JSONArray items = state(c).optJSONArray("items");
        for (int i = 0; items != null && i < items.length() && it == null; i++) { JSONObject o = items.optJSONObject(i); if (o != null && key.equals(o.optString("k"))) it = o; }
        if (it == null) return null;
        try {
            StatusBarNotification[] all = m.getActiveNotifications();
            if (all != null) for (StatusBarNotification n : all) {
                Notification x = n == null ? null : n.getNotification();
                if (x == null || x.extras == null || x.contentIntent == null || !GMAIL.equals(n.getPackageName()) || (x.flags & Notification.FLAG_GROUP_SUMMARY) != 0) continue;
                CharSequence from = first(x.extras, Notification.EXTRA_TITLE, Notification.EXTRA_TITLE_BIG, Notification.EXTRA_CONVERSATION_TITLE), subj = textOf(x.extras, x.extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES));
                if (from != null && subj != null && clip(from.toString(), 60).equals(it.optString("f")) && clip(firstLine(subj.toString()), 120).equals(it.optString("s"))) return x.contentIntent;
            }
        } catch (RuntimeException e) { return null; }
        return null;
    }

    /** Settings changed the account or the app: start over from the alerts showing now */
    static void reseed() { MailListener m = live; if (m != null) m.seed(); }

    @Override public void onNotificationPosted(StatusBarNotification n) {
        any++; anyAt = System.currentTimeMillis();
        // 2.13: signed in to Gmail, the widget shows Gmail's own list (GmailSync); an alert from Gmail only says to check it now.
        // The check's test alert (this app's own) still goes through, so the test works either way.
        if (GmailSync.signedIn(this) && n != null && !getPackageName().equals(n.getPackageName())) { if (on(this) && GMAIL.equals(n.getPackageName())) GmailSync.soon(this); return; }
        if (on(this) && take(this, n, true)) EventsWidget.updateAll(this);
    }

    /** 2.13: Gmail's own newest (GmailSync) take the place of the alerts' emails */
    static synchronized void putGmail(Context c, JSONArray items) {
        try { JSONObject st = state(c); st.put("items", items); save(c, st); } catch (JSONException ignored) { }
    }
    /** 2.13: signed out of Gmail: its emails go (any the alerts brought stay) */
    static synchronized void dropGmail(Context c) {
        try {
            JSONObject st = state(c); JSONArray was = st.optJSONArray("items"), now = new JSONArray();
            for (int i = 0; was != null && i < was.length(); i++) { JSONObject o = was.optJSONObject(i); if (o != null && !o.optBoolean("g")) now.put(o); }
            st.put("items", now); save(c, st);
        } catch (JSONException ignored) { }
    }

    /** One alert: kept when it's a new email from his email app (and his account), or the check's test. True when the newest three
     *  changed. 2.12.3: each alert of his email app is noted for the check, with what became of it. */
    static synchronized boolean take(Context c, StatusBarNotification n, boolean fresh) {
        if (n == null) return false;
        Notification x = n.getNotification();
        Bundle e = x == null ? null : x.extras;
        boolean test = c.getPackageName().equals(n.getPackageName()) && e != null && e.getBoolean(TEST, false);
        if (!test && !app(c).equals(n.getPackageName())) return false;
        String h = Integer.toHexString(n.getKey().hashCode());
        if (x == null || e == null) { note(c, h, "nothing in it", "empty", fresh); return false; }
        String shape = shapeOf(x, e);
        if ((x.flags & Notification.FLAG_ONGOING_EVENT) != 0) { note(c, h, shape, "ongoing", fresh); return false; }
        if (Notification.CATEGORY_CALL.equals(x.category)) { note(c, h, shape, "call", fresh); return false; }   // a call (Gmail has Meet in it)
        CharSequence[] lines = e.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
        if ((x.flags & Notification.FLAG_GROUP_SUMMARY) != 0 && (lines != null || others(n))) { note(c, h, shape, "summary", fresh); return false; }   // its emails come one by one too
        CharSequence from = first(e, Notification.EXTRA_TITLE, Notification.EXTRA_TITLE_BIG, Notification.EXTRA_CONVERSATION_TITLE), subj = textOf(e, lines);
        if (from == null || from.toString().trim().isEmpty()) { note(c, h, shape, "nosender", fresh); return false; }
        String s = subj == null ? "" : firstLine(subj.toString());
        CharSequence sub = e.getCharSequence(Notification.EXTRA_SUB_TEXT);
        String acct = sub == null || test ? "" : clip(sub.toString(), 80), want = prefs(c).getString("acct", "");
        if (!test && !want.isEmpty() && !want.equalsIgnoreCase(acct)) { seen(c, acct); note(c, h, shape, "account", fresh); return false; }
        if (x.contentIntent != null) synchronized (LINKS) { LINKS.put(n.getKey(), x.contentIntent); }
        try {
            JSONObject st = state(c);
            JSONArray was = st.optJSONArray("items"), now = new JSONArray();
            String f = clip(from.toString(), 60), sj = s.isEmpty() ? "(no subject)" : clip(s, 120);
            // 3.3: when it came, by the alert's own time when it has one (an alert the app posts again keeps it, so the light behind the
            // shutter doesn't come on again); and "got", when this app first saw that email, kept as the alert comes again
            long got = n.getPostTime();
            for (int i = 0; was != null && i < was.length(); i++) {
                JSONObject o = was.optJSONObject(i);
                if (o == null || !(n.getKey().equals(o.optString("k")) || f.equals(o.optString("f")) && sj.equals(o.optString("s")))) continue;
                long og = o.has("got") ? o.optLong("got") : o.optLong("at");   // kept before 3.3: its "at" was when it came
                if (og > 0 && og < got) got = og;
            }
            JSONObject it = new JSONObject().put("k", n.getKey()).put("f", f).put("s", sj).put("a", acct).put("at", x.when > 0 ? x.when : n.getPostTime()).put("got", got);
            if (test) it.put("t", true);
            now.put(it);
            for (int i = 0; was != null && i < was.length() && now.length() < KEEP; i++) {
                JSONObject o = was.optJSONObject(i);
                if (o == null || n.getKey().equals(o.optString("k"))) continue;
                if (f.equals(o.optString("f")) && sj.equals(o.optString("s"))) continue;   // the same email again (a lone summary, then its own alert)
                if (!test && fresh && o.optBoolean("t")) continue;   // a new real email takes the test's place (reading them again doesn't)
                now.put(o);
            }
            boolean changed = was == null || !now.toString().equals(was.toString());
            if (!fresh && was != null) {   // already showing when the app started listening: keep the order by when each came
                java.util.List<JSONObject> L = new java.util.ArrayList<>();
                for (int i = 0; i < now.length(); i++) L.add(now.optJSONObject(i));
                L.sort((a, b) -> Long.compare(b.optLong("at"), a.optLong("at")));
                now = new JSONArray(); for (JSONObject o : L) now.put(o);
                changed = !now.toString().equals(was.toString());
            }
            st.put("items", now);
            if (!acct.isEmpty()) addAcct(st, acct);
            boolean saved = save(c, st);
            note(c, h, shape, test ? (saved ? "test" : "test-nosave") : saved ? "kept" : "nosave", fresh);
            return changed;
        } catch (JSONException ex) { note(c, h, shape, "error", fresh); return false; }
    }

    /** 2.12.3: whether a summary has its own alerts showing beside it (when it can't tell, it says yes: a summary stays one) */
    private static boolean others(StatusBarNotification n) {
        MailListener m = live; if (m == null) return true;
        try {
            StatusBarNotification[] all = m.getActiveNotifications();
            if (all != null) for (StatusBarNotification o : all)
                if (o != null && n.getPackageName().equals(o.getPackageName()) && !n.getKey().equals(o.getKey()) && n.getGroupKey().equals(o.getGroupKey())) return true;
        } catch (RuntimeException ex) { return true; }
        return false;
    }

    private static CharSequence first(Bundle e, String... keys) {
        for (String k : keys) { CharSequence v = e.getCharSequence(k); if (v != null && v.toString().trim().length() > 0) return v; }
        return null;
    }

    /** The subject: the text, else the long text (its first line), a list's first line, or the last message */
    @SuppressWarnings("deprecation")
    private static CharSequence textOf(Bundle e, CharSequence[] lines) {
        CharSequence t = first(e, Notification.EXTRA_TEXT, Notification.EXTRA_BIG_TEXT);
        if (t != null) return t;
        if (lines != null) for (CharSequence l : lines) if (l != null && l.toString().trim().length() > 0) return l;
        Parcelable[] ms = e.getParcelableArray(Notification.EXTRA_MESSAGES);
        if (ms != null && ms.length > 0 && ms[ms.length - 1] instanceof Bundle) return ((Bundle) ms[ms.length - 1]).getCharSequence("text");
        return null;
    }

    /** 2.12.3: an alert's shape for the check: its style and which parts it has, never what they say */
    @SuppressWarnings("deprecation")
    private static String shapeOf(Notification x, Bundle e) {
        String t = e.getString(Notification.EXTRA_TEMPLATE, "");
        StringBuilder b = new StringBuilder(t.isEmpty() ? "plain" : t.substring(Math.max(t.lastIndexOf('$'), t.lastIndexOf('.')) + 1));
        String[][] F = { { Notification.EXTRA_TITLE, "title" }, { Notification.EXTRA_TEXT, "text" }, { Notification.EXTRA_SUB_TEXT, "account line" },
                { Notification.EXTRA_BIG_TEXT, "long text" }, { Notification.EXTRA_TEXT_LINES, "list" }, { Notification.EXTRA_MESSAGES, "messages" } };
        String sep = ": ";
        for (String[] f : F) if (e.get(f[0]) != null) { b.append(sep).append(f[1]); sep = ", "; }
        if ((x.flags & Notification.FLAG_GROUP_SUMMARY) != 0) b.append(" · a summary");
        else if (x.getGroup() != null) b.append(" · in a group");
        if (x.category != null) b.append(" · marked ").append(x.category);
        return b.toString();
    }

    /** 2.12.3: one of his email app's alerts, for the check: when, its shape, and what became of it; h is a short hash of its key.
     *  Newest first. An alert read again (the check reads those showing; Android starting the listener reads them all) adds nothing
     *  if it's there already with the same fate; one posted again (fresh: the app updated it, or a new test) moves to the top. */
    private static void note(Context c, String h, String shape, String why, boolean fresh) {
        SharedPreferences d = diag(c);
        try {
            JSONArray was = new JSONArray(d.getString("log", "[]")), now = new JSONArray().put(new JSONObject().put("at", System.currentTimeMillis()).put("why", why).put("shape", shape).put("h", h));
            boolean there = false;
            for (int i = 0; i < was.length(); i++) { JSONObject o = was.optJSONObject(i); if (o != null && h.equals(o.optString("h")) && why.equals(o.optString("why"))) there = true; }
            if (there && !fresh) return;
            for (int i = 0; i < was.length() && now.length() < LOG; i++) { JSONObject o = was.optJSONObject(i); if (o == null || h.equals(o.optString("h")) && why.equals(o.optString("why"))) continue; now.put(o); }
            d.edit().putString("log", now.toString()).putInt("mine", d.getInt("mine", 0) + (there ? 0 : 1)).apply();
        } catch (JSONException ignored) { }
    }

    private static void seen(Context c, String acct) {
        if (acct.isEmpty()) return;
        try { JSONObject st = state(c); if (addAcct(st, acct)) save(c, st); } catch (JSONException ignored) { }
    }

    private static boolean addAcct(JSONObject st, String acct) throws JSONException {
        JSONArray a = st.optJSONArray("accts"); if (a == null) { a = new JSONArray(); st.put("accts", a); }
        for (int i = 0; i < a.length(); i++) if (acct.equalsIgnoreCase(a.optString(i))) return false;
        if (a.length() < 6) { a.put(acct); return true; }
        return false;
    }

    /** Kept: in memory, and sealed on the phone. False when the sealed copy couldn't be written (the check says why). */
    private static boolean save(Context c, JSONObject st) { String t = st.toString(); mem = t; return Sealed.write(c, "mail", t); }

    /** What's kept: {items: [{k, f (from), s (subject), a (account), at, got (3.3: when first seen), t (the check's test)}], accts: [...]} */
    static JSONObject state(Context c) {
        String s = mem;
        if (s == null) { s = Sealed.read(c, "mail"); if ("!".equals(s)) s = ""; mem = s; }
        try { return s.isEmpty() ? new JSONObject() : new JSONObject(s); } catch (JSONException e) { return new JSONObject(); }
    }

    /** Settings: off forgets everything kept; a new email app or account starts over (keeping the list of accounts to pick from).
     *  3.3: off forgets Gmail's too (its sealed copy, up to fifteen senders and subjects) and stops its checks; the sign-in stays, so
     *  turning it on again needs nothing more. "on" goes off first, so a Gmail check that's running keeps nothing (GmailSync.run). */
    static synchronized void forget(Context c) {
        prefs(c).edit().putBoolean("on", false).apply();
        mem = ""; Sealed.write(c, "mail", ""); Sealed.write(c, "gmcache", ""); GmailSync.stop(c);
        synchronized (LINKS) { LINKS.clear(); }
        diag(c).edit().remove("log").remove("mine").apply();
    }
    static void restart(Context c) {
        JSONArray a = state(c).optJSONArray("accts");
        String t = "";
        try { t = a == null ? "" : new JSONObject().put("accts", a).toString(); } catch (JSONException ignored) { }
        mem = t; Sealed.write(c, "mail", t);
        synchronized (LINKS) { LINKS.clear(); }
        reseed();
    }

    /** 2.12.3: Android listening again. Asked when the app opens and it isn't; the check's Restart (hard) then turns the listener off
     *  and on if asking didn't start it within a few seconds, which makes Android start it again (Notification access stays on). */
    static void relisten(Context c, boolean hard) {
        ComponentName cn = new ComponentName(c, MailListener.class);
        try { requestRebind(cn); } catch (RuntimeException ignored) { }
        if (!hard) return;
        Context a = c.getApplicationContext();
        new Thread(() -> {
            try { Thread.sleep(2500); } catch (InterruptedException ignored) { }
            if (live != null) return;
            PackageManager pm = a.getPackageManager();
            try {
                pm.setComponentEnabledSetting(cn, PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
                Thread.sleep(400);
                pm.setComponentEnabledSetting(cn, PackageManager.COMPONENT_ENABLED_STATE_DEFAULT, PackageManager.DONT_KILL_APP);
                Thread.sleep(400);
                requestRebind(cn);
            } catch (RuntimeException | InterruptedException ignored) { }
        }).start();
    }

    /** 2.12.3: the phone test stops the listener the way Android can, to check that Restart listening starts it again */
    static void unbind() { MailListener m = live; if (m != null) try { m.requestUnbind(); } catch (RuntimeException ignored) { } }

    /** 2.12.3: the check's test: an alert from this app shaped like an email app's (Gmail's: a sender, a subject, a longer text, an
     *  account line), taken by the listener like an email and put on the widget, marked as the test (gone when a real email comes,
     *  or with Remove the test). When this app can't post alerts, the test is put in directly: that checks saving and the widget,
     *  not the listening, and says so. */
    static String test(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        boolean can = nm != null && nm.areNotificationsEnabled() && (Build.VERSION.SDK_INT < 33 || c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED);
        if (can && nm.getNotificationChannel(TESTCH) != null && nm.getNotificationChannel(TESTCH).getImportance() == NotificationManager.IMPORTANCE_NONE) can = false;
        if (!can) {
            try {
                JSONObject st = state(c);
                JSONArray was = st.optJSONArray("items"), now = new JSONArray().put(new JSONObject().put("k", "fe-test").put("f", "Test email").put("s", "If you see this on the widget, it can show your emails").put("a", "").put("at", System.currentTimeMillis()).put("t", true));
                for (int i = 0; was != null && i < was.length() && now.length() < KEEP; i++) { JSONObject o = was.optJSONObject(i); if (o != null && !o.optBoolean("t")) now.put(o); }
                st.put("items", now);
                note(c, "fe-test", "put in by the check", save(c, st) ? "test" : "test-nosave", true);
            } catch (JSONException ignored) { }
            EventsWidget.updateAll(c);
            return "direct";
        }
        if (nm.getNotificationChannel(TESTCH) == null) {
            NotificationChannel ch = new NotificationChannel(TESTCH, c.getString(R.string.mail_check_channel), NotificationManager.IMPORTANCE_LOW);
            ch.setDescription(c.getString(R.string.mail_check_channel_desc));
            nm.createNotificationChannel(ch);
        }
        Bundle mark = new Bundle(); mark.putBoolean(TEST, true);
        String text = "If you see this on the widget, it can show your emails";
        nm.notify(TESTID, new Notification.Builder(c, TESTCH).setSmallIcon(R.drawable.wi_mail).setContentTitle("Test email").setContentText(text)
                .setSubText("Family Events check").setStyle(new Notification.BigTextStyle().bigText(text + "\nThe check sent this. It goes away by itself."))
                .setAutoCancel(true).setTimeoutAfter(120_000).addExtras(mark).build());
        return "posted";
    }

    /** 2.12.3: the check's Remove the test: its alert and its place on the widget */
    static void testClear(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm != null) nm.cancel(TESTID);
        synchronized (MailListener.class) {
            try {
                JSONObject st = state(c); JSONArray was = st.optJSONArray("items"), now = new JSONArray();
                boolean had = false;
                for (int i = 0; was != null && i < was.length(); i++) { JSONObject o = was.optJSONObject(i); if (o == null) continue; if (o.optBoolean("t")) had = true; else now.put(o); }
                if (had) { st.put("items", now); save(c, st); }
            } catch (JSONException ignored) { }
        }
        EventsWidget.updateAll(c);
    }

    /** 2.12.3: THE CHECK, as it is now: on, Android's OK, listening (and since when, or when it stopped), alerts from any app since, his
     *  email app's alerts showing now (read again, so any it missed are taken) and the last ones' shapes and fates, how many are kept,
     *  whether saving works on this phone (a small test file, sealed and opened again), and whether this app can post its test alert */
    static JSONObject check(Context c) {
        JSONObject o = new JSONObject();
        try {
            SharedPreferences d = diag(c);
            boolean on = on(c), ok = allowed(c), lis = live != null;
            o.put("on", on).put("access", ok).put("listening", lis).put("conn", d.getLong("conn", 0)).put("disc", d.getLong("disc", 0))
                    .put("any", lis ? any : 0).put("anyAt", lis ? anyAt : 0).put("mine", d.getInt("mine", 0)).put("app", app(c));
            boolean inst; try { c.getPackageManager().getPackageInfo(app(c), 0); inst = true; } catch (PackageManager.NameNotFoundException ex) { inst = false; }
            o.put("installed", inst);
            int shown = -1;
            MailListener m = live;
            if (on && m != null) {
                shown = 0; boolean any2 = false, gm = GmailSync.signedIn(c);   // 2.13: signed in to Gmail, they're only counted (Gmail's own list is the widget's)
                try {
                    StatusBarNotification[] all = m.getActiveNotifications();
                    if (all != null) for (StatusBarNotification n : all) if (n != null && app(c).equals(n.getPackageName())) { shown++; if (!gm) any2 |= take(c, n, false); }
                } catch (RuntimeException ex) { shown = -1; }
                if (any2) EventsWidget.updateAll(c);
            }
            o.put("shown", shown);
            o.put("log", new JSONArray(d.getString("log", "[]")));
            JSONArray items = state(c).optJSONArray("items");
            int kept = 0; boolean testIn = false;
            for (int i = 0; items != null && i < items.length(); i++) { JSONObject it = items.optJSONObject(i); if (it == null) continue; if (it.optBoolean("t")) testIn = true; else kept++; }
            o.put("count", kept).put("testIn", testIn);
            String probe = "ok " + System.nanoTime();
            boolean wrote = Sealed.write(c, "probe", probe), back = wrote && probe.equals(Sealed.read(c, "probe"));
            Sealed.write(c, "probe", "");
            o.put("saveOk", back).put("saveErr", back ? "" : Sealed.lastError());
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            o.put("canPost", nm != null && nm.areNotificationsEnabled() && (Build.VERSION.SDK_INT < 33 || c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED));
            android.app.ActivityManager am = c.getSystemService(android.app.ActivityManager.class);
            o.put("bgLimited", am != null && am.isBackgroundRestricted());
            o.put("gmail", GmailSync.state(c));   // 2.13: signed in to Gmail, and how its last check went
            o.put("online", online(c));
        } catch (JSONException ignored) { }
        return o;
    }

    /** 2.13: whether the phone has a working connection right now (for the check's words when Gmail can't be reached) */
    private static boolean online(Context c) {
        android.net.ConnectivityManager cm = c.getSystemService(android.net.ConnectivityManager.class);
        android.net.NetworkCapabilities nc = cm == null ? null : cm.getNetworkCapabilities(cm.getActiveNetwork());
        return nc != null && nc.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }

    private static String firstLine(String s) { int i = s.indexOf('\n'); return (i < 0 ? s : s.substring(0, i)).trim(); }
    private static String clip(String s, int n) { s = s.replaceAll("\\s+", " ").trim(); return s.length() > n ? s.substring(0, n - 1) + "…" : s; }
}

package app.blackmoor.familyevents;

import android.app.Notification;
import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 2.12: THE WIDGET'S EMAIL (Brian, 23 Dec 08:29: "the most recent 1-3 emails ... on the widget", with a privacy shutter). No sign-in:
 * with Notification access turned on for this app, it reads the new-mail alerts of the one email app he picks (Gmail unless he picks
 * another), and of the one account he picks if he has more than one. It keeps only who it's from, the subject and when, for the
 * newest three, sealed on the phone (Sealed, "mail"); never the email's words, never sent anywhere. Every other app's alerts are
 * ignored. A tap on an email on the widget opens that email through the alert's own link while the phone still has it (MailOpen),
 * else the email app. Turning it off in Settings forgets what was kept.
 */
public class MailListener extends NotificationListenerService {
    static final String GMAIL = "com.google.android.gm";
    private static final int KEEP = 3;
    /** The alerts' own links (opening that one email), while the app is running; never written anywhere */
    static final Map<String, PendingIntent> LINKS = new LinkedHashMap<String, PendingIntent>(16, .75f, true) {
        @Override protected boolean removeEldestEntry(Map.Entry<String, PendingIntent> e) { return size() > 12; }
    };

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("mail", Context.MODE_PRIVATE); }
    static boolean on(Context c) { return prefs(c).getBoolean("on", false); }
    static String app(Context c) { String p = Taps.get(c, "mail"); return p.isEmpty() || "app".equals(p) ? GMAIL : p; }

    /** Whether Android lets this app read alerts (Settings, Notification access) */
    static boolean allowed(Context c) {
        android.app.NotificationManager nm = c.getSystemService(android.app.NotificationManager.class);
        return nm != null && nm.isNotificationListenerAccessGranted(new ComponentName(c, MailListener.class));
    }

    /** The running listener, so a change in Settings (another account) can read what's showing again */
    private static volatile MailListener live;

    @Override public void onListenerConnected() { live = this; seed(); }
    @Override public void onListenerDisconnected() { if (live == this) live = null; }

    private void seed() {
        if (!on(this)) return;
        try { StatusBarNotification[] all = getActiveNotifications(); if (all != null) for (StatusBarNotification n : all) take(this, n, false); }
        catch (RuntimeException ignored) { }
        EventsWidget.updateAll(this);
    }

    /** 2.12.1: an email's own link, from its alert while the phone still shows it (the kept links go when the app is closed) */
    static android.app.PendingIntent linkOf(String key) {
        MailListener m = live; if (m == null) return null;
        try {
            StatusBarNotification[] a = m.getActiveNotifications(new String[]{ key });
            return a != null && a.length > 0 && a[0] != null && a[0].getNotification() != null ? a[0].getNotification().contentIntent : null;
        } catch (RuntimeException e) { return null; }
    }

    /** Settings changed the account or the app: start over from the alerts showing now */
    static void reseed() { MailListener m = live; if (m != null) m.seed(); }

    @Override public void onNotificationPosted(StatusBarNotification n) {
        if (on(this) && take(this, n, true)) EventsWidget.updateAll(this);
    }

    /** One alert: kept when it's a new email from his email app (and his account). True when the newest three changed. */
    static synchronized boolean take(Context c, StatusBarNotification n, boolean fresh) {
        if (n == null || !app(c).equals(n.getPackageName())) return false;
        Notification x = n.getNotification();
        if (x == null || (x.flags & Notification.FLAG_GROUP_SUMMARY) != 0 || (x.flags & Notification.FLAG_ONGOING_EVENT) != 0) return false;
        Bundle e = x.extras; if (e == null) return false;
        CharSequence from = e.getCharSequence(Notification.EXTRA_TITLE), subj = e.getCharSequence(Notification.EXTRA_TEXT);
        if (from == null || subj == null || from.length() == 0) return false;
        CharSequence sub = e.getCharSequence(Notification.EXTRA_SUB_TEXT);
        String acct = sub == null ? "" : clip(sub.toString(), 80), want = prefs(c).getString("acct", "");
        if (!want.isEmpty() && !want.equalsIgnoreCase(acct)) { seen(c, acct); return false; }
        if (x.contentIntent != null) synchronized (LINKS) { LINKS.put(n.getKey(), x.contentIntent); }
        try {
            JSONObject st = state(c);
            JSONArray was = st.optJSONArray("items"), now = new JSONArray();
            JSONObject it = new JSONObject().put("k", n.getKey()).put("f", clip(from.toString(), 60)).put("s", clip(firstLine(subj.toString()), 120)).put("a", acct).put("at", n.getPostTime());
            now.put(it);
            for (int i = 0; was != null && i < was.length() && now.length() < KEEP; i++) { JSONObject o = was.optJSONObject(i); if (o != null && !n.getKey().equals(o.optString("k"))) now.put(o); }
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
            Sealed.write(c, "mail", st.toString());
            return changed;
        } catch (JSONException ex) { return false; }
    }

    private static void seen(Context c, String acct) {
        if (acct.isEmpty()) return;
        try { JSONObject st = state(c); if (addAcct(st, acct)) Sealed.write(c, "mail", st.toString()); } catch (JSONException ignored) { }
    }

    private static boolean addAcct(JSONObject st, String acct) throws JSONException {
        JSONArray a = st.optJSONArray("accts"); if (a == null) { a = new JSONArray(); st.put("accts", a); }
        for (int i = 0; i < a.length(); i++) if (acct.equalsIgnoreCase(a.optString(i))) return false;
        if (a.length() < 6) { a.put(acct); return true; }
        return false;
    }

    /** What's kept: {items: [{k, f (from), s (subject), a (account), at}], accts: [...]} */
    static JSONObject state(Context c) {
        String s = Sealed.read(c, "mail");
        try { return s.isEmpty() || "!".equals(s) ? new JSONObject() : new JSONObject(s); } catch (JSONException e) { return new JSONObject(); }
    }

    /** Settings: off forgets everything kept; a new email app or account starts over (keeping the list of accounts to pick from) */
    static void forget(Context c) { Sealed.write(c, "mail", ""); synchronized (LINKS) { LINKS.clear(); } }
    static void restart(Context c) {
        JSONArray a = state(c).optJSONArray("accts");
        try { Sealed.write(c, "mail", a == null ? "" : new JSONObject().put("accts", a).toString()); } catch (JSONException e) { Sealed.write(c, "mail", ""); }
        synchronized (LINKS) { LINKS.clear(); }
        reseed();
    }

    private static String firstLine(String s) { int i = s.indexOf('\n'); return (i < 0 ? s : s.substring(0, i)).trim(); }
    private static String clip(String s, int n) { s = s.replaceAll("\\s+", " ").trim(); return s.length() > n ? s.substring(0, n - 1) + "…" : s; }
}

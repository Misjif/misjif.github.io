package app.blackmoor.familyevents;

import android.Manifest;
import android.accounts.Account;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Events;
import android.provider.CalendarContract.Reminders;
import android.util.Log;

import org.json.JSONObject;

import java.util.Calendar;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.TimeZone;

/**
 * 1.16: a plan goes into his own calendar (his Google account's main one) the moment he commits to it, and comes off again with
 * "Not going after all". The app remembers which entries are its own: its own reading of his calendar skips them (they are the
 * plans themselves, not other things in his day), and it never deletes anything else.
 */
final class CalWrite {
    private static final String TAG = "CalWrite", PREFS = "calwrite";

    static boolean allowed(Context c) {
        return c.checkSelfPermission(Manifest.permission.WRITE_CALENDAR) == PackageManager.PERMISSION_GRANTED
                && c.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED;
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** The entries the app put in his calendar (event ids). */
    static Set<String> ours(Context c) { return prefs(c).getStringSet("ids", Collections.emptySet()); }

    /** The line on each of its own entries (Sites.read also skips by it): a calendar that won't take the app's own fields leaves only this.
     *  First until 3.5; since then under "Leave at 10:45." (valuesOf) */
    static final String MARK = "Planned in Lexington Family Events";

    /** 3.5: whether an entry's notes have the app's line: first (before 3.5), or under "Leave at …" (and kept if a calendar turns the
     *  notes into HTML). Sites.read should skip by this too, not by the line being first */
    static boolean marked(String notes) { return notes != null && notes.contains(MARK); }

    /** Whether a row is really one of its own: the app's name on it, or its line. A kept id alone isn't enough: ids are given out again
     *  once Calendar Storage is cleared, and one could then be an entry of his own, which the app must never change or delete. */
    private static boolean mine(Context c, Cursor k, int pkg, int about) {
        return c.getPackageName().equals(k.getString(pkg)) || (!k.isNull(about) && marked(k.getString(about)));
    }

    /** An id that isn't one of its own entries any more: forgotten, and its row left as it is. */
    private static void forget(Context c, long id) {
        Set<String> s = new HashSet<>(ours(c)); s.remove(String.valueOf(id)); prefs(c).edit().putStringSet("ids", s).remove("in:" + id).apply();
    }

    private static final String WRITABLE = Calendars.VISIBLE + "=1 AND " + Calendars.CALENDAR_ACCESS_LEVEL + ">=" + Calendars.CAL_ACCESS_CONTRIBUTOR;

    /** His main calendar: the one he picked in Settings (2.12) while it's still there, else a Google account's own (primary) calendar,
     *  else any calendar of his he can add to. -1 if none. 2.12: in a steady order (by id), so with two Google accounts on the phone
     *  plans always go to the same one. */
    static long target(Context c) {
        long picked = prefs(c).getLong("cal", -1);
        String[] cols = {Calendars._ID, Calendars.ACCOUNT_TYPE, Calendars.IS_PRIMARY, Calendars.ACCOUNT_NAME, Calendars.OWNER_ACCOUNT};
        long best = -1; int top = -1;
        try (Cursor k = c.getContentResolver().query(Calendars.CONTENT_URI, cols, WRITABLE, null, Calendars._ID + " ASC")) {
            while (k != null && k.moveToNext()) {
                if (k.getLong(0) == picked) return picked;
                String type = k.getString(1), name = k.getString(3), owner = k.getString(4);
                int s = ("com.google".equals(type) ? 4 : 0) + (!k.isNull(2) && k.getInt(2) == 1 ? 2 : 0) + (name != null && name.equals(owner) ? 1 : 0);
                if (s > top) { top = s; best = k.getLong(0); }
            }
        } catch (RuntimeException e) { Log.w(TAG, "no calendars: " + e); }
        return best;
    }

    /** 2.12: the calendars plans can go into, for Settings: [{id, name, acct, on (the one they go into now)}] */
    static String list(Context c) {
        org.json.JSONArray out = new org.json.JSONArray();
        long now = target(c);
        try (Cursor k = c.getContentResolver().query(Calendars.CONTENT_URI, new String[]{Calendars._ID, Calendars.CALENDAR_DISPLAY_NAME, Calendars.ACCOUNT_NAME, Calendars.ACCOUNT_TYPE}, WRITABLE, null, Calendars._ID + " ASC")) {
            while (k != null && k.moveToNext()) {
                String type = k.getString(3), acct = k.getString(2);
                out.put(new JSONObject().put("id", k.getLong(0)).put("name", k.isNull(1) ? "" : k.getString(1))
                        .put("acct", CalendarContract.ACCOUNT_TYPE_LOCAL.equals(type) ? "This phone only" : acct == null ? "" : acct).put("on", k.getLong(0) == now));
            }
        } catch (RuntimeException | org.json.JSONException e) { Log.w(TAG, "list: " + e); }
        return out.toString();
    }

    /** 2.12: his pick of calendar for plans (from the list above) */
    static boolean pick(Context c, long id) {
        try (Cursor k = c.getContentResolver().query(ContentUris.withAppendedId(Calendars.CONTENT_URI, id), new String[]{Calendars._ID}, WRITABLE, null, null)) {
            if (k == null || !k.moveToFirst()) return false;
        } catch (RuntimeException e) { return false; }
        prefs(c).edit().putLong("cal", id).apply();
        return true;
    }

    /** 2.12: whether this phone sends calendar changes to Google on its own: off when Auto-sync is off for the phone or for that
     *  account's calendar. Then nothing reaches Google (or Nori) until it's on, so Settings says so. */
    static boolean syncOff(Context c) {
        long cal = target(c); if (cal < 0) return false;
        Account a = accountOf(c, cal); if (a == null) return false;
        try { return !ContentResolver.getMasterSyncAutomatically() || !ContentResolver.getSyncAutomatically(a, CalendarContract.AUTHORITY); }
        catch (SecurityException e) { return false; }
    }

    private static Account accountOf(Context c, long cal) {
        try (Cursor k = c.getContentResolver().query(ContentUris.withAppendedId(Calendars.CONTENT_URI, cal), new String[]{Calendars.ACCOUNT_NAME, Calendars.ACCOUNT_TYPE}, null, null, null)) {
            if (k == null || !k.moveToFirst() || k.isNull(0) || k.isNull(1) || CalendarContract.ACCOUNT_TYPE_LOCAL.equals(k.getString(1))) return null;
            return new Account(k.getString(0), k.getString(1));
        } catch (RuntimeException e) { return null; }
    }

    /** The account the plans go to, for About ("" if none). */
    static String name(Context c) {
        long id = target(c); if (id < 0) return "";
        try (Cursor k = c.getContentResolver().query(ContentUris.withAppendedId(Calendars.CONTENT_URI, id), new String[]{Calendars.ACCOUNT_NAME, Calendars.CALENDAR_DISPLAY_NAME}, null, null, null)) {
            if (k != null && k.moveToFirst()) { String a = k.getString(0); return a != null && a.contains("@") ? a : k.getString(1) != null ? k.getString(1) : ""; }
        } catch (RuntimeException e) { Log.w(TAG, "name: " + e); }
        return "";
    }

    /** Adds a plan: {title, where, url, day (the app's day number), start and end (ms, or 0 for all day), plan (its id); 3.5: leave (ms, or 0),
     *  lw (that time in words, "10:45"), tix (1: tickets are saved in the app), rem (1: the calendar reminds him, at leave)}. The new entry's id, or -1. */
    static long add(Context c, JSONObject p) {
        if (!allowed(c)) return -1;
        long cal = target(c); if (cal < 0) return -1;
        ContentValues v = valuesOf(p);
        v.put(Events.CALENDAR_ID, cal);
        Uri u;
        try {
            ContentValues w = new ContentValues(v);
            w.put(Events.CUSTOM_APP_PACKAGE, c.getPackageName());
            w.put(Events.CUSTOM_APP_URI, "fe-plan://" + Uri.encode(p.optString("plan")));
            u = c.getContentResolver().insert(Events.CONTENT_URI, w);
        } catch (RuntimeException e) {   // a calendar that won't take the app's own fields still takes the plan
            try { u = c.getContentResolver().insert(Events.CONTENT_URI, v); } catch (RuntimeException f) { Log.w(TAG, "not added: " + f); return -1; }
        }
        if (u == null) return -1;
        long id = ContentUris.parseId(u);
        Set<String> s = new HashSet<>(ours(c)); s.add(String.valueOf(id));
        prefs(c).edit().putStringSet("ids", s).putLong("in:" + id, cal).apply();   // 3.16: and which calendar it's in (look)
        remind(c, id, p);
        sendSoon(c, cal);
        return id;
    }

    /** 2.12: a plan that moved (Running late, a swap) changes its own entry instead of a removal and a new one: one change to send,
     *  and Nori never shows both for a while. False if the entry isn't there any more (the page then adds a new one). */
    static boolean update(Context c, long id, JSONObject p) {
        if (id <= 0 || !allowed(c) || !ours(c).contains(String.valueOf(id))) return false;
        Uri one = ContentUris.withAppendedId(Events.CONTENT_URI, id);
        long cal;
        try (Cursor k = c.getContentResolver().query(one, new String[]{Events.CALENDAR_ID, Events.DELETED, Events.CUSTOM_APP_PACKAGE, Events.DESCRIPTION}, null, null, null)) {
            if (k == null || !k.moveToFirst() || (!k.isNull(1) && k.getInt(1) == 1)) return false;
            if (!mine(c, k, 2, 3)) { forget(c, id); return false; }   // not its own: untouched (the page adds a new entry)
            cal = k.getLong(0);
        } catch (RuntimeException e) { return false; }
        ContentValues v = valuesOf(p);
        if (p.optLong("start") > 0) v.put(Events.ALL_DAY, 0);
        if (!v.containsKey(Events.EVENT_LOCATION)) v.put(Events.EVENT_LOCATION, "");
        int n;
        try {
            ContentValues w = new ContentValues(v);
            w.put(Events.CUSTOM_APP_URI, "fe-plan://" + Uri.encode(p.optString("plan")));
            n = c.getContentResolver().update(one, w, null, null);
        } catch (RuntimeException e) {
            try { n = c.getContentResolver().update(one, v, null, null); } catch (RuntimeException f) { Log.w(TAG, "not changed: " + f); return false; }
        }
        if (n > 0) { remind(c, id, p); sendSoon(c, cal); }
        return n > 0;
    }

    /** 3.5: the entry's one reminder, at the time to leave (minutes before its start), only when the page says the calendar should remind
     *  him (rem: the app's own Time to leave is off, or can't come); otherwise none, so his phone never rings twice. Replaced, never added
     *  to; left alone when it's already right, so nothing new goes to Google. Only on its own entries (add, and update after mine). */
    private static void remind(Context c, long id, JSONObject p) {
        long start = p.optLong("start"), leave = p.optLong("leave");
        int want = p.optInt("rem") == 1 && start > 0 && leave > 0 ? (int) Math.max(0, Math.min(24 * 60, Math.round((start - leave) / 60000.0))) : -1;
        ContentResolver r = c.getContentResolver();
        String[] arg = {String.valueOf(id)};
        try {
            int n = 0; boolean right = false;
            try (Cursor k = Reminders.query(r, id, new String[]{Reminders.MINUTES, Reminders.METHOD})) {
                while (k != null && k.moveToNext()) { n++; right = k.getInt(0) == want && k.getInt(1) == Reminders.METHOD_ALERT; }
            }
            if (want < 0 ? n == 0 : n == 1 && right) return;
            if (n > 0) r.delete(Reminders.CONTENT_URI, Reminders.EVENT_ID + "=?", arg);
            if (want < 0) return;
            ContentValues v = new ContentValues();
            v.put(Reminders.EVENT_ID, id); v.put(Reminders.MINUTES, want); v.put(Reminders.METHOD, Reminders.METHOD_ALERT);
            r.insert(Reminders.CONTENT_URI, v);
        } catch (RuntimeException e) { Log.w(TAG, "reminder: " + e); }
    }

    /** 3.5: the words before the app's line: "Leave at 10:45." and, when tickets are saved, "The tickets are in Family Events." Written
     *  here from a time and a yes or no, never from the tickets: the entry can be in a calendar someone else sees */
    private static String lead(JSONObject p) {
        String lw = p.optString("lw"), at = p.optLong("leave") > 0 && p.optLong("start") > 0 && lw.matches("noon|\\d{1,2}(:\\d{2})?") ? "Leave at " + lw + "." : "";
        String tix = p.optInt("tix") == 1 ? "The tickets are in Family Events." : "";
        return at.isEmpty() || tix.isEmpty() ? at + tix : at + " " + tix;
    }

    /** What goes into an entry: the title, the place, when to leave and where the tickets are (3.5), a line about the app and the event's
     *  page, and its times (or all day) */
    private static ContentValues valuesOf(JSONObject p) {
        ContentValues v = new ContentValues();
        v.put(Events.TITLE, p.optString("title"));
        String where = p.optString("where"), url = p.optString("url"), lead = lead(p);
        if (!where.isEmpty()) v.put(Events.EVENT_LOCATION, where);
        v.put(Events.DESCRIPTION, (lead.isEmpty() ? "" : lead + "\n") + MARK + (url.startsWith("https://") ? "\n" + url : ""));
        long start = p.optLong("start"), end = p.optLong("end"), day = p.optLong("day");
        if (start > 0) { v.put(Events.DTSTART, start); v.put(Events.DTEND, Math.max(end, start + 30 * 60_000L)); v.put(Events.EVENT_TIMEZONE, "America/New_York"); }
        else { long u = day * 86_400_000L; v.put(Events.ALL_DAY, 1); v.put(Events.DTSTART, u); v.put(Events.DTEND, u + 86_400_000L); v.put(Events.EVENT_TIMEZONE, "UTC"); }
        v.put(Events.AVAILABILITY, Events.AVAILABILITY_BUSY);
        return v;
    }

    /** 2.10.1: asks for the change to go up to its account now (Google's calendar app, and Nori, only know an entry once it's there).
     *  2.12: after every change, the removals too (before, a removal waited for the phone's own sync, which Android holds back about
     *  30 seconds and then fits in when it can, and longer after many changes in a row, as in testing). Sent at the front of the
     *  queue, past any back-off, and only his changes go up, so it's quick. It keeps to his Auto-sync setting. */
    private static void sendSoon(Context c, long cal) {
        Account a = accountOf(c, cal); if (a == null) return;
        try {
            Bundle b = new Bundle();
            b.putBoolean(ContentResolver.SYNC_EXTRAS_EXPEDITED, true);
            b.putBoolean(ContentResolver.SYNC_EXTRAS_IGNORE_BACKOFF, true);
            b.putBoolean(ContentResolver.SYNC_EXTRAS_UPLOAD, true);
            ContentResolver.requestSync(a, CalendarContract.AUTHORITY, b);
        } catch (RuntimeException e) { Log.w(TAG, "no sync asked: " + e); }
    }

    /** 2.12: where an entry is: "sent" (Google has it), "waiting" (on this phone, not sent yet), "local" (a calendar kept only on
     *  this phone: nothing to send), "gone" (deleted or missing), or ""
     *  (not one of its own). Your plan says which, so a slow sync shows as one instead of looking like nothing happened. */
    static String state(Context c, long id) {
        if (id <= 0 || !ours(c).contains(String.valueOf(id)) || !allowed(c)) return "";
        try (Cursor k = c.getContentResolver().query(ContentUris.withAppendedId(Events.CONTENT_URI, id), new String[]{Events._SYNC_ID, Events.DELETED, Events.DIRTY, Events.CALENDAR_ID, Events.CUSTOM_APP_PACKAGE, Events.DESCRIPTION}, null, null, null)) {
            if (k == null || !k.moveToFirst() || (!k.isNull(1) && k.getInt(1) == 1)) return "gone";
            if (!mine(c, k, 4, 5)) { forget(c, id); return ""; }   // that id is someone else's entry now: not one of its own
            Account a = accountOf(c, k.getLong(3));
            if (a == null) return "local";   // a calendar on this phone only: nothing to send
            boolean synced = !k.isNull(0) && !k.getString(0).isEmpty(), dirty = !k.isNull(2) && k.getInt(2) == 1;
            return synced && !dirty ? "sent" : "waiting";
        } catch (RuntimeException e) { return ""; }
    }

    // ---------- 3.16: HIS CALENDAR IS HEARD, TOO ----------
    // Asked for on 31 Dec: "if I remove an event from my calendar it doesn't refresh in the app, even when I hit the refresh button". The app wrote
    // its plans there and never looked at them again: its reading of his calendar leaves its own entries out (they're the plans themselves).

    /** How each of these entries of its own (asked: {id: {p (the plan), a (its start as written, ms), t (its name)}}) is now: {id: {s: "here", a (start, ms), e (end, ms), d (1: all day)}, or {s: "gone"} (he took it
     *  out), or {s: "id", id} (the same entry under a new number: Google's calendar was read in again, or it was moved to another of his
     *  calendars)}. One that can't be told, as when its calendar is off this phone or still coming in, isn't in the answer: nothing is
     *  done about those. */
    static String look(Context c, String ask) {
        JSONObject out = new JSONObject(), in; if (!allowed(c) || ask == null) return "{}";
        try { in = new JSONObject(ask); } catch (org.json.JSONException e) { return "{}"; }
        java.util.HashMap<Long, Boolean> whole = new java.util.HashMap<>();
        for (java.util.Iterator<String> i = in.keys(); i.hasNext(); ) { long cal = prefs(c).getLong("in:" + i.next(), target(c)); if (!whole.containsKey(cal)) try { whole.put(cal, whole(c, cal)); } catch (RuntimeException e) { whole.put(cal, false); } }   // each time, so its count is this one's
        for (java.util.Iterator<String> i = in.keys(); i.hasNext(); ) {
            String one = i.next(); long id; try { id = Long.parseLong(one); } catch (NumberFormatException e) { continue; }
            if (id <= 0 || !ours(c).contains(String.valueOf(id))) continue;
            try {
                JSONObject o = null;
                try (Cursor k = c.getContentResolver().query(ContentUris.withAppendedId(Events.CONTENT_URI, id), new String[]{Events.DTSTART, Events.DTEND, Events.ALL_DAY, Events.DELETED, Events.STATUS, Events.CUSTOM_APP_PACKAGE, Events.DESCRIPTION}, null, null, null)) {
                    if (k == null) continue;
                    if (k.moveToFirst() && mine(c, k, 5, 6)) {
                        if ((!k.isNull(3) && k.getInt(3) == 1) || (!k.isNull(4) && k.getInt(4) == Events.STATUS_CANCELED)) o = new JSONObject().put("s", "gone");
                        else o = new JSONObject().put("s", "here").put("a", k.getLong(0)).put("e", k.isNull(1) ? 0 : k.getLong(1)).put("d", !k.isNull(2) && k.getInt(2) == 1 ? 1 : 0);
                    }
                }
                if (o == null || "gone".equals(o.optString("s"))) {   // not there: somewhere else, taken out, or only not here yet?
                    long to = twin(c, in.optJSONObject(one));
                    if (to > 0) {
                        Set<String> s = new HashSet<>(ours(c)); s.remove(String.valueOf(id)); s.add(String.valueOf(to));
                        prefs(c).edit().putStringSet("ids", s).remove("in:" + id).putLong("in:" + to, calOf(c, to)).apply();
                        o = new JSONObject().put("s", "id").put("id", String.valueOf(to));
                    } else if (o == null) {
                        long cal = prefs(c).getLong("in:" + id, target(c));
                        if (Boolean.TRUE.equals(whole.get(cal))) o = new JSONObject().put("s", "gone");
                    }
                }
                if (o != null) out.put(String.valueOf(id), o);
            } catch (RuntimeException | org.json.JSONException e) { Log.w(TAG, "look: " + e); }
        }
        return out.toString();
    }

    private static long calOf(Context c, long id) {
        try (Cursor k = c.getContentResolver().query(ContentUris.withAppendedId(Events.CONTENT_URI, id), new String[]{Events.CALENDAR_ID}, null, null, null)) { return k != null && k.moveToFirst() ? k.getLong(0) : -1; }
        catch (RuntimeException e) { return -1; }
    }

    /** The same entry under another number: the app's line in its notes, the same plan in its address (or, where that was dropped, the same
     *  name and start), in a calendar he can see, and not one the app already knows. -1: none */
    private static long twin(Context c, JSONObject p) {
        if (p == null || p.optString("p").isEmpty()) return -1;
        Set<String> known = ours(c);
        try (Cursor k = c.getContentResolver().query(Events.CONTENT_URI, new String[]{Events._ID, Events.CUSTOM_APP_URI, Events.DTSTART, Events.TITLE}, Events.DELETED + "=0 AND " + Events.VISIBLE + "=1 AND " + Events.DESCRIPTION + " LIKE ?", new String[]{"%" + MARK + "%"}, null)) {
            while (k != null && k.moveToNext()) {
                if (known.contains(String.valueOf(k.getLong(0)))) continue;
                String plan = k.isNull(1) ? "" : planIn(k.getString(1));
                if (plan.isEmpty() ? k.getLong(2) == p.optLong("a") && p.optString("t").equals(k.getString(3)) : plan.equals(p.optString("p"))) return k.getLong(0);
            }
        }
        return -1;
    }

    /** Whether a calendar is all here, so that an entry missing from it was taken out: it's on this phone and syncing, and it holds about as
     *  many entries as when the app last looked. After Google's calendar is read in from nothing, it fills up over a while, and until
     *  then a missing entry means nothing. */
    private static boolean whole(Context c, long cal) {
        if (cal < 0) return false;
        try (Cursor k = c.getContentResolver().query(ContentUris.withAppendedId(Calendars.CONTENT_URI, cal), new String[]{Calendars.SYNC_EVENTS, Calendars.ACCOUNT_TYPE}, null, null, null)) {
            if (k == null || !k.moveToFirst() || (k.getInt(0) != 1 && !CalendarContract.ACCOUNT_TYPE_LOCAL.equals(k.getString(1)))) return false;
        }
        int n = 0;
        try (Cursor k = c.getContentResolver().query(Events.CONTENT_URI, new String[]{Events._ID}, Events.CALENDAR_ID + "=? AND " + Events.DELETED + "=0", new String[]{String.valueOf(cal)}, null)) { if (k == null) return false; n = k.getCount(); }
        int was = prefs(c).getInt("n:" + cal, -1);
        boolean ok = was < 0 ? n > 0 : n >= was - Math.max(3, was / 5);
        if (!ok) {   // far fewer than before: read in anew, or he tidied it. When it has held the same number for an hour, that's how it is
            String low = prefs(c).getString("low:" + cal, ""); long t = System.currentTimeMillis(), at = 0; int m = -1;
            try { String[] p = low.split(","); m = Integer.parseInt(p[0]); at = Long.parseLong(p[1]); } catch (RuntimeException e) { /* first time */ }
            if (m != n) { prefs(c).edit().putString("low:" + cal, n + "," + t).apply(); return false; }
            if (t - at < 3_600_000L) return false;
        }
        prefs(c).edit().putInt("n:" + cal, n).remove("low:" + cal).apply();
        return true;
    }

    /** Whether any of its own entries changed since this was last asked (moved, taken out): the widget asks, with the app closed */
    static boolean moved(Context c) {
        if (!allowed(c)) return false; int h = 7;
        for (String id : new java.util.TreeSet<>(ours(c))) try (Cursor k = c.getContentResolver().query(ContentUris.withAppendedId(Events.CONTENT_URI, Long.parseLong(id)), new String[]{Events.DTSTART, Events.DTEND, Events.DELETED}, null, null, null)) {
            boolean there = k != null && k.moveToFirst() && (k.isNull(2) || k.getInt(2) == 0); h = h * 31 + (there ? Long.hashCode(k.getLong(0)) * 7 + Long.hashCode(k.isNull(1) ? 0 : k.getLong(1)) : 1);
        } catch (RuntimeException e) { return false; }
        boolean ch = h != prefs(c).getInt("hash", h); prefs(c).edit().putInt("hash", h).apply(); return ch;
    }

    /** Google asked for its newest, both ways, now: he pressed refresh. Each Google account whose calendar he can see, once */
    static void syncNow(Context c) {
        if (!allowed(c)) return; Set<Account> A = new HashSet<>();
        try (Cursor k = c.getContentResolver().query(Calendars.CONTENT_URI, new String[]{Calendars.ACCOUNT_NAME, Calendars.ACCOUNT_TYPE}, Calendars.VISIBLE + "=1 AND " + Calendars.SYNC_EVENTS + "=1", null, null)) {
            while (k != null && k.moveToNext()) if (!k.isNull(0) && !k.isNull(1) && !CalendarContract.ACCOUNT_TYPE_LOCAL.equals(k.getString(1))) A.add(new Account(k.getString(0), k.getString(1)));
            Bundle b = new Bundle(); b.putBoolean(ContentResolver.SYNC_EXTRAS_EXPEDITED, true); b.putBoolean(ContentResolver.SYNC_EXTRAS_MANUAL, true);
            for (Account a : A) ContentResolver.requestSync(a, CalendarContract.AUTHORITY, b);
        } catch (RuntimeException e) { Log.w(TAG, "no sync asked: " + e); }
    }

    /** What "On your calendar" opens, and how: "event" (the entry itself), "day" (its day and hour), "gone" (it isn't in the calendar
     *  any more), or "" (nothing: not one of its own). */
    static final class Shown {
        final Intent intent; final String how;
        Shown(Intent intent, String how) { this.intent = intent; this.how = how; }
    }

    /** 1.18: shows one of its own entries in the calendar app. Never anything it didn't add.
     *  2.10.1: Google's calendar app says "The requested event was not found" for an entry that hasn't reached Google yet (one with
     *  no sync id: it was just added, or the phone is offline), so such an entry opens on its day and hour instead, where it shows
     *  once it has. One deleted in the calendar app comes back "gone", so the app can put it back. */
    static Shown view(Context c, long id) {
        if (id <= 0 || !ours(c).contains(String.valueOf(id))) return new Shown(null, "");
        Uri one = ContentUris.withAppendedId(Events.CONTENT_URI, id);
        if (!allowed(c)) return new Shown(new Intent(Intent.ACTION_VIEW, one), "event");   // can't look: as before
        String[] cols = {Events.DTSTART, Events.DTEND, Events.ALL_DAY, Events._SYNC_ID, Events.DELETED, Events.CUSTOM_APP_PACKAGE, Events.DESCRIPTION};
        try (Cursor k = c.getContentResolver().query(one, cols, null, null, null)) {
            if (k == null || !k.moveToFirst() || (!k.isNull(4) && k.getInt(4) == 1) || !mine(c, k, 5, 6)) {   // deleted in the calendar app (or the id is another entry's now): no longer one of its own
                forget(c, id);
                return new Shown(null, "gone");
            }
            long start = k.getLong(0), end = k.isNull(1) ? start : k.getLong(1); boolean allDay = !k.isNull(2) && k.getInt(2) == 1;
            String sync = k.isNull(3) ? "" : k.getString(3);
            if (sync.isEmpty()) {
                Uri.Builder b = CalendarContract.CONTENT_URI.buildUpon().appendPath("time");
                ContentUris.appendId(b, allDay ? noonOf(start) : start);
                return new Shown(new Intent(Intent.ACTION_VIEW).setData(b.build()), "day");
            }
            return new Shown(new Intent(Intent.ACTION_VIEW, one).putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, start)
                    .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, end).putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, allDay), "event");
        } catch (RuntimeException e) { Log.w(TAG, "can't look: " + e); return new Shown(new Intent(Intent.ACTION_VIEW, one), "event"); }
    }

    /** 3.5: the plan's id from the address its entry carries ("fe-plan://" + Uri.encode(id), from add and update), for "Open in Family
     *  Events" in a calendar app. "" if it's anything else. */
    static String planIn(String uri) {
        if (uri == null || !uri.startsWith("fe-plan://") || uri.length() > 1000) return "";
        String id = Uri.decode(uri.substring("fe-plan://".length()));
        return id.matches("[\\w|: .'’&-]{1,200}") ? id : "";
    }

    /** 3.5: the same, read from the entry itself, for a calendar app that sends only the entry. Only one of its own entries. */
    static String planOf(Context c, long id) {
        if (id <= 0 || !allowed(c) || !ours(c).contains(String.valueOf(id))) return "";
        try (Cursor k = c.getContentResolver().query(ContentUris.withAppendedId(Events.CONTENT_URI, id), new String[]{Events.CUSTOM_APP_URI, Events.CUSTOM_APP_PACKAGE, Events.DESCRIPTION}, null, null, null)) {
            if (k == null || !k.moveToFirst() || !mine(c, k, 1, 2) || k.isNull(0)) return "";
            return planIn(k.getString(0));
        } catch (RuntimeException e) { Log.w(TAG, "which plan: " + e); return ""; }
    }

    /** An all-day entry is kept at midnight UTC of its date: that same date at noon, here. */
    private static long noonOf(long utcMidnight) {
        Calendar u = Calendar.getInstance(TimeZone.getTimeZone("UTC")); u.setTimeInMillis(utcMidnight);
        Calendar l = Calendar.getInstance(); l.clear(); l.set(u.get(Calendar.YEAR), u.get(Calendar.MONTH), u.get(Calendar.DAY_OF_MONTH), 12, 0);
        return l.getTimeInMillis();
    }

    /** Takes one of its own entries back out. Never anything it didn't add: the row itself must say it's the app's (mine). */
    static boolean drop(Context c, long id) {
        if (id <= 0 || !allowed(c) || !ours(c).contains(String.valueOf(id))) return false;
        Uri one = ContentUris.withAppendedId(Events.CONTENT_URI, id);
        long cal;
        try (Cursor k = c.getContentResolver().query(one, new String[]{Events.CALENDAR_ID, Events.CUSTOM_APP_PACKAGE, Events.DESCRIPTION}, null, null, null)) {
            if (k == null) return false;   // can't look, so nothing is deleted
            if (!k.moveToFirst() || !mine(c, k, 1, 2)) { forget(c, id); return false; }   // not there any more, or not its own: nothing deleted
            cal = k.getLong(0);
        } catch (RuntimeException e) { Log.w(TAG, "can't look: " + e); return false; }
        int n;
        try { n = c.getContentResolver().delete(one, null, null); }
        catch (RuntimeException e) { Log.w(TAG, "not removed: " + e); return false; }
        forget(c, id);
        if (n > 0) sendSoon(c, cal);   // 2.12: the removal goes up now too, not whenever the phone gets to it
        return n > 0;
    }
}
